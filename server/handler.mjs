import { socialReply } from "../src/socialReply.mjs";
import { handleLaunchDispatch } from "./launch-mail.mjs";
import { supportTicketInput, newSupportReference } from "./support-tickets.mjs";
import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";
import process from "node:process";
import { Buffer } from "node:buffer";
import {
  digest,
  verifyPin,
  createPinVerifier,
  enquiry,
  validateSite,
  getLockoutStatus,
  recordFailedAttempt,
  clearLockout,
  isAllowedOrigin,
} from "./security.mjs";
import {
  sendEnquiryNotification,
  verifySmtpConnection,
  sendEmail,
  formatProjectAcceptedHtml,
  formatProgressUpdatedHtml,
  formatProjectCompletedHtml,
  formatProjectStatusChangeHtml,
  formatCustomMessageHtml,
} from "./email.mjs";
import seed from "./seed.json" with { type: "json" };

/**
 * Named admin access codes. The codes themselves never live in the source:
 * ADMIN_PIN_VERIFIERS is a JSON object of salted scrypt verifiers, e.g.
 * {"sanju":"salt:hash","maddy":"salt:hash","jose":"salt:hash"}
 * (create it with: node scripts/admin-pins.mjs).
 */
const ADMIN_PROFILES = {
  sanju: { name: "Sanju", fullName: "Sanjay", role: "Developer", access: "superadmin" },
  maddy: { name: "Maddy", fullName: "Madhan Kumar", role: "Developer", access: "admin" },
  jose: { name: "Jose", fullName: "Balajose", role: "Founder", access: "admin" },
};

function adminVerifiers() {
  try {
    const raw = env().ADMIN_PIN_VERIFIERS;
    const parsed = raw ? JSON.parse(raw) : {};
    return Object.entries(parsed).filter(([id, v]) => ADMIN_PROFILES[id] && typeof v === "string");
  } catch {
    return [];
  }
}

/** Which admin (if any) this access code belongs to. */
function matchAdmin(code) {
  for (const [id, verifier] of adminVerifiers()) {
    if (verifyPin(code, verifier)) return { id, ...ADMIN_PROFILES[id] };
  }
  return null;
}

// Projects removed from the public portfolio, even if still stored in the database.
const RETIRED_PROJECTS = new Set(["yuva-shakti"]);

/** Every website type we build, with a prototype or live project to show clients. */
const DOMAINS = [
  ["Business Website", "companies, clinics, consultants", "https://business.trinitytechin.com/#/dental", "prototype"],
  ["E-Commerce Website / Online Store", "online stores with cart, checkout and payments", "https://ecommerce.trinitytechin.com/#/coffee", "prototype"],
  ["Booking / Appointment Website", "events, salons, clinics, slot booking", "https://booking.trinitytechin.com/#/salon", "prototype"],
  ["Personal Portfolio", "developers, designers, students, professionals", "https://portfolio.trinitytechin.com/#/developer", "prototype"],
  ["Restaurant Website", "menus, online orders, table booking, QR menus", "https://restaurant.trinitytechin.com/#/biryani", "prototype"],
  ["Shop / Local Store Website", "local stores with catalogue and WhatsApp orders", "https://shop.trinitytechin.com/#/boutique", "prototype"],
  ["Blog / Content Website", "articles, recipes, guides, company news", "https://blog.trinitytechin.com/#/food", "prototype"],
  ["Agency Website", "agencies and studios with case studies", "https://agency.trinitytechin.com/#/marketing", "prototype"],
  ["Educational Website", "schools, coaching, online courses, academies", "https://education.trinitytechin.com/#/school", "prototype"],
  ["Quiz App", "timed quizzes with scores and leaderboards", "https://quiz.trinitytechin.com", "prototype"],
  ["Landing Page", "product, app or offer launches", "https://landing.trinitytechin.com/#/app-launch", "prototype"],
  ["Event / Wedding Invitation", "digital invites with RSVP and directions", "https://invitation.trinitytechin.com/#/wedding", "prototype"],
  ["Feedback / Survey Form", "feedback forms with a results dashboard", "https://survey.trinitytechin.com/#/restaurant", "prototype"],
  ["Photography Gallery", "albums, lightbox and shoot enquiries", "https://gallery.trinitytechin.com/#/wedding", "prototype"],
  ["Other / Custom Website", "dashboards, logins and custom web apps", "https://webapp.trinitytechin.com/#/billing", "prototype"],
];
const DOMAIN_LIST_TEXT = DOMAINS.map(([label, use]) => "• " + label + " — " + use).join("\n");

function calculateDaysRemainingIST(targetDateStr) {
  if (!targetDateStr) return null;
  const target = new Date(targetDateStr);
  if (isNaN(target.getTime())) return null;

  const now = new Date();
  const istFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const todayISTStr = istFormatter.format(now);
  const targetISTStr = istFormatter.format(target);

  const msPerDay = 1000 * 60 * 60 * 24;
  const dToday = new Date(todayISTStr + "T00:00:00Z");
  const dTarget = new Date(targetISTStr + "T00:00:00Z");
  const diffDays = Math.round((dTarget.getTime() - dToday.getTime()) / msPerDay);

  if (diffDays > 0) {
    return `${diffDays} day${diffDays === 1 ? "" : "s"} remaining`;
  } else if (diffDays === 0) {
    return "Due today";
  } else {
    return "Scheduled delivery date has passed — finalizing review";
  }
}

let runtimeEnvironment;
export const configureEnvironment = (values) => {
  runtimeEnvironment = values;
};
const env = () => runtimeEnvironment || process.env;

const aiStats = {
  date: new Date().toISOString().slice(0, 10),
  requestsToday: 0,
  errorsToday: 0,
  lastError: null,
  lastUsed: null,
  lastModel: null,
};

function getAiStats() {
  const today = new Date().toISOString().slice(0, 10);
  if (aiStats.date !== today) {
    aiStats.date = today;
    aiStats.requestsToday = 0;
    aiStats.errorsToday = 0;
    aiStats.lastError = null;
  }
  return aiStats;
}

function sanitizeAiError(err, key) {
  let msg = String(err?.message || err || "AI request failed");
  if (key && typeof key === "string" && key.length > 5) {
    msg = msg.split(key).join("[REDACTED]");
  }
  return msg;
}

function extractChatLinks(question, answer) {
  const links = [];
  const addedUrls = new Set();

  function addLink(label, url) {
    if (!url || addedUrls.has(url)) return;
    addedUrls.add(url);
    links.push({ label, url });
  }

  const q = String(question || "").toLowerCase().trim();
  const a = String(answer || "").toLowerCase();
  const textCombined = (q + " " + a);

  // If the query is simply a casual greeting, return NO action buttons
  const isPureGreeting = /^(hi|hello|hey|namaste|good\s*(morning|afternoon|evening)|hola|yo)\b[\s!.?]*$/i.test(q);
  if (isPureGreeting) {
    return [];
  }

  // 1. Markdown links from answer: [Label](url)
  const mdLinkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
  let match;
  while ((match = mdLinkRegex.exec(answer)) !== null) {
    addLink(match[1].trim(), match[2].trim());
  }

  // 2. Project tracking queries
  if (/tt-\d|sxd-|track|tracking|project status|check my project/i.test(q)) {
    addLink("Track My Project", "/track");
  }

  // 3. Portfolio / previous projects queries
  if (/previous project|past work|portfolio|case stud|starx|ticketx|abps/i.test(q) || (/case stud|portfolio/i.test(a) && /project|work/i.test(q))) {
    addLink("View Projects", "/work");
  }

  // 4. The 5 Official Website Categories recommendation links
  if (/e-commerce|ecommerce|online store|shopping cart|clothing shop|retail|sell online/i.test(textCombined) && !addedUrls.has("/project")) {
    addLink("Start Your Project", "/project?category=" + encodeURIComponent("E-Commerce Website"));
  } else if (/business website|corporate|company website|local business/i.test(textCombined) && !addedUrls.has("/project")) {
    addLink("Start Your Project", "/project?category=" + encodeURIComponent("Business Website"));
  } else if (/portfolio|personal website|resume website|personal brand/i.test(textCombined) && !addedUrls.has("/project")) {
    addLink("Start Your Project", "/project?category=" + encodeURIComponent("Personal Portfolio"));
  } else if (/blog|content website|news|publishing|articles/i.test(textCombined) && !addedUrls.has("/project")) {
    addLink("Start Your Project", "/project?category=" + encodeURIComponent("Blog / Content Website"));
  } else if (/agency website|creative studio|creative agency/i.test(textCombined) && !addedUrls.has("/project")) {
    addLink("Start Your Project", "/project?category=" + encodeURIComponent("Agency Website"));
  }

  // 5. Pricing, costing, or general enquiry queries
  if (/start|submit|brief|enquiry|quote|hire|build a website|need a website|price|cost|budget|how much/i.test(q) && links.length === 0) {
    addLink("Start Your Project", "/project");
  }

  return links.slice(0, 2);
}

function runIntelligentFallback(rawQ, history, _s) {
  const social = socialReply(rawQ);
  if (social) return { answer: social, mode: "FAQ guide", links: [] };
  const q = rawQ.toLowerCase().trim();

  // Analyze conversation history to extract persistent context
  const previousTurns = Array.isArray(history) ? history : [];
  const userTurns = previousTurns.filter((t) => t.role === "user").map((t) => String(t.text || t.content || ""));
  const lastUserTurn = userTurns.length > 0 ? userTurns[userTurns.length - 1] : "";
  const allUserText = userTurns.join(" ").toLowerCase();

  // Detect previously mentioned business or category
  let rememberedBusiness = "";
  if (/clothing(\s*shop|\s*store)?/i.test(allUserText)) {
    rememberedBusiness = "clothing shop";
  } else if (/restaurant|cafe|food/i.test(allUserText)) {
    rememberedBusiness = "restaurant";
  } else if (/portfolio|developer|designer|personal/i.test(allUserText)) {
    rememberedBusiness = "portfolio";
  } else if (/agency|creative studio/i.test(allUserText)) {
    rememberedBusiness = "agency";
  } else if (/shop|store|retail/i.test(allUserText)) {
    rememberedBusiness = "retail store";
  }

  // Detect negative requirements in current turn
  const hasNegativePayments = /(don'?t\s+want|do\s+not\s+want|no\s+|without|avoid)\s+(online\s+)?payments?/i.test(q) ||
    /only\s+whatsapp(\s+orders?)?/i.test(q);

  // Detect budget preference
  const budgetMatch = rawQ.match(/(₹|rs\.?|inr)?\s*(\d{1,2}(?:,\d{3})+|\d{4,6})/i);
  const budgetStr = budgetMatch ? budgetMatch[0].trim() : "";

  // 1. Multi-turn memory questions
  if (/(what\s+business|which\s+business|what\s+shop|my\s+business).*earlier/i.test(q) ||
      /(what\s+did\s+i\s+say\s+about\s+my\s+business)/i.test(q)) {
    if (rememberedBusiness) {
      return {
        answer: "You mentioned earlier that you own a " + rememberedBusiness + ". Would you like to discuss the specific features or layout for it?",
        mode: "FAQ guide",
        links: [
          { label: "Start Your Project", url: "/project?category=" + encodeURIComponent(rememberedBusiness.includes("clothing") || rememberedBusiness.includes("store") ? "E-Commerce Website" : "Business Website") }
        ]
      };
    } else {
      return {
        answer: "You haven't mentioned a specific business yet. Tell me what kind of project or business you're planning, and I'll recommend the ideal solution!",
        mode: "FAQ guide",
        links: [{ label: "Start Your Project", url: "/project" }]
      };
    }
  }

  if (/(what\s+did\s+i\s+(just\s+)?ask(\s+you)?|what\s+did\s+i\s+say)/i.test(q)) {
    if (lastUserTurn) {
      return {
        answer: "Earlier you asked: \"" + lastUserTurn + "\". Let me know if you would like more details or if you'd like to explore next steps!",
        mode: "FAQ guide",
        links: []
      };
    }
  }

  // Future phase payment questions
  if (/(what\s+if\s+i\s+want\s+online\s+payments?\s+later|add\s+payments?\s+later|upgrade\s+later)/i.test(q)) {
    return {
      answer: "Yes, absolutely! We build websites with scalable architectures. You can start with a simple WhatsApp ordering catalogue now, and seamlessly add an online payment gateway (supporting UPI, Google Pay, PhonePe, and cards) in a later development phase when your order volume grows.",
      mode: "FAQ guide",
      links: [
        { label: "Start Your Project", url: "/project?category=E-Commerce%20Website" }
      ]
    };
  }

  // 2. Negative requirement: No online payments / Only WhatsApp
  if (hasNegativePayments) {
    const biz = rememberedBusiness ? "for your " + rememberedBusiness : "for your products";
    return {
      answer: "Understood! A product catalogue with direct WhatsApp ordering is the perfect choice " + biz + ". Customers can browse items, select what they like, and message you directly on WhatsApp to place orders—without requiring an online payment gateway or transaction commissions.",
      mode: "FAQ guide",
      links: [
        { label: "Start Your Project", url: "/project?category=" + encodeURIComponent("E-Commerce Website") }
      ]
    };
  }

  // 3. Shop website specifically
  if (/(website for my shop|for my shop|for my store)/i.test(q) && !/clothing/i.test(q)) {
    return {
      answer: "A Business Website could work if you want to show your products and receive enquiries. If you want customers to pay and place orders online, an E-Commerce Website may be better.",
      mode: "FAQ guide",
      links: [
        { label: "Start With This Website Type", url: "/project?category=" + encodeURIComponent("E-Commerce Website") },
        { label: "Start With Business Website", url: "/project?category=" + encodeURIComponent("Business Website") }
      ]
    };
  }

  // 4. Telugu-English Mixed Queries
  const isTeluguMixed = /(kavali|entha|untundi|cheyagalara|naku|ela|baguntundi|eppudu|chudali|ivvandi|chestaru|cheyali|cheyadam|undhi|undi)/i.test(q);
  if (isTeluguMixed) {
    const isClothing = /clothing|battala|dress|apparel/i.test(q) || rememberedBusiness.includes("clothing");
    if (isClothing && budgetStr) {
      return {
        answer: "For your clothing shop with a " + budgetStr + " budget preference, a simple product catalogue with direct WhatsApp ordering is the most practical starting point. Customers can easily browse your clothes on mobile and place orders directly to your WhatsApp. Online payments and larger inventories can be added in a later phase as your sales grow.",
        mode: "FAQ guide",
        links: [
          { label: "Start Your Project", url: "/project?category=" + encodeURIComponent("E-Commerce Website") }
        ]
      };
    } else if (isClothing) {
      return {
        answer: "Clothing shop ki modern mobile-friendly website build cheyochu. Customers mee collection browse chesi direct ga WhatsApp lo order cheyochu, leda online payment gateway kooda integrate cheyochu. Mee requirements batti custom scope design chestham.",
        mode: "FAQ guide",
        links: [
          { label: "Start Your Project", url: "/project?category=" + encodeURIComponent("E-Commerce Website") }
        ]
      };
    } else {
      return {
        answer: "Trinity Tech modern, responsive websites design chesthundhi. Whether you need a Business Website or an Online Store, you can share your requirements directly on our Project page (/project) to receive an accurate estimate.",
        mode: "FAQ guide",
        links: [
          { label: "Start Your Project", url: "/project" }
        ]
      };
    }
  }

  // 5. Casual greetings (return natural response with NO action buttons)
  if (/^(hi|hello|hey|namaste|good\s*(morning|afternoon|evening)|hola|yo)\b[\s!.?]*$/i.test(q)) {
    return {
      answer: "Hi! Welcome to Trinity Tech. Are you planning a new website or looking to improve an existing one?",
      mode: "FAQ guide",
      links: []
    };
  }

  // 6. Direct request to start or submit project
  if (/submit\s+(my\s+)?project|start\s+(a\s+|my\s+)?project|get\s+started|start\s+now|how\s+do\s+i\s+start/i.test(q)) {
    return {
      answer: "Starting is simple and takes just 4 easy steps on our Project page (/project). Select your website category, choose features, set design preferences, and connect directly on WhatsApp. You'll immediately receive your sequential Tracking ID.",
      mode: "FAQ guide",
      links: [
        { label: "Start Your Project", url: "/project" }
      ]
    };
  }

  // 7. Project tracking queries
  if (/tt-\d|sxd-|track|tracking|project status|check my project|status/i.test(q)) {
    return {
      answer: "You can track your project anytime on our Track Project page at /track. Enter your unique Tracking ID (such as TT-001) and your registered email address to view real-time countdown days, milestone progress, and updates.",
      mode: "FAQ guide",
      links: [
        { label: "Track My Project", url: "/track" }
      ]
    };
  }

  // 8. Clothing shop / Store recommendation
  if (/clothing|apparel|online shop|clothing shop|retail/i.test(q)) {
    return {
      answer: "For a clothing shop, an E-Commerce Website or product catalogue is the ideal choice. Would you like customers to browse your collection and contact you through WhatsApp, or place orders and pay directly on the website?",
      mode: "FAQ guide",
      links: [
        { label: "Start Your Project", url: "/project?category=" + encodeURIComponent("E-Commerce Website") }
      ]
    };
  }

  // 9. Online payments query
  if (/online payments?|pay online|upi|payment gateway|accept payments/i.test(q)) {
    return {
      answer: "Yes, we integrate secure online payment gateways supporting UPI (Google Pay, PhonePe, Paytm), credit/debit cards, and net banking with instant checkout notifications and receipt generation.",
      mode: "FAQ guide",
      links: [
        { label: "Start Your Project", url: "/project?category=" + encodeURIComponent("E-Commerce Website") }
      ]
    };
  }

  // 10. Pricing & budgets
  if (/price|cost|budget|pricing|rate|how much|what does a website cost/i.test(q)) {
    const budgetNote = budgetStr ? (" For a budget preference around " + budgetStr + ", we can scope a clean, focused version with essential features first.") : "";
    return {
      answer: "At Trinity Tech, every website is scoped individually based on your specific requirements rather than using rigid generic packages." + budgetNote + " Share your brief through Start Your Project to receive a tailored estimate.",
      mode: "FAQ guide",
      links: [
        { label: "Start Your Project", url: "/project" }
      ]
    };
  }

  // 10b. Prototypes / samples of each website type
  if (/prototype|sample (site|website)|demo (site|website)|example (site|website)|see an example/i.test(q)) {
    return {
      answer: "We have a working prototype for every website type — business, online store, booking, custom web app, restaurant, shop, school, blog, agency, portfolio, quiz, landing page, invitation, survey and photography gallery. Each one shows several ready-made models you can click through. Open the Work page and pick the type closest to your business.",
      mode: "FAQ guide",
      links: [
        { label: "See all prototypes", url: "/work" },
        { label: "Start Your Project", url: "/project" }
      ]
    };
  }

  // 11. Portfolio / Previous work
  if (/work|portfolio|previous project|past work|case stud|projects/i.test(q)) {
    return {
      answer: "We have four live portfolio projects: StarX Live (entertainment website), TicketX (event booking platform), ABPS Books (online bookstore) and StarX Connect (digital card), plus 12 prototypes, one for each website type we build. You can open all of them from Our Work.",
      mode: "FAQ guide",
      links: [
        { label: "View Projects", url: "/work" }
      ]
    };
  }

  // 12. General website recommendations / online store
  if (/online store|ecommerce|e-commerce|sell products|shopping/i.test(q)) {
    return {
      answer: "Yes! We design and build modern online stores and e-commerce websites with clear product catalogues, mobile shopping, WhatsApp ordering, and secure payment checkout (UPI, cards, net banking).",
      mode: "FAQ guide",
      links: [
        { label: "Start Your Project", url: "/project?category=" + encodeURIComponent("E-Commerce Website") }
      ]
    };
  }

  if (/right for me|what website is right|what kind of website|which website|help me decide/i.test(q)) {
    return {
      answer: "We build " + DOMAINS.length + " kinds of websites:\n" + DOMAIN_LIST_TEXT + "\nTell me what you're planning, and I'll guide you to the right one!",
      mode: "FAQ guide",
      links: [
        { label: "See prototypes", url: "/work" },
        { label: "Start Your Project", url: "/project" }
      ]
    };
  }

  // Fallback default
  return {
    answer: "I may not have a reliable answer for that while live AI is unavailable. Could you tell me a little more? I can help with Trinity Tech services, projects, pricing and contact details.",
    mode: "FAQ guide",
    links: []
  };
}
function getSmtpConfig(e) {
  return {
    siteUrl: e.SITE_URL,
    smtpHost: e.SMTP_HOST,
    smtpPort: e.SMTP_PORT,
    smtpSecure: e.SMTP_SECURE,
    smtpUser: e.SMTP_USER,
    smtpPass: e.SMTP_PASS,
    fromEmail: e.SMTP_FROM_EMAIL,
    toEmail: e.OWNER_NOTIFICATION_EMAIL,
    resendApiKey: e.RESEND_API_KEY,
  };
}


const OWNER_UID = "3984ceee-869a-432f-a5dd-23eb615d234d";

const db = () => {
  const e = env();
  return e.SUPABASE_URL && e.SUPABASE_SERVICE_ROLE_KEY
    ? createClient(e.SUPABASE_URL, e.SUPABASE_SERVICE_ROLE_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;
};

const fail = (status, message) => Object.assign(new Error(message), { status });

const checked = async (query) => {
  const r = await query;
  if (r.error) {
    // server log only — visitors see the friendly message below
    console.error("[db]", r.error.code || "", r.error.message || r.error);
    throw fail(
      503,
      "The database is not ready. Please contact the business by email.",
    );
  }
  return r.data;
};

async function site(client) {
  if (!client) return seed;
  const rows = await checked(
    client.from("studio_content").select("data").eq("id", "site").maybeSingle(),
  );
  return withNewDomains(rows?.data || seed);
}

/**
 * Content saved in the database before new website types were added would
 * hide them. Add any domain the saved copy is missing (by id / category),
 * keeping every edit the admins made to the existing ones.
 */
const REMOVED = /^(calculator|Calculator Tools)$/;
const keep = (list, keyOf) => (Array.isArray(list) ? list.filter((x) => !REMOVED.test(String(keyOf(x)))) : list);

export function withNewDomains(saved) {
  if (!saved || saved === seed) return saved;
  const out = { ...saved };
  // Correct only the known retired deployment; preserve other admin edits.
  if (Array.isArray(saved.projects)) {
    out.projects = saved.projects.map((project) =>
      project.slug === "ticketx" && /^https:\/\/ticket-x-theta\.vercel\.app\/?$/.test(project.url)
        ? { ...project, url: "https://ticket-x-spideyy.vercel.app/" }
        : project,
    );
  }
  out.websiteCategories = keep(saved.websiteCategories, (c) => c.id);
  out.enquiryCategories = keep(saved.enquiryCategories, (c) => c.id);
  out.services = keep(saved.services, (c) => c.category);
  saved = out;
  const addMissing = (list, extra, keyOf) => {
    if (!Array.isArray(list) || !Array.isArray(extra)) return list;
    const have = new Set(list.map(keyOf));
    const missing = extra.filter((x) => !have.has(keyOf(x)));
    if (!missing.length) return list;
    // keep "Other / Custom" and "Not sure" at the end
    const tail = (x) => /custom|not_sure|not sure|other/i.test(String(keyOf(x)));
    return [...list.filter((x) => !tail(x)), ...missing.filter((x) => !tail(x)), ...list.filter(tail), ...missing.filter(tail)];
  };
  out.websiteCategories = addMissing(saved.websiteCategories, seed.websiteCategories, (c) => c.id);
  out.enquiryCategories = addMissing(saved.enquiryCategories, seed.enquiryCategories, (c) => c.id);
  out.services = addMissing(saved.services, seed.services, (c) => c.category);
  return out;
}

async function rate(client, req, scope, max) {
  if (!env().RATE_LIMIT_SALT)
    throw fail(
      503,
      "Submission service needs configuration. Please email the business.",
    );
  const ip = String(
    req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown",
  ).split(",")[0].trim();
  const key = digest(
    env().RATE_LIMIT_SALT +
      scope +
      (scope.startsWith("pin:") || ["enquiry-global", "support-global"].includes(scope) ? "" : ip),
  );
  const allowed = await checked(
    client.rpc("studio_limit", { key_value: key, maximum: max, seconds: 3600 }),
  );
  if (!allowed) throw fail(429, "Too many attempts. Please try again later.");
}

async function owner(client, req) {
  const token = String(req.headers.authorization || "").replace(/^Bearer /, "");
  if (!token) throw fail(401, "Sign in to continue.");
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user)
    throw fail(401, "Your session has expired. Sign in again.");
  if (data.user.id !== OWNER_UID)
    throw fail(403, "Owner access only.");

  let sessionId = "";
  try {
    sessionId = JSON.parse(
      Buffer.from(token.split(".")[1], "base64url").toString(),
    ).session_id || "";
  } catch {
    sessionId = "";
  }

  return {
    id: data.user.id,
    token,
    session: sessionId,
  };
}

async function unlocked(client, req, user) {
  const cookie = String(req.headers.cookie || "")
    .split(";")
    .map((s) => s.trim())
    .find((s) => s.startsWith("studio_unlock="))
    ?.slice(14);
  if (!cookie) throw fail(403, "Enter your private verification code.");

  let query = client
    .from("studio_sessions")
    .select("*")
    .eq("hash", digest(cookie))
    .eq("owner_id", user.id)
    .gt("expires_at", new Date().toISOString());

  if (user.session) {
    query = query.eq("auth_session", user.session);
  }

  const row = await checked(query.maybeSingle());
  if (!row) throw fail(403, "Workspace locked. Verify your code again.");
  return row;
}

/** Who is signed in. The legacy owner code (no named admin) counts as superadmin. */
function whoIs(row) {
  const p = row?.admin_id ? ADMIN_PROFILES[row.admin_id] : null;
  return p
    ? { id: row.admin_id, name: p.name, fullName: p.fullName, role: p.role, access: p.access }
    : { id: "owner", name: "Owner", fullName: "Trinity Tech", role: "Owner", access: "superadmin" };
}
// every admin may email clients (each send is logged with their name); deleting and settings stay Super Admin
const SUPER_ONLY = new Set(["delete-enquiry", "delete-project", "delete-media", "test-email", "verify-smtp", "retry-email", "setup-code", "test-ai"]);

async function audit(client, action) {
  try {
    if (client) {
      await checked(client.from("studio_audit").insert({ action }));
    }
  } catch {
    /* non-blocking audit */
  }
}

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");

  const send = (code, body) => {
    res.statusCode = code;
    res.end(JSON.stringify(body));
  };

  try {
    const path = new URL(req.url, "http://local").pathname;
    const client = db();
    if (path === "/api/launch-mail-dispatch") {
      return handleLaunchDispatch(req, res, { client, environment: env() });
    }
    let body = {};

    if (req.method === "OPTIONS") {
      const origin = req.headers?.origin;
      if (origin && isAllowedOrigin(origin, env())) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        res.setHeader(
          "Access-Control-Allow-Headers",
          "Content-Type, Authorization, x-owner-authorization"
        );
      }
      res.statusCode = 204;
      return res.end();
    }

    if (req.method === "POST") {
      const origin = req.headers?.origin;
      if (!origin || !isAllowedOrigin(origin, env())) {
        throw fail(403, "Request origin is not allowed.");
      }

      if (req.body)
        body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
      else {
        let raw = "";
        for await (const chunk of req) {
          raw += chunk;
          if (raw.length > 4400000) throw fail(413, "Request too large.");
        }
        body = raw ? JSON.parse(raw) : {};
      }
    }

    if (path === "/api/site" && req.method === "GET") {
      const s = await site(client);
      return send(200, {
        site: { ...s, projects: s.projects.filter((p) => p.published && !RETIRED_PROJECTS.has(p.slug)) },
        backendReady: !!client,
      });
    }

    if (path === "/api/enquiry" && req.method === "POST") {
      const data = enquiry(body);
      if (body.website) throw fail(400, "Unable to accept this submission.");
      if (!client)
        throw fail(
          503,
          "Enquiries are not connected yet. Please email trinitytech27@gmail.com.",
        );

      await rate(client, req, "enquiry", 5);
      await rate(client, req, "enquiry-global", 100);

      // Request-level idempotency to prevent duplicate submissions on repeated clicks
      if (data.idempotency_key) {
        try {
          const { data: existing } = await client
            .from("studio_enquiries")
            .select("id, tracking_code, data")
            .filter("data->>idempotency_key", "eq", data.idempotency_key)
            .limit(1)
            .maybeSingle();
          if (existing && existing.tracking_code) {
            return send(200, {
              ok: true,
              trackingCode: existing.tracking_code,
              idempotent: true,
            });
          }
        } catch {
          /* ignore idempotency lookup failure and proceed */
        }
      }

      // Generate sequential tracking code TT-001, TT-002, etc.
      let trackingCode = null;
      try {
        const { data: codeData, error: codeErr } = await client.rpc("studio_generate_tracking_code");
        if (!codeErr && codeData) {
          trackingCode = codeData;
        }
      } catch {
        /* fallback to database count */
      }
      if (!trackingCode) {
        try {
          const { count } = await client.from("studio_enquiries").select("id", { count: "exact", head: true });
          const nextNum = (count || 0) + 1;
          trackingCode = nextNum < 1000 ? `TT-${String(nextNum).padStart(3, "0")}` : `TT-${nextNum}`;
        } catch {
          try {
            const { data: latest } = await client
              .from("studio_enquiries")
              .select("tracking_code")
              .order("created_at", { ascending: false })
              .limit(1)
              .maybeSingle();
            const match = latest?.tracking_code?.match(/(?:TT|SXD)-(\d+)/);
            const nextNum = match ? parseInt(match[1], 10) + 1 : 1;
            trackingCode = nextNum < 1000 ? `TT-${String(nextNum).padStart(3, "0")}` : `TT-${nextNum}`;
          } catch {
            trackingCode = "TT-001";
          }
        }
      }

      const insertRecord = {
        data,
        tracking_code: trackingCode,
        phone: data.phone || null,
        whatsapp: data.whatsapp || null,
        preferred_contact: data.preferred_contact || "email",
        city: data.city || null,
        country: data.country || null,
        website_url: data.website_url || null,
        is_individual: Boolean(data.is_individual),
        status: "new",
        read: false,
        email_status: "pending",
      };

      let insertedId = null;
      try {
        const r = await client.from("studio_enquiries").insert(insertRecord).select("id").single();
        if (r.data?.id) insertedId = r.data.id;
      } catch {
        const r = await checked(
          client.from("studio_enquiries").insert({ data, status: "new", read: false, email_status: "pending" }).select("id").single(),
        );
        insertedId = r.id;
      }

      // Automatic Transactional Email Notifications via Resend (Owner & Customer)
      let emailStatus = "unconfigured";
      try {
        const emailResult = await sendEnquiryNotification({
          ...data,
          tracking_code: trackingCode,
        }, {
          siteUrl: env().SITE_URL,
          resendApiKey: env().RESEND_API_KEY,
          fromEmail: env().RESEND_FROM_EMAIL,
          toEmail: env().OWNER_NOTIFICATION_EMAIL || "trinitytech27@gmail.com",
        }, client);

        if (emailResult.success) {
          emailStatus = "sent";
          if (insertedId) {
            await client
              .from("studio_enquiries")
              .update({ email_status: "sent" })
              .eq("id", insertedId);
          }
          await audit(client, "Enquiry notification email sent via Resend (" + trackingCode + ")");
        } else if (!emailResult.skipped) {
          emailStatus = "failed";
          if (insertedId) {
            await client
              .from("studio_enquiries")
              .update({ email_status: "failed" })
              .eq("id", insertedId);
          }
          await audit(client, "Enquiry notification email failed: " + (emailResult.error || "unknown error"));
        }
      } catch {
        /* ensure customer enquiry submission is never failed by email errors */
      }

      return send(201, { saved: true, trackingCode, emailStatus });
    }

    if (path === "/api/support-ticket" && req.method === "POST") {
      if (!client) throw fail(503, "Support tickets are temporarily unavailable. Please contact the studio by email.");
      const record = supportTicketInput(body);
      await rate(client, req, "support-ticket", 4);
      await rate(client, req, "support-global", 100);
      const reference = newSupportReference();
      const result = await client.from("studio_support_tickets").insert({ ...record, reference }).select("reference").single();
      // Never show success or a reference before actual persistence is confirmed.
      if (result.error || result.data?.reference !== reference) throw fail(503, "Your ticket could not be saved. Please try again later or contact the studio by email.");
      return send(201, { reference });
    }

    if (path === "/api/track" && req.method === "POST") {
      if (!client)
        throw fail(503, "Tracking service is temporarily unavailable. Please email trinitytech27@gmail.com.");

      await rate(client, req, "track", 30);

      const action = body.action || "status";

      if (action === "verify") {
        const rawCode = String(body.trackingCode || "").trim().toUpperCase();
        const rawEmail = String(body.email || "").trim().toLowerCase();

        if (!/^(TT|SXD)-\d+$/i.test(rawCode) || !/^\S+@\S+\.\S+$/.test(rawEmail)) {
          throw fail(400, "Please enter a valid Tracking ID (e.g. TT-001) and your registered email address.");
        }

        let matched = false;

        try {
          const { data: projectRow } = await client
            .from("studio_projects")
            .select("id, tracking_code, client_email")
            .eq("tracking_code", rawCode)
            .maybeSingle();

          if (projectRow && projectRow.client_email?.toLowerCase() === rawEmail) {
            matched = true;
          }
        } catch {
          /* ignore */
        }

        if (!matched) {
          try {
            const { data: enquiryRows } = await client
              .from("studio_enquiries")
              .select("id, tracking_code, data")
              .eq("tracking_code", rawCode)
              .limit(1);

            const row = enquiryRows?.[0];
            if (row && (row.data?.email?.toLowerCase() === rawEmail || row.email?.toLowerCase() === rawEmail)) {
              matched = true;
            }
          } catch {
            /* ignore */
          }
        }

        if (!matched) {
          throw fail(404, "No project or enquiry was found matching this Tracking ID and Email combination. Please check your confirmation email.");
        }

        const token = randomBytes(24).toString("hex");
        const expiresAt = new Date(Date.now() + 3600000).toISOString();

        // the status step only accepts a saved token, so never hand out one
        // that could not be saved
        await checked(
          client.from("studio_tracking_verifications").insert({
            tracking_code: rawCode,
            email: rawEmail,
            token,
            expires_at: expiresAt,
          }),
        );

        return send(200, {
          verified: true,
          token,
          trackingCode: rawCode,
        });
      }

      if (action === "status") {
        const rawCode = String(body.trackingCode || "").trim().toUpperCase();
        const token = String(body.token || "").trim();

        if (!rawCode || !token) {
          throw fail(401, "Please verify your email address to view this project.");
        }

        // only a token issued by "verify" for this code, and not yet expired,
        // opens the project; a failed lookup never counts as a pass
        let tokenValid = false;
        if (/^[a-f0-9]{48}$/.test(token)) {
          try {
            const { data: tokenRow } = await client
              .from("studio_tracking_verifications")
              .select("expires_at")
              .eq("tracking_code", rawCode)
              .eq("token", token)
              .maybeSingle();

            if (tokenRow && new Date(tokenRow.expires_at).getTime() > Date.now()) {
              tokenValid = true;
            }
          } catch {
            /* treated as not verified */
          }
        }

        if (!tokenValid) {
          throw fail(401, "Your verification session has expired. Please verify your email again.");
        }

        let project = null;
        let enquiryRow = null;

        try {
          const pr = await client.from("studio_projects").select("*").eq("tracking_code", rawCode).maybeSingle();
          if (pr.data) project = pr.data;
        } catch {
          /* ignore */
        }

        try {
          const er = await client.from("studio_enquiries").select("*").eq("tracking_code", rawCode).maybeSingle();
          if (er.data) enquiryRow = er.data;
        } catch {
          /* ignore */
        }

        if (!project && !enquiryRow) {
          throw fail(404, "Project record not found.");
        }

        const defaultMilestones = [
          { name: "Enquiry Received & Scoping", completed: true },
          { name: "Requirements Confirmation & Proposal", completed: Boolean(project) },
          { name: "Core Architecture & Design Concept", completed: (project?.progress_pct || 0) >= 40 },
          { name: "Active Development & Feature Build", completed: (project?.progress_pct || 0) >= 75 },
          { name: "Quality Assurance & Responsive Testing", completed: (project?.progress_pct || 0) >= 90 },
          { name: "Production Deployment & Handover", completed: (project?.progress_pct || 0) === 100 },
        ];

        const daysRemaining = calculateDaysRemainingIST(project?.target_date);

        const statusLabels = {
          enquiry_received: "Enquiry Received",
          under_review: "Under Review",
          more_details_needed: "More Details Needed",
          accepted: "Accepted",
          planning: "Planning",
          designing: "Designing",
          development_in_progress: "Development in Progress",
          in_progress: "Development in Progress",
          "in-progress": "Development in Progress",
          testing: "Testing",
          waiting_for_customer: "Waiting for Customer",
          on_hold: "On Hold",
          ready_for_review: "Ready for Review",
          completed: "Completed",
          delivered: "Delivered",
          closed: "Delivered",
          declined: "Declined",
          new: "Enquiry Received",
        };

        const currentStatusKey = project?.status || enquiryRow?.status || "under_review";
        const statusLabel = statusLabels[currentStatusKey] || "Under Review";

        let formattedTimeline = "Expected completion date not confirmed yet.";
        if (currentStatusKey === "on_hold") {
          formattedTimeline = "Project is on hold";
        } else if (currentStatusKey === "completed" || currentStatusKey === "delivered" || currentStatusKey === "closed") {
          formattedTimeline = "Completed";
        } else if (daysRemaining) {
          formattedTimeline = daysRemaining;
        }

        const sanitized = {
          trackingCode: rawCode,
          title: project?.title || enquiryRow?.data?.company || (enquiryRow?.data?.name ? `${enquiryRow.data.name}'s Project` : "Client Project"),
          service: project?.service || enquiryRow?.data?.service || "Digital Development",
          status: currentStatusKey,
          statusLabel,
          progressPct: project?.progress_pct ?? (enquiryRow?.status === "new" ? 15 : 30),
          milestones: (Array.isArray(project?.milestones) && project.milestones.length > 0) ? project.milestones : defaultMilestones,
          startDate: project?.start_date || null,
          targetDate: project?.target_date || null,
          completedDate: project?.completed_date || null,
          daysRemaining: formattedTimeline,
          publicUpdate: project?.public_update || (enquiryRow?.status === "new" ? "We have received your enquiry and are reviewing the technical requirements. We will be in touch shortly." : "Project is moving forward according to schedule."),
          publicUpdateTime: project?.public_update_time || enquiryRow?.created_at,
          liveUrl: project?.live_url || null,
          updates: (Array.isArray(project?.updates) ? project.updates : [])
            .map((u) => ({ text: String(u?.text || ""), at: u?.at || null }))
            .filter((u) => u.text),
          createdAt: enquiryRow?.created_at || project?.created_at,
        };

        return send(200, { project: sanitized });
      }

      throw fail(400, "Unknown tracking action.");
    }

    if (path === "/api/chat" && req.method === "GET") {
      const openAiKey = (env().OPENAI_API_KEY || "").trim();
      const stats = getAiStats();
      const isConfigured = Boolean(openAiKey && openAiKey.length > 5);
      const isQuotaExhausted = Boolean(stats.lastError && stats.lastError.includes("credit_balance_exhausted"));
      const statusLabel = isConfigured && !isQuotaExhausted ? "Available" : "Limited Assistance";

      return send(200, {
        status: statusLabel,
        provider: "OpenAI",
        model: env().OPENAI_MODEL || "gpt-4o-mini",
        requestsToday: stats.requestsToday,
        errorsToday: stats.errorsToday,
        lastError: stats.lastError || null,
      });
    }

    if (path === "/api/chat" && req.method === "POST") {
      if (
        typeof body.question !== "string" ||
        body.question.length > 1000 ||
        !body.question.trim()
      )
        throw fail(400, "Please enter a question under 1,000 characters.");

      const contentSite = await site(client);
      const s = {
        ...contentSite,
        projects: (contentSite.projects || []).filter((p) => p.published && !RETIRED_PROJECTS.has(p.slug)),
      };

      if (contentSite.assistantEnabled === false) {
        return send(200, {
          answer: "Spideyy is currently offline. You can share your project requirements directly through our Project page.",
          mode: "Unavailable",
          links: [{ label: "Start Your Project", url: "/project" }],
        });
      }

      const rawQ = body.question.trim();
      const openAiKey = (env().OPENAI_API_KEY || "").trim();
      const openAiModel = env().OPENAI_MODEL || "gpt-4o-mini";
      const isAiConfigured = Boolean(openAiKey && openAiKey.length > 5);

      // -------------------------------------------------------------
      // 1. PRIMARY ENGINE: Real OpenAI API Conversational Intelligence
      // -------------------------------------------------------------
      if (isAiConfigured) {
        const stats = getAiStats();
        const dailyLimit = Number(contentSite.aiDailyLimit || 100);

        if (client) {
          try {
            await rate(client, req, "chat", 30);
          } catch {}
        }

        if (stats.requestsToday < dailyLimit) {
          try {
            const history = Array.isArray(body.history) ? body.history : [];
            const historyMessages = history
              .slice(-10)
              .map((h) => ({
                role: h.role === "user" ? "user" : "assistant",
                content: String(h.text || h.content || "").slice(0, 600),
              }))
              .filter((m) => m.content);

            const systemPrompt =
              "You are Spideyy, the official intelligent website consultant and project advisor for Trinity Tech (a premier modern digital studio led by Sanjay, Co-Founder at CodeXa Agency)." +
              "\n\nCRITICAL CONVERSATIONAL GUIDELINES:" +
              "\n1. NATURAL & AUTHENTIC TONE: Speak naturally, warmly, and professionally like an expert website consultant. Do NOT sound robotic, repetitive, or like a keyword-matching FAQ bot. Never start every answer with the same greeting. Reply naturally to greetings, holidays and thanks; do not redirect these to sales or add project CTAs. Answer unrelated questions honestly within your capability and never invent facts." +
              "\n2. ACTIVE CONVERSATION MEMORY: Maintain complete multi-turn context. Always remember what business the customer mentioned (e.g. clothing shop, cafe, studio), their earlier answers, and their preferences across the entire conversation. If they ask 'What business did I mention earlier?' or 'What did I just ask you?', refer accurately to their previous messages." +
              "\n3. STRICT RESPECT FOR NEGATIVE REQUIREMENTS: If a customer says 'I don't want online payments', 'no customer login', 'only WhatsApp orders', 'no admin dashboard', 'my budget is limited', or 'I already have a website'—STRICTLY RESPECT their choice. NEVER recommend or push features they specifically excluded. Recommend streamlined alternatives (e.g., product catalogue with WhatsApp ordering instead of full checkout)." +
              "\n4. ENGLISH & TELUGU-ENGLISH UNDERSTANDING: Understand natural English and conversational mixed Telugu-English (e.g., 'Naku clothing shop undhi, budget ₹5000. Simple website kavali', 'cost entha', 'ela start cheyali'). Understand their business, budget, and scope from the Telugu-English input and respond warmly in friendly English addressing their specific needs." +
              "\n5. BUDGET UNDERSTANDING: When a customer mentions a budget (e.g. ₹5,000), treat it as their preferred target. Explain what lean scope or MVP is achievable (e.g. focused WhatsApp catalogue or portfolio), what features can be phased in later, and NEVER promise rigid fixed quotes or invent pricing. Guide them to submit a project brief for a tailored estimate." +
              "\n6. WEBSITE TYPES WE BUILD (start link, then a prototype or live example the customer can open):" +
              DOMAINS.map(([label, use, url, kind]) => "\n   - " + label + ": " + use + " (/project?category=" + encodeURIComponent(label.replace(" / Online Store", "")) + "; " + kind + ": " + url + ")").join("") +
              "\n7. PROJECT ENQUIRY INTEGRATION: When a customer is ready to begin, recommend 'Start Your Project' at /project (or /project?category=...)." +
              "\n8. TRACKING INTEGRATION: When asked about a tracking code (e.g. TT-001), explain the secure tracking process at /track. Never disclose private client or project details in chat." +
              "\n9. VERIFIED PORTFOLIO: Reference the real 4 projects (StarX Live, TicketX, ABPS Books, StarX Connect) and the 12 prototypes (one per website type, listed above), and direct to /work when requested. When a customer names their business, suggest the matching prototype link so they can see an example." +
              "\n10. ACTION BUTTONS: Only provide action buttons when genuinely relevant (e.g. viewing projects or starting a brief). For casual greetings (e.g. 'hello'), respond conversationally without pushing buttons." +
              (contentSite.knowledge ? ("\n\nAPPROVED BUSINESS KNOWLEDGE:\n" + contentSite.knowledge) : "");

            const openAiBody = {
              model: openAiModel,
              messages: [
                { role: "system", content: systemPrompt },
                ...historyMessages,
                { role: "user", content: rawQ },
              ],
              max_tokens: Number(contentSite.aiMaxTokens || 450),
              temperature: 0.65,
            };

            const fetchImpl = env().OPENAI_FETCH || globalThis.fetch;
            const r = await fetchImpl("https://api.openai.com/v1/chat/completions", {
              method: "POST",
              headers: {
                Authorization: "Bearer " + openAiKey,
                "Content-Type": "application/json",
              },
              body: JSON.stringify(openAiBody),
              signal: AbortSignal.timeout(18000),
            });

            if (r.ok) {
              const d = await r.json();
              const text = d.choices?.[0]?.message?.content?.trim();
              if (text) {
                const answer = text;
                const mode = "AI assistant";
                const links = extractChatLinks(rawQ, text);
                stats.requestsToday++;
                stats.lastUsed = new Date().toISOString();
                stats.lastModel = openAiModel;
                return send(200, { answer, mode, links });
              }
            } else {
              const errData = await r.json().catch(() => ({}));
              const errMsg = errData.error?.message || ("OpenAI API returned status " + r.status);
              stats.errorsToday++;
              stats.lastError = sanitizeAiError("[OpenAI " + r.status + ": " + (errData.error?.code || "error") + "] " + errMsg, openAiKey);
              console.error("[Spideyy AI Diagnostic]", stats.lastError);
            }
          } catch (err) {
            stats.errorsToday++;
            stats.lastError = sanitizeAiError(err.message, openAiKey);
            console.error("[Spideyy AI Diagnostic]", stats.lastError);
          }
        } else {
          stats.lastError = "Daily request quota reached (" + dailyLimit + " requests). Operating in fallback mode.";
        }
      }

      // -------------------------------------------------------------
      // 2. SECONDARY ENGINE: Context-Aware Intelligent Fallback
      // (Active when OpenAI is unavailable, quota exhausted, or offline)
      // -------------------------------------------------------------
      const fallback = runIntelligentFallback(rawQ, body.history, s);
      return send(200, {
        answer: fallback.answer,
        mode: fallback.mode || "FAQ guide",
        links: fallback.links || [],
      });
    }

    if (path === "/api/admin" || path === "/api/spideyy") {
      if (!client)
        throw fail(503, "Dedicated Supabase backend is not configured.");

      const ip = String(
        req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown",
      ).split(",")[0].trim();
      const ipHash = digest(ip);

      // Lockout status check (publicly callable by owner workspace frontend)
      if (req.method === "POST" && body.action === "lockout-status") {
        const codeLockout = await getLockoutStatus(client, "code:owner");
        const passwordLockout = await getLockoutStatus(client, "password:owner");
        const config = await client
          .from("studio_owner_config")
          .select("pin_verifier")
          .eq("owner_id", OWNER_UID)
          .maybeSingle();
        const verifier = env().ADMIN_PIN_VERIFIER || config?.data?.pin_verifier;

        return send(200, {
          codeLockout,
          passwordLockout,
          pinConfigured: !!verifier || adminVerifiers().length > 0,
        });
      }

      // PRIMARY LOGIN — SECRET CODE
      if (req.method === "POST" && body.action === "login-code") {
        const ipScope = "code:ip:" + ipHash;

        // Check connection-level lockout (10 failed attempts -> 15 min lock)
        const ipLockout = await getLockoutStatus(client, ipScope);
        if (ipLockout.locked) {
          throw fail(
            429,
            `Too many failed attempts from your connection. Locked out for ${ipLockout.remainingSeconds} seconds.`,
          );
        }

        // Check owner secret code lockout (3 failed attempts -> 3 min lock)
        const ownerLockout = await getLockoutStatus(client, "code:owner");
        if (ownerLockout.locked) {
          throw fail(
            429,
            `Too many unsuccessful attempts. Secret code authentication is locked for ${ownerLockout.remainingSeconds} seconds.`,
          );
        }

        const config = await checked(
          client
            .from("studio_owner_config")
            .select("pin_verifier")
            .eq("owner_id", OWNER_UID)
            .maybeSingle(),
        );
        const verifier = env().ADMIN_PIN_VERIFIER || config?.pin_verifier;
        const named = adminVerifiers().length > 0;

        if (!verifier && !named) {
          throw fail(
            400,
            "Private access codes are not configured yet. Set ADMIN_PIN_VERIFIERS on the server.",
          );
        }

        // Named admins first (Sanju / Maddy / Jose), then the legacy owner code
        const admin = named ? matchAdmin(String(body.code || "")) : null;
        const isValid = !!admin || (!!verifier && verifyPin(body.code, verifier));
        if (!isValid) {
          await recordFailedAttempt(client, ipScope, 10, 15);
          const failStatus = await recordFailedAttempt(client, "code:owner", 3, 3);
          if (failStatus.locked) {
            throw fail(
              429,
              "Too many unsuccessful attempts. Secret code authentication is locked for 3 minutes.",
            );
          }
          const remaining = 3 - failStatus.failedAttempts;
          throw fail(
            403,
            `Authentication was not accepted. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining before a 3-minute lockout.`,
          );
        }

        // Valid secret code: clear lockouts
        await clearLockout(client, "code:owner");
        await clearLockout(client, ipScope);

        // Issue official Supabase session for owner so RLS is satisfied
        let userSessionId = randomBytes(16).toString("hex");
        let sessionToken = null;
        let sessionRefresh = null;
        try {
          if (client.auth?.admin) {
            const { data: userData } = await client.auth.admin.getUserById(OWNER_UID);
            if (userData?.user?.email) {
              const { data: linkData } = await client.auth.admin.generateLink({
                type: "magiclink",
                email: userData.user.email,
              });
              if (linkData?.properties?.hashed_token) {
                // sign in on a throwaway client: verifying on the shared
                // service-role client would switch its later queries to the
                // owner's (restricted) role and break the session insert
                const { data: authData } = await (db() || client).auth.verifyOtp({
                  token_hash: linkData.properties.hashed_token,
                  type: "magiclink",
                });
                if (authData?.session) {
                  sessionToken = authData.session.access_token;
                  sessionRefresh = authData.session.refresh_token || null;
                  userSessionId = JSON.parse(
                    Buffer.from(sessionToken.split(".")[1], "base64url").toString(),
                  ).session_id || userSessionId;
                }
              }
            }
          }
        } catch {
          /* offline / test mock fallback */
        }

        const token = randomBytes(32).toString("hex");
        await checked(
          client.from("studio_sessions").insert({
            hash: digest(token),
            owner_id: OWNER_UID,
            auth_session: userSessionId,
            admin_id: admin ? admin.id : null,
            expires_at: new Date(Date.now() + 1800000).toISOString(),
          }),
        );

        res.setHeader(
          "Set-Cookie",
          "studio_unlock=" +
            token +
            "; HttpOnly; SameSite=Strict; Path=/; Max-Age=1800" +
            (env().VERCEL ? " ; Secure" : ""),
        );

        await audit(
          client,
          admin ? `Workspace unlocked by ${admin.name} (${admin.fullName})` : "Owner workspace unlocked via secret code",
        );
        return send(200, {
          ok: true,
          sessionToken,
          sessionRefresh,
          admin: admin ? { name: admin.name, fullName: admin.fullName, role: admin.role } : null,
        });
      }

      // SECONDARY LOGIN — LOGIN WITH SPIDEYY (Email + Password)
      if (req.method === "POST" && body.action === "login-password") {
        const ipScope = "password:ip:" + ipHash;

        // Check connection lockout (10 attempts -> 15 min lock)
        const ipLockout = await getLockoutStatus(client, ipScope);
        if (ipLockout.locked) {
          throw fail(
            429,
            `Too many failed attempts from your connection. Locked out for ${ipLockout.remainingSeconds} seconds.`,
          );
        }

        // Check credential lockout (3 attempts -> 3 min lock)
        const ownerLockout = await getLockoutStatus(client, "password:owner");
        if (ownerLockout.locked) {
          throw fail(
            429,
            `Too many unsuccessful attempts. Credential authentication is locked for ${ownerLockout.remainingSeconds} seconds.`,
          );
        }

        if (!body.email || !body.password) {
          throw fail(400, "Email and password are required.");
        }

        // separate client, so the shared service-role client keeps its role
        const { data: authData, error: authError } = await (db() || client).auth.signInWithPassword({
          email: String(body.email).trim(),
          password: String(body.password),
        });

        if (authError || !authData?.user || authData.user.id !== OWNER_UID) {
          await recordFailedAttempt(client, ipScope, 10, 15);
          const failStatus = await recordFailedAttempt(client, "password:owner", 3, 3);
          if (failStatus.locked) {
            throw fail(
              429,
              "Too many unsuccessful attempts. Credential authentication is locked for 3 minutes.",
            );
          }
          const remaining = 3 - failStatus.failedAttempts;
          throw fail(
            403,
            `Authentication was not accepted. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining before a 3-minute lockout.`,
          );
        }

        // Valid credentials: clear lockouts
        await clearLockout(client, "password:owner");
        await clearLockout(client, ipScope);

        const config = await checked(
          client
            .from("studio_owner_config")
            .select("pin_verifier")
            .eq("owner_id", OWNER_UID)
            .maybeSingle(),
        );
        const verifier = env().ADMIN_PIN_VERIFIER || config?.pin_verifier;

        const token = randomBytes(32).toString("hex");
        let sessionId = randomBytes(16).toString("hex");
        try {
          sessionId = JSON.parse(
            Buffer.from(authData.session.access_token.split(".")[1], "base64url").toString(),
          ).session_id || sessionId;
        } catch {
          /* use fallback */
        }

        await checked(
          client.from("studio_sessions").insert({
            hash: digest(token),
            owner_id: OWNER_UID,
            auth_session: sessionId,
            expires_at: new Date(Date.now() + 1800000).toISOString(),
          }),
        );

        res.setHeader(
          "Set-Cookie",
          "studio_unlock=" +
            token +
            "; HttpOnly; SameSite=Strict; Path=/; Max-Age=1800" +
            (env().VERCEL ? " ; Secure" : ""),
        );

        await audit(client, "Owner workspace unlocked via credentials");
        return send(200, {
          ok: true,
          session: authData.session,
          pinConfigured: !!verifier,
        });
      }

      // Authenticated actions require either existing owner Supabase Auth JWT or unlock cookie
      const user = await owner(client, req);
      const config = await checked(
        client
          .from("studio_owner_config")
          .select("pin_verifier")
          .eq("owner_id", user.id)
          .maybeSingle(),
      );
      const verifier = env().ADMIN_PIN_VERIFIER || config?.pin_verifier;

      if (req.method === "POST" && body.action === "status")
        return send(200, { pinConfigured: !!verifier });

      // Setup secret code / PIN (requires authenticated owner)
      if (req.method === "POST" && (body.action === "setup-pin" || body.action === "setup-code")) {
        await rate(client, req, "pin:" + user.id, 5);
        if (verifier)
          throw fail(409, "A verification code is already configured.");

        const code = body.code || body.pin;
        const confirm = body.confirmCode || body.confirmPin;
        if (!code || code !== confirm)
          throw fail(400, "The secret codes do not match.");

        const pin_verifier = createPinVerifier(code);
        const result = await client
          .from("studio_owner_config")
          .insert({ owner_id: user.id, pin_verifier });

        if (result.error)
          throw fail(409, "Code setup was not accepted. Sign in again.");

        await clearLockout(client, "code:owner");
        await audit(client, "Owner secret code initialized");
        return send(200, { ok: true });
      }

      // Legacy PIN unlock (for backward compatibility)
      if (req.method === "POST" && body.action === "unlock") {
        await rate(client, req, "pin:" + user.id, 5);
        if (!verifyPin(body.pin, verifier))
          throw fail(403, "Verification code was not accepted.");

        const token = randomBytes(32).toString("hex");
        await checked(
          client.from("studio_sessions").insert({
            hash: digest(token),
            owner_id: user.id,
            auth_session: user.session,
            expires_at: new Date(Date.now() + 1800000).toISOString(),
          }),
        );
        res.setHeader(
          "Set-Cookie",
          "studio_unlock=" +
            token +
            "; HttpOnly; SameSite=Strict; Path=/; Max-Age=1800" +
            (env().VERCEL ? " ; Secure" : ""),
        );
        await audit(client, "Owner workspace unlocked");
        return send(200, { ok: true });
      }

      if (req.method === "POST" && body.action === "logout") {
        await checked(
          client.from("studio_sessions").delete().eq("owner_id", user.id),
        );
        res.setHeader(
          "Set-Cookie",
          "studio_unlock=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0",
        );
        return send(200, { ok: true });
      }

      const me = whoIs(await unlocked(client, req, user));
      const isSuper = me.access === "superadmin";
      if (req.method === "POST" && SUPER_ONLY.has(body.action) && !isSuper) {
        throw fail(403, "Only the Super Admin can do this.");
      }

      // Use the owner's JWT for private operations so database and Storage RLS
      // independently enforce the exact UID and unlocked-session requirement.
      const admin = createClient(
        env().SUPABASE_URL,
        env().SUPABASE_ANON_KEY || env().SUPABASE_SERVICE_ROLE_KEY,
        {
          global: { headers: { Authorization: "Bearer " + user.token } },
          auth: { persistSession: false, autoRefreshToken: false },
        },
      );

      if (req.method === "GET") {
        let projects = [];
        let emails = [];
        let supportTickets = [];
        let supportReady = false;
        let launchMailSchedule = null;
        if (isSuper) {
          try {
            const schedule = await client.rpc("studio_launch_mail_status");
            if (!schedule.error && Array.isArray(schedule.data)) launchMailSchedule = schedule.data;
          } catch { /* schedule may not be provisioned; no private details */ }
        }
        try {
          const sr = await admin.from("studio_support_tickets").select("*").order("created_at", { ascending: false }).limit(200);
          if (!sr.error && Array.isArray(sr.data)) { supportTickets = sr.data; supportReady = true; }
        } catch { /* migration may not yet be applied */ }
        try {
          const pr = await admin.from("studio_projects").select("*").order("created_at", { ascending: false });
          if (pr.data) projects = pr.data;
        } catch {
          projects = [];
        }
        try {
          const er = await admin.from("studio_emails").select("*").order("created_at", { ascending: false }).limit(200);
          if (er.data) emails = er.data;
        } catch {
          emails = [];
        }

        const [content, enquiries, activity, media] = await Promise.all([
          site(admin),
          checked(
            admin
              .from("studio_enquiries")
              .select("*")
              .order("created_at", { ascending: false })
              .limit(500),
          ),
          checked(
            admin
              .from("studio_audit")
              .select("*")
              .order("created_at", { ascending: false })
              .limit(50),
          ),
          admin.storage.from("studio-media").list("", { limit: 100 }),
        ]);

        return send(200, {
          me,
          site: content,
          enquiries,
          activity,
          media: media.data || [],
          mediaBase:
            env().SUPABASE_URL + "/storage/v1/object/public/studio-media/",
          projects,
          emails,
          supportTickets,
          supportReady,
          launchMailSchedule,
          aiConfig: {
            provider: "OpenAI",
            configured: Boolean(env().OPENAI_API_KEY && env().OPENAI_API_KEY.trim().length > 5),
            model: env().OPENAI_MODEL || "gpt-4o-mini",
            dailyLimit: Number(content?.aiDailyLimit || 100),
            maxTokens: Number(content?.aiMaxTokens || 450),
            stats: getAiStats(),
          },
          emailConfig: {
            provider: "Gmail SMTP",
            configured: Boolean(env().SMTP_USER && env().SMTP_PASS),
            host: env().SMTP_HOST || "smtp.gmail.com",
            port: Number(env().SMTP_PORT || 465),
            secure: env().SMTP_SECURE !== "false",
            user: env().SMTP_USER || "",
            fromEmail: env().SMTP_FROM_EMAIL || (env().SMTP_USER ? `"Trinity Tech" <${env().SMTP_USER}>` : '"Trinity Tech" <trinitytech27@gmail.com>'),
            ownerNotificationEmail: env().OWNER_NOTIFICATION_EMAIL || env().SMTP_USER || "trinitytech27@gmail.com",
          },
        });
      }

      if (req.method !== "POST") throw fail(405, "Method not allowed.");

      switch (body.action) {
        case "save": {
          const content = validateSite(body.site);
          await checked(
            admin.from("studio_content").upsert({
              id: "site",
              data: content,
              updated_at: new Date().toISOString(),
            }),
          );
          await audit(client, "Website content published");
          break;
        }

        case "support-ticket-status": {
          if (!["open", "reviewing", "resolved"].includes(body.status) || typeof body.reference !== "string" || !/^TS-[A-F0-9]{32}$/.test(body.reference)) throw fail(400, "Invalid ticket update.");
          const updated = await checked(admin.from("studio_support_tickets").update({ status: body.status, updated_at: new Date().toISOString() }).eq("reference", body.reference).select("reference").maybeSingle());
          if (!updated) throw fail(404, "Ticket not found.");
          await audit(client, "Support ticket " + body.reference + " set to " + body.status + " by " + me.name);
          break;
        }

        case "enquiry": {
          if (
            !["new", "in-progress", "closed"].includes(body.status) ||
            typeof body.notes !== "string" ||
            body.notes.length > 5000
          )
            throw fail(400, "Invalid enquiry update.");
          await checked(
            admin
              .from("studio_enquiries")
              .update({ status: body.status, notes: body.notes })
              .eq("id", body.id),
          );
          await audit(client, "Enquiry updated");
          break;
        }

        case "enquiry-read": {
          if (typeof body.id !== "string") throw fail(400, "Invalid enquiry id.");
          await checked(
            admin
              .from("studio_enquiries")
              .update({ read: !!body.read })
              .eq("id", body.id),
          );
          break;
        }

        case "mark-all-read": {
          await checked(
            admin
              .from("studio_enquiries")
              .update({ read: true })
              .eq("read", false),
          );
          await audit(client, "All enquiries marked as read");
          break;
        }

        case "delete-enquiry":
          await checked(
            admin.from("studio_enquiries").delete().eq("id", body.id),
          );
          await audit(client, "Enquiry deleted");
          break;

        case "create-project": {
          if (!body.project || typeof body.project !== "object") throw fail(400, "Invalid project data.");
          const p = body.project;
          const trackingCode = p.tracking_code || p.trackingCode;
          if (!trackingCode || !p.title || !p.client_email) throw fail(400, "Tracking ID, title, and client email are required.");

          const projectRecord = {
            tracking_code: trackingCode,
            title: String(p.title).trim(),
            client_name: String(p.client_name || p.clientName || "").trim(),
            client_email: String(p.client_email || p.clientEmail || "").trim(),
            client_phone: p.client_phone || p.clientPhone || null,
            company: p.company || null,
            service: String(p.service || "Digital Development").trim(),
            status: p.status || "scope_confirmed",
            agreed_scope: p.agreed_scope || p.agreedScope || null,
            estimated_price: p.estimated_price || p.estimatedPrice || null,
            agreed_price: p.agreed_price || p.agreedPrice || null,
            start_date: p.start_date || p.startDate || new Date().toISOString().slice(0, 10),
            target_date: p.target_date || p.targetDate || null,
            progress_pct: Number(p.progress_pct ?? p.progressPct ?? 0),
            milestones: Array.isArray(p.milestones) ? p.milestones : [],
            public_update: p.public_update || p.publicUpdate || "Project scope and milestones have been agreed. Commencing work.",
            public_update_time: new Date().toISOString(),
            internal_notes: p.internal_notes || p.internalNotes || null,
            live_url: p.live_url || p.liveUrl || null,
            delivery_notes: p.delivery_notes || p.deliveryNotes || null,
            enquiry_id: p.enquiry_id || p.enquiryId || null,
          };

          const insertRes = await admin.from("studio_projects").insert(projectRecord).select().single();
          if (insertRes.error) throw fail(400, "Unable to create project: " + insertRes.error.message);

          if (projectRecord.enquiry_id) {
            await admin.from("studio_enquiries").update({ status: "in-progress", project_id: insertRes.data.id }).eq("id", projectRecord.enquiry_id);
          }

          if (body.notifyClient) {
            try {
              const html = formatProjectAcceptedHtml(insertRes.data, env().SITE_URL);
              await sendEmail({
                to: insertRes.data.client_email,
                subject: `Project Accepted: ${insertRes.data.title} — ${insertRes.data.tracking_code} | Trinity Tech`,
                html,
                trackingCode: insertRes.data.tracking_code,
                template: "project_accepted",
                options: getSmtpConfig(env()),
                client: admin,
              });
            } catch {
              /* non-blocking notification failure */
            }
          }

          await audit(client, "Project created: " + projectRecord.title + " (" + trackingCode + ")");
          return send(200, { ok: true, project: insertRes.data });
        }

        case "update-project": {
          if (!body.project || !body.project.id) throw fail(400, "Project ID is required.");
          const p = body.project;
          const updateRecord = {
            title: p.title,
            client_name: p.client_name ?? p.clientName,
            client_email: p.client_email ?? p.clientEmail,
            client_phone: p.client_phone ?? p.clientPhone,
            company: p.company,
            service: p.service,
            status: p.status,
            agreed_scope: p.agreed_scope ?? p.agreedScope,
            estimated_price: p.estimated_price ?? p.estimatedPrice,
            agreed_price: p.agreed_price ?? p.agreedPrice,
            start_date: p.start_date ?? p.startDate,
            target_date: p.target_date ?? p.targetDate,
            completed_date: p.status === "completed" ? (p.completed_date ?? p.completedDate ?? new Date().toISOString().slice(0, 10)) : null,
            progress_pct: Number(p.progress_pct ?? p.progressPct ?? 0),
            milestones: Array.isArray(p.milestones) ? p.milestones : [],
            public_update: p.public_update ?? p.publicUpdate,
            public_update_time: p.public_update ? new Date().toISOString() : undefined,
            internal_notes: p.internal_notes ?? p.internalNotes,
            live_url: p.live_url ?? p.liveUrl,
            delivery_notes: p.delivery_notes ?? p.deliveryNotes,
            updated_at: new Date().toISOString(),
          };

          Object.keys(updateRecord).forEach((k) => updateRecord[k] === undefined && delete updateRecord[k]);

          const updateRes = await admin.from("studio_projects").update(updateRecord).eq("id", p.id).select().single();
          if (updateRes.error) throw fail(400, "Unable to update project: " + updateRes.error.message);

          if (body.notifyClient) {
            try {
              const updated = updateRes.data;
              let html = "";
              let subject = "";
              let template = "";

              if (updated.status === "completed") {
                html = formatProjectCompletedHtml(updated, env().SITE_URL);
                subject = `Project Completed: ${updated.title} — ${updated.tracking_code} | Trinity Tech 🎉`;
                template = "project_completed";
              } else if (["on_hold", "declined"].includes(updated.status)) {
                html = formatProjectStatusChangeHtml(updated, body.statusReason || "", env().SITE_URL);
                subject = `Project Status Update: ${updated.title} — ${updated.tracking_code} | Trinity Tech`;
                template = "status_change";
              } else {
                html = formatProgressUpdatedHtml(updated, body.updateMessage || updated.public_update, env().SITE_URL);
                subject = `Project Progress Update: ${updated.title} — ${updated.tracking_code} (${updated.progress_pct}%)`;
                template = "progress_updated";
              }

              await sendEmail({
                to: updated.client_email,
                subject,
                html,
                trackingCode: updated.tracking_code,
                template,
                options: getSmtpConfig(env()),
                client: admin,
              });
            } catch {
              /* non-blocking notification failure */
            }
          }

          await audit(client, "Project updated: " + (updateRes.data.title || p.id));
          return send(200, { ok: true, project: updateRes.data });
        }

        // editable / removable history of client-visible updates
        case "project-updates": {
          if (!body.id || !Array.isArray(body.updates)) throw fail(400, "Project and updates are required.");
          const updates = body.updates
            .slice(0, 100)
            .map((u) => ({
              id: String(u?.id || randomBytes(6).toString("hex")).slice(0, 24),
              text: String(u?.text || "").trim().slice(0, 1200),
              at: u?.at && !Number.isNaN(Date.parse(u.at)) ? new Date(u.at).toISOString() : new Date().toISOString(),
              by: String(u?.by || me.name).slice(0, 40),
            }))
            .filter((u) => u.text);
          const latest = updates[0];
          const upd = await admin
            .from("studio_projects")
            .update({
              updates,
              public_update: latest ? latest.text : null,
              public_update_time: latest ? latest.at : null,
              updated_at: new Date().toISOString(),
            })
            .eq("id", body.id)
            .select()
            .single();
          if (upd.error) throw fail(400, "Unable to save updates: " + upd.error.message);
          await audit(client, `Project updates edited by ${me.name}`);
          return send(200, { ok: true, project: upd.data });
        }

        // Super Admin: send a branded email from Trinity Tech to a client
        case "send-mail": {
          const to = String(body.to || "").trim();
          const subject = String(body.subject || "").trim().slice(0, 160);
          const message = String(body.message || "").trim().slice(0, 6000);
          if (!/^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(to)) throw fail(400, "Enter one valid recipient email.");
          if (!subject || !message) throw fail(400, "Subject and message are required.");
          const linkUrl = String(body.linkUrl || "").trim();
          if (linkUrl && !/^https:\/\/[^\s"'<>]+$/.test(linkUrl)) throw fail(400, "The button link must start with https://");
          const html = formatCustomMessageHtml(
            {
              name: String(body.name || "").slice(0, 80),
              heading: subject,
              message,
              trackingCode: body.trackingCode ? String(body.trackingCode).slice(0, 20) : "",
              linkUrl: linkUrl.slice(0, 300),
              linkLabel: String(body.linkLabel || "").trim().slice(0, 60),
            },
            env().SITE_URL,
          );
          const result = await sendEmail({
            to,
            subject: subject + " | Trinity Tech",
            html,
            trackingCode: body.trackingCode || null,
            template: "custom_message",
            options: getSmtpConfig(env()),
            client: admin,
          });
          await audit(client, `Email sent to ${to} by ${me.name}`);
          return send(200, { ok: true, result });
        }

        case "delete-project": {
          if (!body.id) throw fail(400, "Project ID is required.");
          await admin.from("studio_projects").delete().eq("id", body.id);
          await audit(client, "Project deleted: " + body.id);
          return send(200, { ok: true });
        }

        case "retry-email": {
          if (!body.id) throw fail(400, "Email record ID is required.");
          const { data: emailRecord } = await admin.from("studio_emails").select("*").eq("id", body.id).single();
          if (!emailRecord) throw fail(404, "Email record not found.");

          const result = await sendEmail({
            to: emailRecord.recipient,
            subject: emailRecord.subject,
            html: emailRecord.html || `<p>${emailRecord.subject}</p>`,
            trackingCode: emailRecord.tracking_code,
            template: emailRecord.template,
            options: getSmtpConfig(env()),
            client: admin,
          });

          if (!result.success) {
            throw fail(502, result.error || "Retry failed to send email via Gmail SMTP.");
          }

          await audit(client, "Email retried successfully via Gmail SMTP: " + emailRecord.recipient);
          return send(200, { ok: true, id: result.id });
        }

        case "test-email": {
          const e = env();
          const testRecipient = body.recipient || e.OWNER_NOTIFICATION_EMAIL || e.SMTP_USER || "trinitytech27@gmail.com";
          const timeIST = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "full", timeStyle: "medium" }) + " IST";
          const host = e.SMTP_HOST || "smtp.gmail.com";
          const port = e.SMTP_PORT || "465";
          const user = e.SMTP_USER || "trinitytech27@gmail.com";
          const fromDisplay = e.SMTP_FROM_EMAIL || (e.SMTP_USER ? `"Trinity Tech" <${e.SMTP_USER}>` : '"Trinity Tech" <trinitytech27@gmail.com>');

          const testHtml = `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 24px; color: #222; background: #eee5d5;">
              <div style="max-width: 560px; margin: 0 auto; background: #fff; border: 1px solid #dcd3c4; border-radius: 8px; padding: 28px; box-shadow: 0 4px 16px rgba(0,0,0,0.06);">
                <div style="font-size: 13px; font-weight: 700; color: #852c32; letter-spacing: 0.15em; text-transform: uppercase; margin-bottom: 8px;">Trinity Tech · System Test</div>
                <h2 style="color: #201c1b; margin: 0 0 14px 0; font-size: 20px;">Gmail SMTP Test Verification</h2>
                <p style="margin: 0 0 16px 0; font-size: 14px; color: #444;">This message verifies that server-side email dispatch via Gmail SMTP is operating properly with SSL/TLS encryption.</p>
                <div style="background: #fdfbf7; border: 1px solid #dcd3c4; border-left: 4px solid #852c32; padding: 14px 16px; border-radius: 0 6px 6px 0; margin: 16px 0; font-size: 13px; line-height: 1.8;">
                  <div><strong>Delivery Provider:</strong> Gmail SMTP</div>
                  <div><strong>Server & Port:</strong> ${host}:${port} (SSL/TLS)</div>
                  <div><strong>Authenticated Account:</strong> ${user}</div>
                  <div><strong>Sender Address:</strong> ${fromDisplay}</div>
                  <div><strong>Recipient:</strong> ${testRecipient}</div>
                  <div><strong>Dispatched At:</strong> ${timeIST}</div>
                  <div><strong>Status:</strong> Connection Established & Verified</div>
                </div>
                <p style="font-size: 13px; color: #666; margin: 16px 0 0 0;">Customer enquiries, tracking notifications, and project updates will be dispatched through this channel.</p>
              </div>
            </div>
          `;

          const result = await sendEmail({
            to: testRecipient,
            subject: "Trinity Tech — Gmail SMTP Delivery Verification",
            html: testHtml,
            template: "test_verification",
            options: getSmtpConfig(e),
            client: admin,
          });

          if (!result.success) {
            throw fail(502, result.error || "Gmail SMTP delivery test failed. Verify SMTP_USER and SMTP_PASS.");
          }

          await audit(client, "Gmail SMTP test email dispatched to " + testRecipient);
          return send(200, { ok: true, id: result.id, recipient: testRecipient, provider: "Gmail SMTP" });
        }

        case "test-ai": {
          const openAiKey = (env().OPENAI_API_KEY || "").trim();
          const openAiModel = env().OPENAI_MODEL || "gpt-4o-mini";
          if (!openAiKey || openAiKey.length <= 5) {
            throw fail(400, "OPENAI_API_KEY is not configured in environment variables (.env.local).");
          }

          try {
            const fetchImpl = env().OPENAI_FETCH || globalThis.fetch;
            const r = await fetchImpl("https://api.openai.com/v1/chat/completions", {
              method: "POST",
              headers: {
                Authorization: "Bearer " + openAiKey,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                model: openAiModel,
                messages: [
                  { role: "system", content: "You are spideyy AI for Trinity Tech. Respond in one short, energetic sentence confirming that the AI connection is verified and operational." },
                  { role: "user", content: "Test connection." },
                ],
                max_tokens: 100,
                temperature: 0.5,
              }),
              signal: AbortSignal.timeout(15000),
            });

            if (!r.ok) {
              const errData = await r.json().catch(() => ({}));
              const cleanMsg = sanitizeAiError(errData.error?.message || ("OpenAI status " + r.status), openAiKey);
              throw fail(502, cleanMsg);
            }

            const d = await r.json();
            const reply = d.choices?.[0]?.message?.content?.trim() || "AI responded successfully.";
            const stats = getAiStats();
            stats.requestsToday++;
            stats.lastUsed = new Date().toISOString();
            stats.lastModel = openAiModel;
            await audit(client, "OpenAI connection tested successfully (" + openAiModel + ")");
            return send(200, { ok: true, answer: reply, model: openAiModel, provider: "OpenAI" });
          } catch (err) {
            const clean = sanitizeAiError(err.message, openAiKey);
            throw fail(502, clean);
          }
        }

        case "verify-smtp": {
          const status = await verifySmtpConnection(getSmtpConfig(env()));
          return send(200, status);
        }

        case "save-form-options": {
          if (!body.formOptions || typeof body.formOptions !== "object") throw fail(400, "Invalid form options.");
          const currentSite = await site(admin);
          const updatedSite = {
            ...currentSite,
            formOptions: body.formOptions,
          };
          await admin.from("studio_content").upsert({
            id: "site",
            data: updatedSite,
            updated_at: new Date().toISOString(),
          });
          await audit(client, "Form options and services updated");
          return send(200, { ok: true });
        }

        case "upload": {
          if (typeof body.data !== "string" || body.data.length > 4200000)
            throw fail(400, "Image must be smaller than 3 MB.");
          const buffer = Buffer.from(body.data, "base64");
          const png = buffer
            .subarray(0, 8)
            .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
          const jpg =
            buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255;
          const webp =
            buffer.toString("ascii", 0, 4) === "RIFF" &&
            buffer.toString("ascii", 8, 12) === "WEBP";
          if (!png && !jpg && !webp)
            throw fail(400, "Use a PNG, JPEG or WebP image.");
          const name =
            randomBytes(12).toString("hex") +
            "." +
            (png ? "png" : jpg ? "jpg" : "webp");
          const r = await admin.storage
            .from("studio-media")
            .upload(name, buffer, {
              contentType: png
                ? "image/png"
                : jpg
                  ? "image/jpeg"
                  : "image/webp",
            });
          if (r.error)
            throw fail(503, "Upload failed. Check Storage configuration.");
          await audit(client, "Media uploaded");
          return send(200, {
            url:
              env().SUPABASE_URL +
              "/storage/v1/object/public/studio-media/" +
              name,
          });
        }

        case "delete-media": {
          if (!/^[a-f0-9]{24}\.(png|jpg|webp)$/.test(body.name))
            throw fail(400, "Invalid media name.");
          const r = await admin.storage
            .from("studio-media")
            .remove([body.name]);
          if (r.error) throw fail(503, "Unable to delete media.");
          await audit(client, "Media deleted");
          break;
        }

        default:
          throw fail(400, "Unknown action.");
      }

      return send(200, { ok: true });
    }

    throw fail(404, "Not found.");
  } catch (e) {
    send(e.status || 400, {
      error:
        e.message ||
        "Invalid request. Please check the supplied information.",
    });
  }
}
