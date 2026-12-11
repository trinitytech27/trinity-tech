/**
 * Framework-free versions of useScrollReveal and useScrollState from
 * src/Motion.tsx (same selectors, thresholds, classes and reduced-motion rule).
 * WordPress renders a full page per URL, so these run once per load.
 */
const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function startScrollReveal() {
  const root = document.documentElement;
  if (reduceMotion() || !("IntersectionObserver" in window)) {
    root.classList.remove("motion-ready");
    return;
  }
  root.classList.add("motion-ready");

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-revealed");
        io.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
  );

  const seen = new WeakSet<Element>();
  const scan = () => {
    document.querySelectorAll<HTMLElement>("[data-reveal-stagger]").forEach((group) => {
      const step = Number(group.dataset.revealStagger) || 90;
      group.querySelectorAll<HTMLElement>(":scope > [data-reveal]").forEach((child, i) => {
        child.style.setProperty("--reveal-delay", `${Math.min(i, 6) * step}ms`);
      });
    });
    document.querySelectorAll("[data-reveal]").forEach((el) => {
      if (seen.has(el)) return;
      seen.add(el);
      io.observe(el);
    });
  };

  scan();
  // Islands (wizard, tracker, chat) render after load: pick up their content too.
  let queued = 0;
  const mo = new MutationObserver(() => {
    if (queued) return;
    queued = requestAnimationFrame(() => {
      queued = 0;
      scan();
    });
  });
  mo.observe(document.getElementById("main") ?? document.body, { childList: true, subtree: true });
}

export function startScrollState() {
  const root = document.documentElement;
  let ticking = false;
  let compact = false;

  const update = () => {
    ticking = false;
    const y = window.scrollY;
    const max = root.scrollHeight - window.innerHeight;
    const bar = document.querySelector<HTMLElement>(".scroll-progress");
    if (bar) bar.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
    const next = y > 24;
    if (next !== compact) {
      compact = next;
      root.classList.toggle("is-scrolled", compact);
    }
  };
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  };

  update();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
}
