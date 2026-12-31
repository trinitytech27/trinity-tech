import { T } from "./locale";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  lazy,
  Suspense,
} from "react";
import {
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigationType,
  useParams,
} from "react-router-dom";
import {
  ArrowUpRight,
  ArrowRight,

  X,
  Monitor,
  Smartphone,
  Expand,
} from "lucide-react";
import { defaults, projects as seed, mainContact, team } from "./content";

import { getDomainPosition, restoreDomainPosition } from "./domainNavigation";
const HOME_TITLE = "Trinity Tech | Web & App Development in Narasaraopet";
import { ContactStrip } from "./pages/Shared";
import Contact from "./Contact";
import Assistant from "./Assistant";
import HomePage from "./Home";
import WorkPage from "./pages/WorkPage";
import ServicesPage from "./pages/ServicesPage";
import AboutPage from "./pages/AboutPage";
import ProfilePage from "./pages/ProfilePage";
import ContactPage from "./pages/ContactPage";
import PageTransition from "./PageTransition";
import { SectionLabel } from "./FX3D";
import { ScrollProgress, useScrollReveal, useScrollState } from "./Motion";
import { destroySmoothScroll, initSmoothScroll, resetScroll, scrollToElement, ScrollTrigger } from "./scroll";
import IntroV9 from "./IntroV9";
import NewYearCelebration from "./NewYearCelebration";
import SiteNav from "./components/SiteNav";
import ThemeControl, { LanguageMenu, PrivacyPreferencesLink } from "./ThemeControl";
import { ChatProvider } from "./chat-context";

const Admin = lazy(() => import("./Admin"));
// three.js loads in its own chunk after the page is interactive
const Track = lazy(() => import("./Track"));

export type Site = typeof defaults;
export const Context = createContext(defaults);
export const useSite = () => useContext(Context);

export const Arrow = () => <ArrowUpRight size={18} aria-hidden="true" />;

export function CTA({
  text = "Start a conversation",
  to = "/project",
  light = false,
}: {
  text?: string;
  to?: string;
  light?: boolean;
}) {
  return (
    <Link className={"button " + (light ? "secondary" : "")} to={to}>
      {text}
      <Arrow />
    </Link>
  );
}

function Brand() {
  return (
    <Link to="/" className="brand" aria-label="Trinity Tech home">
      <img
        src="/brand/trinity-emblem.svg"
        alt=""
        className="brand-logo-img"
        width={58}
        height={40}
      />
      <span className="brand-copy">
        <span className="brand-title">
          <span className="bt-a">Trinity</span> <span className="bt-b">Tech</span>
        </span>
        <span className="brand-sub">Design · Build · Grow</span>
      </span>
    </Link>
  );
}

function Footer() {
  return (
    <footer className="tt-footer">
      <div className="wrap tt-footer-grid">
        <div className="tt-footer-brand">
          <Brand />
          <p><T>{"Your Vision. Our Technology. Infinite Possibilities."}</T></p>
          <p><T>{"Based in Narasaraopet, Andhra Pradesh."}</T></p>
          <Link to="/project" className="tt-btn tt-btn-primary sm">
            <T>{"Start Your Project"}</T> <ArrowRight size={16} />
          </Link>
        </div>
        <nav className="tt-footer-col" aria-label="Footer">
          <b><T>{"Explore"}</T></b>
          <Link to="/"><T>{"Home"}</T></Link>
          <Link to="/work"><T>{"Work"}</T></Link>
          <Link to="/services"><T>{"Services"}</T></Link>
          <Link to="/track"><T>{"Track"}</T></Link>
          <Link to="/contact"><T>{"Contact"}</T></Link>
          <Link to="/about"><T>{"About"}</T></Link>
        </nav>
        <nav className="tt-footer-col tt-footer-projects" aria-label="Projects">
          <b><T>{"Projects"}</T></b>
          <Link to="/project"><T>{"Start a Project"}</T></Link>

          <Link to="/privacy"><T>{"Privacy"}</T></Link>
          <PrivacyPreferencesLink /><LanguageMenu />
        </nav>
        <div className="tt-footer-col">
          <b><T>{"Contact"}</T></b>
          <a href={"mailto:" + mainContact.email}>
            <span><T>{"Email"}</T></span>
            {mainContact.email}
          </a>
          <a href={mainContact.phoneHref}>
            <span><T>{"Call"}</T></span>
            {mainContact.phone}
          </a>
          <a href={mainContact.whatsappHref} target="_blank" rel="noreferrer">
            <span><T>{"WhatsApp"}</T></span>
            {mainContact.whatsapp}
          </a>
        </div>
      </div>
      <div className="wrap tt-footer-base">
        <nav className="tt-footer-mobile-legal" aria-label="Privacy and language"><Link to="/privacy"><T>{"Privacy"}</T></Link><PrivacyPreferencesLink /><LanguageMenu /></nav>
        <small>© {new Date().getFullYear()} Trinity Tech. All rights reserved.</small>
        <small><T>{"Design. Build. Grow."}</T></small>
      </div>
    </footer>
  );
}

export function Device({
  p,
  hero = false,
}: {
  p: (typeof seed)[number];
  hero?: boolean;
}) {
  const [mobile, setMobile] = useState(() => p.slug === "starx-connect" || window.matchMedia("(max-width: 720px)").matches);
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <div
      className={"device-stage " + (hero ? "hero-device" : "")}
      style={{ "--project": p.color } as React.CSSProperties}
    >
      <div className="device-controls">
        <span className="device-hostname">{new URL(p.url).hostname}</span>
        <div className="device-view-tabs">
          <button
            type="button"
            className={"device-tab-btn " + (!mobile ? "active" : "")}
            aria-label="Desktop preview"
            aria-pressed={!mobile}
            onClick={() => setMobile(false)}
          >
            <Monitor size={14} />
            <span>Desktop</span>
          </button>
          <button
            type="button"
            className={"device-tab-btn " + (mobile ? "active" : "")}
            aria-label="Mobile preview"
            aria-pressed={mobile}
            onClick={() => setMobile(true)}
          >
            <Smartphone size={14} />
            <span>Mobile</span>
          </button>
          <button
            type="button"
            className="device-tab-btn"
            aria-label="Expand screenshot"
            onClick={() => dialog.current?.showModal()}
          >
            <Expand size={14} />
            <span>Fullscreen</span>
          </button>
        </div>
      </div>
      <div className={"device " + (mobile ? "phone" : "desktop")}>
        <div className="device-bar">
          <i />
          <i />
          <i />
          <span>{p.short}</span>
        </div>
        <img
          src={mobile ? p.mobile : p.image}
          alt={
            p.short +
            " actual " +
            (mobile ? "mobile" : "desktop") +
            " website screenshot"
          }
          loading={hero ? "eager" : "lazy"}
          decoding="async"
        />
      </div>
      <span className="image-caption">
        ACTUAL INTERFACE / {mobile ? "MOBILE" : "DESKTOP"} VIEW
      </span>
      <dialog ref={dialog} className="lightbox">
        <button
          onClick={() => dialog.current?.close()}
          autoFocus
          aria-label="Close screenshot"
        >
          <X />
        </button>
        <img
          src={mobile ? p.mobile : p.image}
          alt={p.short + " expanded screenshot"}
        />
      </dialog>
    </div>
  );
}

function Home() {
  const s = useSite();
  return (
    <HomePage site={s} />
  );
}

function CaseStudy() {
  const { slug } = useParams();
  const s = useSite();
  const p = s.projects.find((p) => p.slug === slug && p.published);
  if (!p) return <NotFound />;

  return (
    <article className="page wrap case">
      <Link className="text-link" to="/work">
        ← All work
      </Link>
      <div className="case-heading">
        <span className="eyebrow">{p.category}</span>
        <h1>{p.name}</h1>
        <p className="lede">{p.headline}</p>
        <a className="button" href={p.url} target="_blank" rel="noreferrer">
          <T>{"Visit Live Site"}</T> <Arrow />
        </a>
      </div>
      <div data-reveal>
        <Device key={p.slug} p={p} />
      </div>
      <section className="case-story" data-reveal>
        <div>
          <span className="eyebrow">Case study</span>
          <h2>Experience overview</h2>
        </div>
        <div>
          <p>{p.story}</p>
          <h3>Inside the interface</h3>
          {p.features.map((f, i) => (
            <div className="feature-line" key={f}>
              <span>0{i + 1}</span>
              {f}
            </div>
          ))}
          <p className="verification-note">{p.note}</p>
          {new URL(p.url).hostname.endsWith(".vercel.app") && (
            <p className="verification-note">
              Hosted on Vercel. Technology and authorship details are not independently verified.
            </p>
          )}
        </div>
      </section>
      <CTA
        text="Discuss a similar project"
        to={"/project?category=" + encodeURIComponent(p.category)}
      />
    </article>
  );
}

function Privacy() {
  return (
    <section className="page wrap prose">
      <span className="eyebrow">Your information</span>
      <h1>Privacy, clearly.</h1>
      <p>
        When you submit a project enquiry, Trinity Tech uses your contact details
        and project requirements to respond and discuss the requested work.
        Please do not submit passwords, payment details or confidential
        documents.
      </p>
      <h2>Storage and service providers</h2>
      <p>
        Submitted enquiries are stored in a private Supabase database when
        configured. Vercel hosts the website. If AI mode is enabled, your
        assistant question is sent to the configured AI provider; FAQ mode does
        not require a model provider. The assistant identifies its mode.
      </p>
      <h2>Your choices</h2>
      <p>
        Optional preferences remember your chosen language. If explicitly enabled, the browser provides location only to calculate local sunrise and sunset; coordinates are not sent to us. Owner authentication uses authentication storage and a secure
        session cookie. You can change optional storage and location preferences from the footer. We do not use advertising cookies or sell enquiry
        details.
      </p>
      <h2>Contact and deletion</h2>
      <p>
        Ask about your enquiry or request deletion at{" "}
        <a href="mailto:trinitytech27@gmail.com">trinitytech27@gmail.com</a>.
        Information is retained only as needed for the enquiry and any
        subsequent business relationship.
      </p>
    </section>
  );
}

function NotFound() {
  return (
    <section className="page wrap">
      <span className="eyebrow">404</span><h1>Page not found.</h1><p>The page may have moved or no longer exists.</p>
      <CTA to="/" text="Back to home" />
    </section>
  );
}

export default function App() {
  const [site, setSite] = useState(defaults);
  // Play this design once per homepage session; private browsing/storage failures
  // and reduced-motion settings must never block the website itself.
  const [intro, setIntro] = useState(() => {
    if (location.pathname !== "/" || matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    try { return !sessionStorage.getItem("tt-cinematic-intro-v9"); } catch { return false; }
  });
  const loc = useLocation();
  const navigationType = useNavigationType();
  const isHome = loc.pathname === "/";
  const isOwner = loc.pathname.startsWith("/spideyy") || loc.pathname.startsWith("/admin");
  useScrollState();
  useScrollReveal(loc.pathname + loc.search);

  // StarX-style smooth scrolling (desktop pointers only; touch stays native)
  useEffect(() => {
    if (isHome) return;
    initSmoothScroll();
    return () => destroySmoothScroll();
  }, [isHome]);

  useEffect(() => {
    // the admin workspace now shares the dark gold Trinity Tech theme
    document.documentElement.classList.toggle("tt-admin", isOwner);
  }, [isOwner]);

  // lets pages tune the star background (e.g. calmer behind the booking form)
  useEffect(() => {
    document.documentElement.dataset.route = loc.pathname;
  }, [loc.pathname]);

  // Spideyy waits until the intro has fully finished, then fades in
  const [assistantReady, setAssistantReady] = useState(false);
  const finish = () => {
    setIntro(false);
    try { sessionStorage.setItem("tt-cinematic-intro-v9", "1"); } catch { /* optional storage */ }
  };
  useEffect(() => {
    if (intro) return;
    const id = setTimeout(() => setAssistantReady(true), 1400);
    return () => clearTimeout(id);
  }, [intro]);

  useEffect(() => {
    fetch("/api/site")
      .then((r) => r.json())
      .then((d) => {
        if (d.site) {
          setSite({
            ...d.site,
            projects: (d.site.projects || []).filter(
              (p: { slug: string }) => p.slug !== "yuva-shakti",
            ),
          });
          if (d.site.introEnabled === false) setIntro(false);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (intro && !isHome) finish();
  }, [intro, isHome]);

  // Scroll only on navigation, not when the asynchronous site content arrives.
  useEffect(() => {
    const saved = loc.pathname === "/" && navigationType === "POP" ? getDomainPosition(loc.key) : undefined;
    let frame=0;
    if(saved){
      ScrollTrigger.clearScrollMemory("manual");
      frame=requestAnimationFrame(()=>{
        ScrollTrigger.refresh();
        restoreDomainPosition(saved);
        ScrollTrigger.update();
      });
    }else if(!loc.hash){
      resetScroll();
      frame=requestAnimationFrame(()=>ScrollTrigger.refresh());
    }else{
      const el=document.getElementById(loc.hash.replace("#",""));
      if(el)scrollToElement(el);
    }
    return()=>cancelAnimationFrame(frame);
  },[loc.key,loc.pathname,loc.search,loc.hash,navigationType]);

  useEffect(() => {
    const p = site.projects.find((p) => loc.pathname === "/work/" + p.slug);
    const person = team.find((m) => loc.pathname === "/about/" + m.slug);
    if (loc.pathname === "/" || person) {
      document.title = person ? person.pageTitle : HOME_TITLE;
      return;
    }
    document.title =
      (loc.pathname === "/"
        ? ""
        : (p
            ? p.name
            : ((
                {
                  "/": "",
                  "/work": "Our Work",
                  "/about": "About",
                  "/services": "Services",
                  "/contact": "Contact",
                  "/project": "Start a Project",
                  "/track": "Track Your Project",
                  "/privacy": "Privacy",
                  "/spideyy": "Admin Workspace",
                  "/admin": "Spideyy — Private Access",
                } as Record<string, string>
              )[loc.pathname] ?? "Page not found")) + " | ") + "Trinity Tech";
  }, [loc.pathname, loc.search, loc.hash, site]);

  // The admin is a separate private workspace: none of the public site around it
  if (isOwner) {
    return (
      <Context.Provider value={site}>
        <div className="tt-ws">
          <header className="tt-ws-bar">
            <span className="tt-ws-brand">
              <img src="/brand/trinity-emblem.svg" alt="" width={46} height={32} />
              <span>
                <b>Trinity Tech</b>
                <small>Admin Workspace</small>
              </span>
            </span>
            <a href="/" target="_blank" rel="noreferrer" className="tt-ws-link">
              View public site ↗
            </a>
          </header>
          <main id="main" className="tt-ws-main">
            <Suspense fallback={<p className="wrap page">Loading workspace…</p>}>
              <Admin />
            </Suspense>
          </main>
        </div>
      </Context.Provider>
    );
  }

  return (
    <Context.Provider value={site}>
      <ChatProvider>
        <ScrollProgress />
        <PageTransition />
        <NewYearCelebration />
        <a className="skip" href="#main">
          Skip to content
        </a>
        {intro && <IntroV9 onFinish={finish} />}
        <div className="tt-public-shell" {...((intro ? { inert: "" } : {}) as any)}>
          <div className="tt-global-earth" aria-hidden="true" />
          <header className="scrapbook-header" data-home={isHome}>
            <div className="nav-wrap">
              <Brand />
              {!isOwner && <SectionLabel />}
              <SiteNav assistantEnabled={site.assistantEnabled} />
            </div>
          </header>
          <main id="main">
            <div className="route-view" key={loc.pathname + ((loc.pathname === "/services" || loc.pathname === "/project") ? loc.search : "")}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/work" element={<WorkPage projects={site.projects} />} />
              <Route path="/work/:slug" element={<CaseStudy />} />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/about/:slug" element={<ProfilePage />} />
              <Route path="/project" element={<Contact />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route
                path="/track"
                element={
                  <Suspense
                    fallback={
                      <p className="wrap page">Loading project tracking…</p>
                    }
                  >
                    <Track />
                  </Suspense>
                }
              />
              <Route path="/privacy" element={<Privacy />} />
              <Route
                path="/spideyy"
                element={
                  <Suspense
                    fallback={
                      <p className="wrap page">Loading owner workspace…</p>
                    }
                  >
                    <Admin />
                  </Suspense>
                }
              />
              <Route
                path="/admin"
                element={<Navigate to="/spideyy" replace />}
              />
              <Route path="*" element={<NotFound />} />
            </Routes>
            </div>
            {/* common to every page: contact + start a project */}
            {isHome && <ContactStrip />}
          </main>
          <Footer />
          <SiteNav placement="bottom" assistantEnabled={site.assistantEnabled} />
          <ThemeControl />
          {site.assistantEnabled &&
            !intro &&
            assistantReady &&
            !loc.pathname.startsWith("/spideyy") &&
            !loc.pathname.startsWith("/admin") && <Assistant />}
        </div>
      </ChatProvider>
    </Context.Provider>
  );
}
