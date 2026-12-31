import { T } from "./locale";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Camera, CircleHelp, ClipboardList, Mail, PartyPopper, Radar, Rocket, type LucideIcon } from "lucide-react";
import { gsap, ScrollTrigger, showStars, getLenis } from "./scroll";
import { team, siteTypes, PROJECT_ICONS, type projects } from "./content";
import { BOOKING_STEPS } from "./Home";
import "./project-slices.css";
import { deckHandoff, deckTerminalDwell } from "./project-deck.mjs";

type Project = (typeof projects)[number];

// Same choreography on laptops, tablets and phones (only reduced-motion opts out)
const DESKTOP = "(prefers-reduced-motion: no-preference)";

/* "04 ——— PROGRAMMES" style section tag */
export function SectionTag({ n, label }: { n: string; label: string }) {
  return (
    <span className="tt-tag">
      <b>{n}</b>
      <i />
      {label}
    </span>
  );
}

/* ==========================================================================
   LIVE PROJECTS — scroll-stack deck, with the selected reference's folder
   tabs and native vertical flow. The previous card settles back as the next
   slides up over it. Never intercept wheel/touch; no automatic scrolling.
   ========================================================================== */
export function ProjectQueue({ items, n = "02", compact = false, direct = false }: { items: Project[]; n?: string; compact?: boolean; direct?: boolean }) {
  const root = useRef<HTMLElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const key = items.map(p => p.slug).join("|");

  useLayoutEffect(() => {
    const section = root.current, deck = list.current;
    if (!section || !deck) return;
    const cards = Array.from(deck.querySelectorAll<HTMLElement>(".tt-deck-entry"));
    const faces = cards.map(card => card.querySelector<HTMLElement>(".tt-deck-face")!);
    const bodies = cards.map(card => card.querySelector<HTMLElement>(".tt-deck-body")!);
    const markers = Array.from(deck.querySelectorAll<HTMLElement>(".tt-deck-marker"));
    let offsets: number[] = [], heights: number[] = [];
    const opacities = cards.map(() => NaN), buriedStates = cards.map(() => false);
    const mm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0, visible = true, active = -1, enabled = false;
    let top = 0, step = 0;
    const clear = () => {
      deck.classList.remove("is-deck-stacked");
      deck.style.removeProperty("--deck-tail");
      for (const card of cards) card.classList.remove("is-buried");
      for (const face of faces) {

        face.style.removeProperty("--deck-content-opacity");
      }
      for (const body of bodies) body.inert = false;
      opacities.fill(NaN); buriedStates.fill(false);
    };
    const measure = () => {
      if (!cards.length) return;
      // Measure in normal flow first. Short viewports, enlarged text or a
      // lengthy admin-added project always get a readable ordinary list.
      clear();
      const style = getComputedStyle(deck);
      top = parseFloat(style.getPropertyValue("--deck-top")) || 0;
      step = parseFloat(style.getPropertyValue("--deck-step")) || 0;
      const reserve = parseFloat(style.getPropertyValue("--deck-bottom")) || 0;
      const height = window.innerHeight;
      enabled = !mm.matches && cards.length > 1 && cards.length <= 8 &&
        cards.every((card, i) => card.offsetHeight + top + i * step + reserve <= height);
      if (enabled) deck.classList.add("is-deck-stacked");
      // Marker geometry stays constant within the deck. Cache on layout/resize;
      // one deck rectangle per scroll frame is sufficient even when sections above move.
      const base = deck.getBoundingClientRect().top;
      offsets = markers.map(marker => marker.getBoundingClientRect().top - base);
      heights = cards.map(card => card.offsetHeight);
      if (enabled) {
        // A real in-flow tail lets the last card reach its identical sticky stop,
        // then promptly releases instead of holding a full empty screen.
        const interval = offsets[offsets.length - 1] - offsets[offsets.length - 2] - step;
        deck.style.setProperty("--deck-tail", `${deckTerminalDwell(interval)}px`);
      }
      active = -1;
      queue();
    };
    const render = () => {
      frame = 0;
      if (!visible || !cards.length) return;
      const base = deck.getBoundingClientRect().top;
      let current = 0;
      if (enabled) {
        for (let i = 1; i < cards.length; i++) {
          if (base + offsets[i] <= top + step * i + 1) current = i;
        }
        cards.forEach((card, i) => {
          const interval = (offsets[i + 1] ?? offsets[i]) - offsets[i] - step;
          const progress = i + 1 < cards.length ? deckHandoff(base + offsets[i], top + i * step, interval) : 0;
          const buried = i < current;
          const opacity = buried ? 0 : Math.round((1 - Math.max(0, (progress - .84) / .16)) * 1000) / 1000;
          if (opacities[i] !== opacity) { opacities[i] = opacity; faces[i].style.setProperty("--deck-content-opacity", String(opacity)); }
          if (buriedStates[i] !== buried) {
            buriedStates[i] = buried;
            card.classList.toggle("is-buried", buried);
            bodies[i].inert = buried;
          }
        });
      } else {
        const focus = window.innerHeight * .42;
        current = offsets.reduce((best, offset, i) =>
          Math.abs(base + offset + heights[i] * .5 - focus) < Math.abs(base + offsets[best] + heights[best] * .5 - focus) ? i : best, 0);
      }
      if (current !== active) {
        active = current;
        showStars(`${PROJECT_ICONS[cards[current].dataset.projectSlug || ""] || "galaxy"}@left`);
      }
    };
    function queue() { if (visible && !frame) frame = requestAnimationFrame(render); }
    const observer = "IntersectionObserver" in window ? new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) queue();
    }, { rootMargin: "100px" }) : null;
    observer?.observe(deck);
    // Keep scroll work to one scheduled frame and the visible deck only.
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", measure, { passive: true });
    mm.addEventListener("change", measure);
    measure();
    let sizes = cards.map(c => c.offsetHeight).join(",");
    const resize = "ResizeObserver" in window ? new ResizeObserver(() => {
      const next = cards.map(c => c.offsetHeight).join(",");
      if (next !== sizes) { sizes = next; measure(); }
    }) : null;
    cards.forEach(card => resize?.observe(card));
    return () => {
      if (frame) cancelAnimationFrame(frame);
      observer?.disconnect(); resize?.disconnect();
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", measure);
      mm.removeEventListener("change", measure);
      clear();
    };
  }, [key, compact]);

  const jump = (index: number) => {
    const deck = list.current;
    const marker = deck?.querySelector<HTMLElement>(`[data-deck-marker="${index}"]`);
    if (!marker || !deck) return;
    const stacked = deck.classList.contains("is-deck-stacked");
    const style = getComputedStyle(deck);
    const offset = stacked ? (parseFloat(style.getPropertyValue("--deck-top")) || 0) +
      index * (parseFloat(style.getPropertyValue("--deck-step")) || 0) : 84;
    const y = Math.max(0, window.scrollY + marker.getBoundingClientRect().top - offset);
    const lenis = getLenis();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (lenis) lenis.scrollTo(y, reduce ? { immediate: true } : { duration: .42 });
    else window.scrollTo({ top: y, behavior: reduce ? "instant" as ScrollBehavior : "smooth" });
  };

  const pad = (value: number) => String(value).padStart(2, "0");
  if (!items.length) return null;
  return (
    <section ref={root} id={compact ? undefined : "featured-projects"}
      className={"tt-project-deck wrap" + (compact ? " tt-project-deck-compact" : "") + (direct ? " tt-project-deck-direct" : "")}
      data-section="Projects" aria-label="Our live projects">
      {direct ? <header className="tt-deck-direct-heading"><h1><T>{"Projects"}</T></h1><span className="tt-deck-total">{pad(items.length)}</span></header> : <header className="tt-deck-head">
        <SectionTag n={n} label="Live Projects" />
        <div className="tt-deck-title">
          <h2 className="tt-title"><T>{"Step inside"}</T> <span className="tt-gradient-text"><T>{"our live work."}</T></span></h2>
          <span aria-hidden="true" className="tt-deck-total">{pad(items.length)} / <T>{"Projects"}</T></span>
        </div>
      </header>}
      <div ref={list} className="tt-deck-list">
        {items.map((p, i) => (
          <div className="tt-deck-item" key={p.slug}>
            <div className="tt-deck-marker" data-deck-marker={i} aria-hidden="true" />
            <article data-project-slug={p.slug} className="tt-deck-entry"
              style={{ "--project-accent": p.color, "--deck-index": i, zIndex: i + 1 } as React.CSSProperties}>
              <div className="tt-deck-face">
                <button className="tt-deck-tab" onClick={() => jump(i)} aria-label={"Go to project " + pad(i + 1) + ": " + p.short}>
                  <span>{pad(i + 1)}</span> {p.short}
                </button>
                <div className="tt-deck-body">
                  <div className="tt-deck-copy">
                    <span className="tt-eyebrow"><T>{p.category}</T></span>
                    <h3>{p.short}</h3>
                    <p><T>{p.summary}</T></p>
                    {!compact && <ul className="tt-deck-features">{p.features.map((f) => <li key={f}>{f}</li>)}</ul>}
                    <div className="tt-deck-actions">
                      <a href={p.url} target="_blank" rel="noreferrer" className="tt-btn tt-btn-primary">
                        <T>{"Visit live site"}</T> <ArrowUpRight size={16} />
                      </a>
                      <Link to={"/work/" + p.slug} className="tt-btn tt-btn-ghost">
                        <T>{"Details"}</T> <ArrowRight size={16} />
                      </Link>
                    </div>
                  </div>
                  <a className="tt-deck-frame" href={p.url} target="_blank" rel="noreferrer"
                    aria-label={"Visit the " + p.short + " live site"}>
                    <div className="tt-deck-screen"><img src={p.image} alt={p.name + " live website"} loading="eager" fetchPriority="low" decoding="async" /></div>
                    <span className="tt-deck-frame-label">{p.url.replace(/^https?:\/\//, "").split("/")[0]} <ArrowUpRight size={13}/></span>
                  </a>
                </div>
              </div>
            </article>
          </div>
        ))}
        <span className="tt-deck-tail" aria-hidden="true" />
      </div>
    </section>
  );
}


/* ==========================================================================
   DOMAINS — starts as a compressed stack; on arrival it opens up and each
   scroll brings the next domain to the top. The stars draw that domain's
   symbol (briefcase, cart, calendar…).
   ========================================================================== */
/* types without a line-art illustration get a large outline icon instead */
const TYPE_ICONS: Record<string, LucideIcon> = {
  quiz: CircleHelp, landing: Rocket, invitation: PartyPopper, survey: ClipboardList, gallery: Camera,
};
function TypeArt({ t }: { t: (typeof siteTypes)[number] }) {
  if (t.art) return <img className="tt-layer-art" src={t.art} alt="" loading="lazy" />;
  const Icon = TYPE_ICONS[t.key];
  return Icon ? <Icon className="tt-layer-art tt-layer-art-icon" strokeWidth={0.9} aria-hidden="true" /> : null;
}

/** "Check prototype" + "Start a … project" for one domain. */
function DomainActions({ t }: { t: (typeof siteTypes)[number] }) {
  return (
    <div className="tt-layer-actions">
      <a href={t.demo.url} target="_blank" rel="noreferrer" className="tt-btn tt-btn-primary tt-layer-btn">
        {t.demo.label} <ArrowUpRight size={16} />
      </a>
      <Link to={"/project?category=" + encodeURIComponent(t.category)} className="tt-btn tt-btn-ghost tt-layer-btn">
        <span className="tt-btn-long"><T>{"Start"}</T> {/^[aeiou]/.test(t.noun) ? "an" : "a"} {t.noun} project</span><span className="tt-btn-short"><T>{"Start a project"}</T></span> <ArrowRight size={16} />
      </Link>
    </div>
  );
}

export function LayerStack({ n = "03" }: { n?: string }) {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const N = siteTypes.length;
  const inView = useRef(false);
  const activeRef = useRef(0);
  activeRef.current = active;

  useEffect(() => {
    if (inView.current) showStars(siteTypes[active]?.icon + "@center");
  }, [active]);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add(DESKTOP, () => {
      el.classList.add("is-stacked");
      const layers = gsap.utils.toArray<HTMLElement>(".tt-layer", el);
      const visible = new Set<number>();
      const OPEN = 0.14; // first part of the scroll: the compressed stack opens
      const place = (open: number, p: number) => {
        const gap = 12 + 74 * open;
        layers.forEach((layer, k) => {
          const d = k - p;
          if (d < -1 || d > 5.6) {
            if (visible.has(k) || !layer.style.visibility) gsap.set(layer, { opacity: 0, visibility: "hidden" });
            visible.delete(k);
            layer.classList.remove("is-top");
            return;
          }
          if (!visible.has(k)) { gsap.set(layer, { visibility: "visible" }); visible.add(k); }
          if (d < 0) {
            gsap.set(layer, { z: 70 + -d * 360, y: d * 40, opacity: Math.max(0, 1 + d * 1.6) });
          } else {
            // only the next few layers show behind the top one (16 domains would crowd the stack)
            gsap.set(layer, {
              z: 70 - d * gap,
              y: 0,
              opacity: d > 5 ? 0 : Math.max(0.22, 1 - d * (0.05 + 0.15 * open)),
            });
          }
          layer.classList.toggle("is-top", Math.abs(d) < 0.5);
        });
      };
      place(0, 0);
      const snaps = [0, ...siteTypes.slice(1).map((_, k) => OPEN + ((1 - OPEN) * (k + 1)) / (N - 1))];
      ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end: () => "+=" + window.innerHeight * N * 0.45,
        scrub: 0.6,
        pin: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onToggle: (self) => {
          inView.current = self.isActive;
          if (self.isActive) showStars(siteTypes[activeRef.current]?.icon + "@center");
        },
        onUpdate: (self) => {
          const v = self.progress;
          const open = Math.min(1, v / OPEN);
          const p = v <= OPEN ? 0 : ((v - OPEN) / (1 - OPEN)) * (N - 1);
          place(open, p);
          const index = Math.round(p);
          if (activeRef.current !== index) { activeRef.current = index; setActive(index); }
        },
      });
      return () => {
        el.classList.remove("is-stacked");
        gsap.set(layers, { clearProps: "all" });
      };
    });
    return () => mm.revert();
  }, [N]);

  const cur = siteTypes[active];
  return (
    <section ref={root} className="tt-layers" data-section="Domains" aria-label="Websites we build">
      <div className="tt-layers-inner wrap">
        <div className="tt-layers-copy">
          <SectionTag n={n} label="Domains We Build" />
          <h2 className="tt-display">
            <T>{"Websites for"}</T> <span className="tt-gradient-text"><T>{"every ambition."}</T></span>
          </h2>
          <div className="tt-layer-panel" key={cur.title}>
            <span className="tt-layer-kicker">
              {String(active + 1).padStart(2, "0")} · {cur.sub}
            </span>
            <h3><T>{cur.title}</T></h3>
            <p><T>{cur.desc}</T></p>
            <div className="tt-layer-tags">
              {cur.tags.map((t) => (
                <em key={t}>{t}</em>
              ))}
            </div>
            <DomainActions t={cur} />
          </div>
          <div className="tt-layer-progress" aria-hidden="true">
            <b>{String(active + 1).padStart(2, "0")}</b>
            <i>
              <span style={{ transform: `scaleX(${(active + 1) / N})` }} />
            </i>
            <b>{String(N).padStart(2, "0")}</b>
          </div>
        </div>
        <div className="tt-stack" aria-hidden="true">
          <div className="tt-stack-plane">
            {siteTypes.map((t, k) => (
              <div className="tt-layer" key={t.title} style={{ zIndex: N - k } as React.CSSProperties}>
                <TypeArt t={t} />
                <span className="tt-layer-n">{String(k + 1).padStart(2, "0")}</span>
                <b><T>{t.title}</T></b>
                <small><T>{t.sub}</T></small>
                <div className="tt-layer-chips">
                  {t.tags.slice(0, 3).map((x) => (
                    <em key={x}>{x}</em>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="tt-layers-list" data-reveal-stagger="80">
          {siteTypes.map((t, k) => (
            <article key={t.title} className="tt-layer-card" data-reveal="rise">
              <span className="tt-layer-kicker">
                {String(k + 1).padStart(2, "0")} · {t.sub}
              </span>
              <h3><T>{t.title}</T></h3>
              <p><T>{t.desc}</T></p>
              <DomainActions t={t} />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ==========================================================================
   TEAM — the stars form an atom; the three cards rise out of its centre and
   fan out (left · founder in front · right), like a hand of cards.
   ========================================================================== */
const ORDER = [1, 0, 2]; // Madhan (left) · Balajose (centre, in front) · Sanjay (right)

export function TeamAtom({ n = "04", preview = false }: { n?: string; preview?: boolean }) {
  const root = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add(DESKTOP, () => {
      el.classList.add("is-fanning");
      const cards = gsap.utils.toArray<HTMLElement>(".tt-member", el);
      const narrow = window.innerWidth < 760;
      // fan positions: [x (vw), y (vh), rotation, scale]
      // final places: side by side with clear gaps on laptops (no card hides
      // another), and one under the other on phones (founder on top)
      const fan = narrow
        ? [
            [0, 1, 0, 1],
            [0, -19, 0, 1],
            [0, 21, 0, 1],
          ]
        : [
            [-30, 3, -3, 0.97],
            [0, 0, 0, 1.02],
            [30, 3, 3, 0.97],
          ];
      gsap.set(cards, { xPercent: -50, yPercent: -50, x: 0, y: "12vh", scale: 0.2, rotate: 0, opacity: 0, rotateX: 50 });
      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: () => "+=" + window.innerHeight * 1.5,
          scrub: 0.8,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });
      // out of the atom's centre, rising up together…
      tl.to(cards, { y: "2vh", scale: 0.55, opacity: 1, rotateX: 20, duration: 0.6, stagger: 0.08 })
        // …then each card fans out to its place
        .to(cards, {
          x: (i) => fan[i][0] + "vw",
          y: (i) => fan[i][1] + "vh",
          rotate: (i) => fan[i][2],
          scale: (i) => fan[i][3],
          rotateX: 0,
          duration: 1,
          stagger: 0.12,
        })
        .to({}, { duration: 0.5 });
      return () => {
        el.classList.remove("is-fanning");
        gsap.set(cards, { clearProps: "all" });
      };
    });
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} className="tt-atom" data-section="Team" data-stars="atom@top" aria-label="Our team">
      <header className="tt-atom-head wrap">
        <SectionTag n={n} label="The Team" />
        <h2 className="tt-display">
          <T>{"The people behind"}</T> <span className="tt-gradient-text">Trinity Tech.</span>
        </h2>
        <p className="tt-lede">A founder, co-founder and CEO united by a passion for designing and building useful digital experiences.</p>
      </header>
      <div className="tt-atom-scene" aria-hidden="true" />
      <div className="tt-fan-stage">
        {ORDER.map((idx) => {
          const m = team[idx];
          return (
            <article className={"tt-member" + (idx === 0 ? " is-founder" : "")} key={m.name}>
              <div className="tt-member-top">
                <div className="tt-orb">
                  <span className="tt-orb-ring" />
                  <span className="tt-orb-ring two" />
                  <b>{m.initials}</b>
                </div>
                <span className="tt-member-role"><T>{m.role}</T></span>
              </div>
              <h3 data-role={m.role}>{m.name}</h3>
              {!preview && <p>{m.bio}</p>}
              <div className="tt-member-tags" hidden={preview}>
                {m.focus.map((f) => (
                  <em key={f}>{f}</em>
                ))}
              </div>
              {preview ? (m.slug === "balu-boddukuri" ? <a href="https://jose.trinitytechin.com/" className="tt-member-mail">Check profile <ArrowUpRight size={15} /></a> : <Link to={"/about/" + m.slug} className="tt-member-mail"><T>{"View profile"}</T> <ArrowUpRight size={15} /></Link>) : <a href={"mailto:" + m.email} className="tt-member-mail">
                <Mail size={15} /> {m.email}
              </a>}
            </article>
          );
        })}
      </div>
    </section>
  );
}


/* ==========================================================================
   BOOKING — a rolling wave of stars overhead; the four steps rise out of it
   one after another, with one clear way to get started.
   ========================================================================== */
export function BookingWave({ n = "05", email, showActions = true }: { n?: string; email: string; showActions?: boolean }) {
  return (
    <section className="tt-wave" data-section="Start a Project" data-stars="wave" aria-label="Start your project">
      <div className="wrap">
        <header className="tt-wave-head" data-reveal>
          <SectionTag n={n} label="Start a Project" />
          <h2 className="tt-display">
            <T>{"Your project in"}</T> <span className="tt-gradient-text"><T>{"five easy steps."}</T></span>
          </h2>
          <p className="tt-lede">
            No long forms, no confusion. Choose what you need, get an honest proposal and
            track everything with your own project ID.
          </p>
        </header>
        <ol className="tt-wave-steps" data-reveal="wave-rise">
          {BOOKING_STEPS.map((s, i) => (
            <li key={s.title} style={{ "--i": i } as React.CSSProperties}>
              <span className="tt-wave-n">{String(i + 1).padStart(2, "0")}</span>
              <span className="tt-wave-icon">{s.icon}</span>
              <h3><T>{s.title}</T></h3>
              <p><T>{s.desc}</T></p>
            </li>
          ))}
        </ol>
        {showActions && <div className="tt-wave-actions" data-reveal="zoom">
          <Link to="/project" className="tt-btn tt-btn-primary lg">
            <T>{"Start Your Project"}</T> <ArrowRight size={19} />
          </Link>
          <a href={"mailto:" + email} className="tt-btn tt-btn-ghost">
            <Mail size={17} /> Email us
          </a>
          <Link to="/track" className="tt-btn tt-btn-ghost">
            <Radar size={17} /> Track a project
          </Link>
        </div>}
      </div>
    </section>
  );
}
