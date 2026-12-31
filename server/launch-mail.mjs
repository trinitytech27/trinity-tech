import { createHash } from "node:crypto";
import { createSmtpTransport } from "./email.mjs";

const ADDRESS = /^[a-z0-9][a-z0-9._%+-]{0,63}@[a-z0-9.-]+\.[a-z]{2,63}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DUE_TIMES = new Set([
  Date.parse("2026-12-31T18:30:00Z"), Date.parse("2026-12-31T23:00:00Z"),
]);
const WINDOW_MS = 90000;
const OFFICIAL_SENDER = "trinitytech27@gmail.com";
const TOKEN = /^[0-9a-f]{64}$/;
const CONTROL = /[\x00-\x1f\x7f]/;
const result = (status, body) => ({ status, body });
const unavailable = () => result(503, { error: "Scheduled mail service unavailable." });

export function hashLaunchToken(token) {
  if (typeof token !== "string" || !TOKEN.test(token)) throw Error("Invalid token format.");
  return createHash("sha256").update(token, "utf8").digest("hex");
}

function address(value) {
  if (typeof value !== "string" || CONTROL.test(value)) return null;
  const normalized = value.trim().toLowerCase();
  return normalized.length <= 254 && ADDRESS.test(normalized) ? normalized : null;
}

// Deliberately require the configured Gmail account itself, not an alias or
// a fallback provider. Keep its existing display name only when unambiguous.
function configuredSmtp(e) {
  const user = address(e.SMTP_USER);
  const pass = typeof e.SMTP_PASS === "string" ? e.SMTP_PASS.replace(/\s+/g, "") : "";
  const host = String(e.SMTP_HOST || "smtp.gmail.com").trim().toLowerCase();
  const port = Number(e.SMTP_PORT || 465);
  if (user !== OFFICIAL_SENDER || !pass || host !== "smtp.gmail.com" || port !== 465 || String(e.SMTP_SECURE).toLowerCase() === "false") return null;
  const from = e.SMTP_FROM_EMAIL || '"Trinity Tech" <' + user + '>';
  if (typeof from !== "string" || from.length > 360 || CONTROL.test(from) || /[,;]/.test(from)) return null;
  const angle = from.match(/^[^<>]{1,100}<([^<>]+)>$/);
  if (address(angle ? angle[1] : from) !== user) return null;
  return { sender: user, from, smtpHost: host, smtpPort: port, smtpSecure: true, smtpUser: user, smtpPass: pass };
}

function validRow(row) {
  return row && UUID.test(row.recipient_id) && address(row.recipient_address) === row.recipient_address &&
    typeof row.subject === "string" && row.subject.length >= 1 && row.subject.length <= 180 && !CONTROL.test(row.subject) &&
    typeof row.body_text === "string" && row.body_text.length >= 1 && row.body_text.length <= 12000 &&
    (row.body_html === null || (typeof row.body_html === "string" && row.body_html.length >= 1 && row.body_html.length <= 32768)) &&
    DUE_TIMES.has(Date.parse(row.send_due_at));
}

/** Dispatch one previously approved batch, never an address or message from an HTTP request.
 * DB claim is one-time; an SMTP or DB uncertainty remains terminal, not a retry. */
export async function dispatchLaunchMail({ client, token, environment, transportFactory = createSmtpTransport, now = Date.now }) {
  if (typeof token !== "string" || !TOKEN.test(token)) return result(404, { error: "Not found." });
  if (environment.VERCEL_ENV !== "production" || !client) return unavailable();
  const config = configuredSmtp(environment);
  if (!config) return unavailable();
  let transport;
  try { transport = transportFactory(config); } catch { return unavailable(); }
  if (!transport || typeof transport.sendMail !== "function") return unavailable();
  try {
    const claimed = await client.rpc("studio_claim_launch_mail", {
      p_token_hash: hashLaunchToken(token), p_sender: config.sender,
    });
    if (claimed.error || !Array.isArray(claimed.data)) return unavailable();
    const rows = claimed.data;
    const count = { claimed: rows.length, accepted: 0, rejected: 0, uncertain: 0, expired: 0, recorded: 0, recordErrors: 0 };
    if (rows.length === 0) return result(200, count);
    // Never send a malformed database payload or unexpected row count. Keep
    // claimed entries untouched for manual review if a schema invariant fails.
    if (rows.length > 20 || rows.some(row => !validRow(row)) ||
        new Set(rows.map(row => row.recipient_id)).size !== rows.length ||
        new Set(rows.map(row => row.recipient_address)).size !== rows.length ||
        new Set(rows.map(row => Date.parse(row.send_due_at))).size !== 1) return unavailable();

    // Five separate SMTP attempts at a time, no CC/BCC, no alternate provider.
    // Stable message IDs help identify an uncertain attempt in the official
    // mailbox without re-sending it. None of the payload/IDs leave this worker.
    const sendOne = async row => {
      let status = "uncertain";
      let providerId = null;
      const current = now();
      const due = Date.parse(row.send_due_at);
      if (current < due || current >= due + WINDOW_MS) {
        status = "expired";
      } else {
        const messageId = "<launch-" + row.recipient_id + "@trinitytechin.com>";
        try {
          const mail = {
            from: config.from, to: row.recipient_address, subject: row.subject,
            text: row.body_text, messageId,
          };
          if (row.body_html !== null) mail.html = row.body_html;
          const info = await transport.sendMail(mail);
          const accepted = Array.isArray(info?.accepted) && info.accepted.some(a => address(a) === row.recipient_address);
          const rejected = Array.isArray(info?.rejected) && info.rejected.some(a => address(a) === row.recipient_address);
          if (accepted && !rejected) {
            status = "accepted";
            providerId = typeof info.messageId === "string" && info.messageId.length >= 1 &&
              info.messageId.length <= 254 && !CONTROL.test(info.messageId) ? info.messageId : messageId;
          }
          else if (rejected && !accepted) status = "rejected";
        } catch {
          // A disconnect can occur after SMTP accepts the message. Do not log
          // private provider error details or call sendMail a second time.
          status = "uncertain";
        }
      }
      count[status]++;
      try {
        const stored = await client.rpc("studio_resolve_launch_mail", {
          p_recipient_id: row.recipient_id, p_status: status, p_provider_message_id: providerId,
        });
        if (!stored.error && stored.data === true) count.recorded++;
        else count.recordErrors++;
      } catch { count.recordErrors++; }
    };
    for (let offset = 0; offset < rows.length; offset += 5) {
      await Promise.all(rows.slice(offset, offset + 5).map(sendOne));
    }
    return result(200, count);
  } catch { return unavailable(); }
  finally { try { transport.close?.(); } catch { /* no retry */ } }
}

/** This server-to-server endpoint bypasses normal browser Origin checking
 * only for a well-formed, bodyless bearer-token POST. It cannot create a batch. */
export async function handleLaunchDispatch(req, res, context) {
  const headers = req.headers || {};
  const auth = typeof headers.authorization === "string" && headers.authorization.match(/^Bearer ([0-9a-f]{64})$/);
  const noBody = req.body === undefined || req.body === null || req.body === "";
  if (req.method !== "POST" || headers.origin || !auth ||
      headers["transfer-encoding"] || (headers["content-length"] && headers["content-length"] !== "0") || !noBody) {
    res.statusCode = 404;
    return res.end(JSON.stringify({ error: "Not found." }));
  }
  const response = await dispatchLaunchMail({ ...context, token: auth[1] });
  res.statusCode = response.status;
  return res.end(JSON.stringify(response.body));
}
