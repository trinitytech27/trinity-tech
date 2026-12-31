import { useEffect, useRef, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { X, ArrowUp, RotateCcw, ArrowRight, ExternalLink, Rocket, MessageCircle, Radar } from "lucide-react";
import { mainContact } from "./content";
import { useChat, STARTER_QUESTIONS } from "./chat-context";
import { getChatProjectStatus, isTrackingRequest, createSupportTicket } from "./chatTracking.mjs";

export default function Assistant() {
  const { messages, busy, status, floatingOpen, setFloatingOpen, ask, clearMessages } = useChat();
  const [input, setInput] = useState("");
  const [trackingOpen, setTrackingOpen] = useState(false);
  useEffect(() => { if (!floatingOpen) setTrackingOpen(false); }, [floatingOpen]);
  const panel = useRef<HTMLDivElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Determine if this is a fresh conversation (only the initial greeting)
  const isFreshConversation = useMemo(() => {
    return messages.length <= 1;
  }, [messages.length]);

  // Focus input when chat opens & handle Escape key
  useEffect(() => {
    if (!floatingOpen) return;
    if (window.matchMedia("(max-width: 768px)").matches) panel.current?.focus(); else field.current?.focus();
    const viewport = window.visualViewport;
    const updateViewport = () => {
      panel.current?.style.setProperty("--chat-view-height", (viewport?.height ?? window.innerHeight) + "px");
      panel.current?.style.setProperty("--chat-keyboard-inset", Math.max(0, window.innerHeight - (viewport?.height ?? window.innerHeight) - (viewport?.offsetTop ?? 0)) + "px");
    };
    updateViewport(); viewport?.addEventListener("resize", updateViewport); viewport?.addEventListener("scroll", updateViewport);
    const handleKeydown = (e: KeyboardEvent) => {
      if (e.key === "Tab") {
        const focusable = [...(panel.current?.querySelectorAll<HTMLElement>("button:not(:disabled), a[href], input:not(:disabled), textarea:not(:disabled)") ?? [])];
        const first = focusable[0], last = focusable.at(-1);
        if (e.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) { e.preventDefault(); last?.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
      }
      if (e.key === "Escape") {
        setFloatingOpen(false);
        (window.matchMedia("(max-width: 768px)").matches ? document.querySelector<HTMLElement>(".tt-mobile-top-ai") : launcher.current)?.focus();
      }
    };
    document.addEventListener("keydown", handleKeydown);
    return () => { document.removeEventListener("keydown", handleKeydown); viewport?.removeEventListener("resize", updateViewport); viewport?.removeEventListener("scroll", updateViewport); };
  }, [floatingOpen, setFloatingOpen]);

  // Auto-scroll to latest message smoothly
  useEffect(() => {
    if (floatingOpen && (!isFreshConversation || trackingOpen)) {
      messagesEndRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
  }, [messages, busy, floatingOpen, trackingOpen, isFreshConversation]);

  const handleAsk = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed || busy) return;
    setInput("");
    setFloatingOpen(true);
    if (isTrackingRequest(trimmed)) { setTrackingOpen(true); return; }
    setTrackingOpen(false); void ask(trimmed);
  };

  const getStatusBadge = () => {
    switch (status) {
      case "Available":
        return { label: "Available", className: "status-available" };
      case "Connecting":
        return { label: "Connecting", className: "status-connecting" };
      case "Limited Assistance":
        return { label: "Quick answers", className: "status-limited" };
      default:
        return { label: "Quick answers", className: "status-limited" };
    }
  };

  const badge = getStatusBadge();

  return (
    <>
      {/* FLOATING LAUNCHER */}
      <button
        ref={launcher}
        type="button"
        className="chat-launch"
        aria-expanded={floatingOpen}
        aria-label="Ask Spideyy, our website consultant"
        title="Ask Spideyy"
        onClick={() => setFloatingOpen(!floatingOpen)}
      >
        <img className="spider-official" src="/brand/spideyy.svg" alt="" />
        <span className="chat-launch-ring" aria-hidden="true" />
      </button>

      {/* CHAT WINDOW */}
      {floatingOpen && (
        <div
          ref={panel}
          className="chat"
          id="tt-spideyy-chat"
          role="dialog"
          tabIndex={-1}
          aria-modal="true"
          aria-label="Spideyy website consultant"
        >
          {/* 1. HEADER */}
          <div className="chat-head">
            <div className="chat-head-identity">
              <img className="spider-official" src="/brand/spideyy.svg" alt="Spideyy" />
              <div className="chat-head-titles">
                <span className="chat-head-title">Spideyy</span>
                <span className={`chat-head-status ${badge.className}`}>
                  <span className="live-dot" /> {badge.label}
                </span>
              </div>
            </div>

            <div className="chat-head-actions">
              <button
                type="button"
                className="chat-head-action-btn"
                title="Start a new conversation"
                aria-label="Start a new conversation"
                onClick={() => { setTrackingOpen(false); clearMessages(); }}
                disabled={busy}
              >
                <RotateCcw size={14} />
                <span className="chat-action-label">New Chat</span>
              </button>
              <button
                type="button"
                className="chat-head-action-btn close"
                aria-label="Close Spideyy"
                onClick={() => {
                  setFloatingOpen(false);
                  (window.matchMedia("(max-width: 768px)").matches ? document.querySelector<HTMLElement>(".tt-mobile-top-ai") : launcher.current)?.focus();
                }}
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* quick actions, always one tap away */}
          <div className="chat-quick">
            <Link to="/project" className="chat-quick-btn primary" onClick={() => setFloatingOpen(false)}>
              <Rocket size={14} /> Start a Project
            </Link>
            <a href={mainContact.whatsappHref} target="_blank" rel="noreferrer" className="chat-quick-btn">
              <MessageCircle size={14} /> WhatsApp
            </a>
            <button type="button" className="chat-quick-btn" onClick={() => setTrackingOpen(v => !v)} aria-expanded={trackingOpen}>
              <Radar size={14} /> Track
            </button>
          </div>

          {/* 2. CONVERSATION AREA */}
          <div className="chat-body" aria-live="polite">
            <div className="chat-messages-scroll">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`chat-msg-row ${m.role === "user" ? "user-row" : "assistant-row"}`}
                >
                  {m.role === "assistant" && (
                    <img className="spider-official chat-msg-avatar" src="/brand/spideyy.svg" alt="Spideyy" />
                  )}
                  <div className="chat-bubble-wrap">
                    <div className={m.role === "user" ? "user-bubble" : "assistant-bubble"}>
                      {m.text.split("\n").map((line, lineIdx) => (
                        <p key={lineIdx} className="chat-bubble-p">
                          {line}
                        </p>
                      ))}
                    </div>

                    {/* Contextual Action Buttons (At most 1-2, cleanly spaced) */}
                    {m.links && m.links.length > 0 && (
                      <div className="chat-contextual-actions">
                        {m.links.slice(0, 2).map((lnk, linkIdx) => {
                          // internal links close the chat so the page is visible
                          const isPrimary = lnk.label.includes("Start");
                          const isExternal = lnk.url.startsWith("http");

                          if (isExternal) {
                            return (
                              <a
                                key={linkIdx}
                                href={lnk.url}
                                target="_blank"
                                rel="noreferrer"
                                className="chat-action-pill secondary"
                              >
                                {lnk.label} <ExternalLink size={13} />
                              </a>
                            );
                          }

                          return (
                            <Link
                              key={linkIdx}
                              to={lnk.url}
                              className={`chat-action-pill ${isPrimary ? "primary" : "secondary"}`}
                              onClick={() => setFloatingOpen(false)}
                            >
                              {lnk.label} <ArrowRight size={14} />
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {/* Thinking Indicator */}
              {busy && (
                <div className="chat-msg-row assistant-row">
                  <img className="spider-official chat-msg-avatar" src="/brand/spideyy.svg" alt="Spideyy" />
                  <div className="assistant-bubble thinking">
                    <span className="typing-dots">
                      <span className="dot" />
                      <span className="dot" />
                      <span className="dot" />
                    </span>
                    <span className="thinking-text">Spideyy is thinking…</span>
                  </div>
                </div>
              )}
              {trackingOpen && <ChatTracking onClose={() => setTrackingOpen(false)} />}
            {/* Direct question suggestions, within the scrollable conversation. */}
            {isFreshConversation && !trackingOpen && (
              <div className="chat-starter-section">
                <div className="chat-starter-grid">
                  {STARTER_QUESTIONS.map((sq, sqIdx) => (
                    <button
                      key={sqIdx}
                      type="button"
                      className="chat-starter-btn"
                      disabled={busy}
                      onClick={() => handleAsk(sq)}
                    >
                      {sq}
                    </button>
                  ))}
                </div>
              </div>
            )}
              <div ref={messagesEndRef} />
            </div>

          </div>

          {/* 4. INPUT AREA */}
          <form
            className="chat-input-form"
            onSubmit={(e) => {
              e.preventDefault();
              handleAsk(input);
            }}
          >
            <input
              ref={field}
              type="text"
              className="chat-input-field"
              aria-label="Ask Spideyy anything"
              maxLength={1000}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={trackingOpen ? "Use the private form above" : "Ask Spideyy anything..."}
              disabled={busy || trackingOpen}
            />
            <button
              type="submit"
              className="chat-input-send-btn"
              aria-label="Send message to Spideyy"
              disabled={busy || trackingOpen || !input.trim()}
            >
              <ArrowUp size={18} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}

function ChatTracking({ onClose }: { onClose: () => void }) {
  type Stage = "code" | "email" | "recovery" | "review" | "result" | "ticket";
  const [stage,setStage]=useState<Stage>("code");
  const [code,setCode]=useState("");
  const [email,setEmail]=useState("");
  const [contactEmail,setContactEmail]=useState("");
  const [context,setContext]=useState("");
  const [reference,setReference]=useState("");
  const [result,setResult]=useState<Awaited<ReturnType<typeof getChatProjectStatus>> | null>(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const controller=useRef<AbortController | null>(null);
  const step=useRef<HTMLDivElement>(null);
  useEffect(()=>()=>controller.current?.abort(),[]);
  useEffect(()=>{step.current?.scrollIntoView({block:"nearest",behavior:"auto"});},[stage,error]);
  const go=(s:Stage)=>{setError("");setStage(s)};
  function reset(){setCode("");setEmail("");setContactEmail("");setContext("");setResult(null);setReference("");go("code")}
  function recovery(){setContactEmail("");setContext("");go("recovery")}
  async function lookup(e:React.FormEvent){
    e.preventDefault();if(busy)return;
    setError("");setResult(null);setBusy(true);
    const ac=new AbortController();controller.current=ac;
    try{const project=await getChatProjectStatus(code,email,fetch,ac.signal);if(!ac.signal.aborted){setResult(project);setCode("");setEmail("");go("result")}}
    catch(err){if(!ac.signal.aborted)setError(err instanceof Error?err.message:"Unable to check your project.")}
    finally{if(!ac.signal.aborted)setBusy(false)}
  }
  async function submitTicket(e:React.FormEvent){
    e.preventDefault();if(busy)return;setError("");setBusy(true);
    const ac=new AbortController();controller.current=ac;
    try{const ref=await createSupportTicket({contactEmail,rememberedTrackingId:code,rememberedEmail:email,context},fetch,ac.signal);
      if(!ac.signal.aborted){setReference(ref);setCode("");setEmail("");setContactEmail("");setContext("");go("ticket")}}
    catch(err){if(!ac.signal.aborted)setError(err instanceof Error?err.message:"Could not submit the ticket.")}
    finally{if(!ac.signal.aborted)setBusy(false)}
  }
  return <section className="chat-track-panel" aria-label="Private project tracking">
    <div className="chat-track-head"><strong>Project tracking</strong><button type="button" onClick={onClose} aria-label="Close tracking"><X size={18}/></button></div>
    <div ref={step} className="chat-track-step">
    {stage==="code"&&<form onSubmit={e=>{e.preventDefault();if(code.trim())go("email")}}>
      <p>Sure! What's your project tracking ID?</p>
      <label>Tracking ID<input value={code} onChange={e=>setCode(e.target.value)} autoComplete="off" maxLength={80} required /></label>
      <div className="chat-track-actions"><button type="submit" disabled={!code.trim()}>Next</button><button type="button" onClick={recovery}>I forgot my ID</button></div>
    </form>}
    {stage==="email"&&<form onSubmit={lookup}>
      <p>Thanks. What's the registered email for this project?</p>
      <p className="chat-track-private">Your verification details stay outside the AI conversation.</p>
      <label>Registered email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" maxLength={254} required /></label>
      {error&&<p role="alert">{error}</p>}
      <div className="chat-track-actions"><button type="submit" disabled={busy||!email.trim()}>{busy?"Checking…":"Check status"}</button><button type="button" disabled={busy} onClick={()=>go("code")}>Back</button><button type="button" disabled={busy} onClick={recovery}>I forgot my email</button></div>
      {error&&<button type="button" onClick={recovery}>Get help from support</button>}
    </form>}
    {stage==="result"&&result&&<div role="status" className="chat-track-result">
      <strong>{result.title}</strong><p>{result.statusLabel}{result.progressPct!==null?" · "+result.progressPct+"%":""}</p>
      {result.progressPct!==null&&<progress max={100} value={result.progressPct}/>}
      {result.publicUpdate&&<p>{result.publicUpdate}</p>}
      {result.milestones.length>0&&<ul>{result.milestones.map((m:{name:string;completed:boolean},i:number)=><li key={i}>{m.completed?"✓ ":"○ "}{m.name}</li>)}</ul>}
      <button type="button" onClick={reset}>Check another project</button>
    </div>}
    {stage==="recovery"&&<form onSubmit={e=>{e.preventDefault();go("review")}}>
      <p>No problem. I can request help from our support team. Tell us how to reach you and share whatever you remember.</p>
      <label>Contact email<input type="email" value={contactEmail} onChange={e=>setContactEmail(e.target.value)} autoComplete="email" maxLength={254} required /></label>
      <label>Tracking ID (optional)<input value={code} onChange={e=>setCode(e.target.value)} maxLength={80} /></label>
      <label>Registered email (optional)<input type="email" value={email} onChange={e=>setEmail(e.target.value)} maxLength={254} /></label>
      <label>Anything else? (optional)<textarea value={context} onChange={e=>setContext(e.target.value)} maxLength={500} rows={3}/></label>
      <div className="chat-track-actions"><button type="submit">Review request</button><button type="button" onClick={()=>go(code.trim()?"email":"code")}>Back</button></div>
    </form>}
    {stage==="review"&&<form onSubmit={submitTicket}>
      <p>Review your details before sending this private request to the Trinity Tech support team.</p>
      <dl className="chat-ticket-review"><dt>Contact email</dt><dd>{contactEmail}</dd><dt>Tracking ID</dt><dd>{code.trim()||"Not provided"}</dd><dt>Registered email</dt><dd>{email.trim()||"Not provided"}</dd><dt>Context</dt><dd>{context.trim()||"Not provided"}</dd></dl>
      <p className="chat-track-private">Support will review the request. This does not verify project ownership or disclose project details.</p>
      {error&&<p role="alert">{error}</p>}
      <div className="chat-track-actions"><button type="submit" disabled={busy}>{busy?"Submitting…":"Submit support ticket"}</button><button type="button" disabled={busy} onClick={()=>go("recovery")}>Edit details</button></div>
    </form>}
    {stage==="ticket"&&<div role="status"><strong>Support request received</strong><p>Your reference: <b>{reference}</b></p><p>The support team will review your request. No project information has been disclosed.</p><button type="button" onClick={reset}>Track another project</button></div>}
    </div>
    <Link to="/track" onClick={onClose}>Open full Track page</Link>
  </section>
}