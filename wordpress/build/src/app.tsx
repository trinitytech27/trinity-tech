/**
 * Mounts the React site's interactive parts as islands over the PHP-rendered
 * pages: the liquid-glass menu, section label, page body, intro, starfield,
 * floating symbols, page transition and the Spideyy assistant.
 *
 * WordPress owns every URL. The PHP templates render each page's content
 * first (crawlable, readable without JS). This bundle then swaps in the
 * existing components, so the design, scenes and motion stay identical to
 * the React site. One React root drives every island through portals, so they
 * share the site data, the router and the chat state, as they do in App.tsx.
 */
import { lazy, Suspense, useEffect, useRef, useState, type ComponentType, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { createRoot } from "react-dom/client";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";

import { Arrow, Context } from "../../../src/App";
import { defaults } from "../../../src/content";
import { ChatProvider } from "../../../src/chat-context";
import SiteNav from "../../../src/components/SiteNav";
import { SectionLabel } from "../../../src/FX3D";
import FloatingSymbols from "../../../src/FloatingSymbols";
import PageTransition from "../../../src/PageTransition";
import Assistant from "../../../src/Assistant";
import { ContactStrip } from "../../../src/pages/Shared";
import { scrollToElement, ScrollTrigger } from "../../../src/scroll";
import { IMG_BASE } from "./assets";

const Starfield = lazy(() => import("../../../src/Starfield"));

type Site = typeof defaults;
type PageModule = { default: ComponentType };

/** Page bodies, loaded only on their own route (same components App.tsx routes to). */
const PAGES: Record<string, () => Promise<PageModule>> = {
  home: () => import("./pages/home"),
  work: () => import("./pages/work"),
  "case-study": () => import("./pages/case-study"),
  services: () => import("../../../src/pages/ServicesPage"),
  about: () => import("../../../src/pages/AboutPage"),
  contact: () => import("../../../src/pages/ContactPage"),
  project: () => import("../../../src/Contact"),
  track: () => import("../../../src/Track"),
};

/** Site data printed by the theme (same payload as GET /api/site), image paths rebased onto the theme. */
function readSite(): Site {
  const el = document.getElementById("tt-site");
  if (!el?.textContent) return defaults;
  try {
    const data = JSON.parse(el.textContent, (_key, value) =>
      typeof value === "string" && /^\/(brand|media|assets)\//.test(value) ? IMG_BASE + value.slice(1) : value,
    );
    return { ...defaults, ...data };
  } catch {
    return defaults;
  }
}

/**
 * The router lives in memory: a link to another page becomes a normal page
 * load (WordPress renders it); a link to a #section on this page just scrolls.
 */
function FullPageNavigation() {
  const loc = useLocation();
  const first = useRef(loc.key);
  useEffect(() => {
    if (loc.key === first.current) return;
    const target = loc.pathname + loc.search + loc.hash;
    if (loc.pathname === window.location.pathname && loc.search === window.location.search) {
      history.replaceState(history.state, "", target);
      const el = loc.hash ? document.getElementById(decodeURIComponent(loc.hash.slice(1))) : null;
      if (el) scrollToElement(el);
      return;
    }
    window.location.assign(target);
  }, [loc]);
  return null;
}

/** The first-visit introduction on the home page (markup and timings from App.tsx). */
function Intro({ onDone }: { onDone: () => void }) {
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    const leave = setTimeout(() => setLeaving(true), 3300);
    const done = setTimeout(onDone, 4100);
    return () => {
      clearTimeout(leave);
      clearTimeout(done);
    };
  }, [onDone]);
  return (
    <div
      className={"tt-intro3" + (leaving ? " is-leaving" : "")}
      role="dialog"
      aria-label="Trinity Tech introduction"
      aria-modal="true"
    >
      <span className="tt-i3-bg" aria-hidden="true" />
      <div className="tt-i3-stage" role="img" aria-label="Trinity Tech official logo">
        <span className="tt-i3-glow" />
        <span className="tt-i3-tile">
          <span className="tt-i3-mark" />
          <span className="tt-i3-sheen" />
        </span>
        <span className="tt-i3-lens" />
      </div>
      <div className="tt-i3-copy">
        <h2 aria-label="Trinity Tech">
          {"TRINITY TECH".split("").map((c, i) => (
            <span key={i} style={{ "--i": i } as CSSProperties} aria-hidden="true">
              {c === " " ? " " : c}
            </span>
          ))}
        </h2>
        <p>Your Vision. Our Code. Infinite Possibilities.</p>
      </div>
      <button autoFocus onClick={onDone}>
        Skip introduction <Arrow />
      </button>
    </div>
  );
}

const PAGE_CONTENT = ["header.scrapbook-header", "main", "footer"];

function Islands({ site, Page, slots }: { site: Site; Page: ComponentType | null; slots: Record<string, Element> }) {
  const path = window.location.pathname;
  const [intro, setIntro] = useState(
    () =>
      path === "/" &&
      site.introEnabled !== false &&
      !sessionStorage.getItem("sxd-intro") &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [assistantReady, setAssistantReady] = useState(false);
  const finish = useRef(() => {
    setIntro(false);
    sessionStorage.setItem("sxd-intro", "1");
  }).current;

  // While the intro plays, the page behind it can't be focused or clicked.
  useEffect(() => {
    const els = PAGE_CONTENT.map((s) => document.querySelector(s)).filter(Boolean) as HTMLElement[];
    els.forEach((el) => (intro ? el.setAttribute("inert", "") : el.removeAttribute("inert")));
    if (intro) return;
    const id = setTimeout(() => setAssistantReady(true), 1400);
    return () => clearTimeout(id);
  }, [intro]);

  // Pinned and scrubbed scenes measure the page: re-measure once the islands are in.
  useEffect(() => {
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    if (window.location.hash) {
      const el = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
      if (el) setTimeout(() => scrollToElement(el), 300);
    }
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <Context.Provider value={site}>
      <ChatProvider>
        <FullPageNavigation />
        <Suspense fallback={null}>
          <Starfield route={path} />
        </Suspense>
        <FloatingSymbols />
        <PageTransition />
        {intro && <Intro onDone={finish} />}
        {slots.nav && createPortal(<SiteNav />, slots.nav)}
        {slots.label && createPortal(<SectionLabel />, slots.label)}
        {slots["contact-strip"] && createPortal(<ContactStrip />, slots["contact-strip"])}
        {slots.page &&
          Page &&
          createPortal(
            <Routes>
              <Route path="*" element={<Page />} />
            </Routes>,
            slots.page,
          )}
        {site.assistantEnabled && !intro && assistantReady && <Assistant />}
      </ChatProvider>
    </Context.Provider>
  );
}

async function start() {
  const site = readSite();
  const slot = (name: string) => document.querySelector(`[data-island="${name}"]`);
  const slots: Record<string, Element> = {};
  for (const name of ["nav", "label", "page", "contact-strip"]) {
    const el = slot(name);
    if (el) slots[name] = el;
  }

  // Load the page body first, so its server-rendered content stays on screen until it can be replaced.
  const pageName = slots.page instanceof HTMLElement ? slots.page.dataset.page ?? "" : "";
  let Page: ComponentType | null = null;
  if (pageName && PAGES[pageName]) {
    try {
      Page = (await PAGES[pageName]()).default;
    } catch {
      delete slots.page; // keep the PHP content if the bundle can't load
    }
  } else {
    delete slots.page;
  }

  // Islands render into their slots: the PHP fallback they replace goes.
  for (const el of Object.values(slots)) el.replaceChildren();
  document.documentElement.classList.add("tt-islands");

  const host = document.getElementById("tt-chrome");
  if (!host) return;
  createRoot(host).render(
    <MemoryRouter initialEntries={[window.location.pathname + window.location.search + window.location.hash]}>
      <Islands site={site} Page={Page} slots={slots} />
    </MemoryRouter>,
  );
}

void start();
