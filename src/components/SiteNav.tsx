import { useMemo, useRef } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Briefcase, House, Layers, Radar, Send, Users } from "lucide-react";
import { LiquidNavbar, type LiquidNavItem } from "@/components/ui/liquid-glass-navbar";
import "./site-nav.css";

const icon = (C: typeof House) => <C size={18} strokeWidth={1.8} aria-hidden="true" />;

/** The site's main menu, drawn as the liquid-glass pill. */
const ROUTES: (LiquidNavItem & { href: string })[] = [
  { label: "Home", href: "/", icon: icon(House), fx: "glow" },
  { label: "Work", href: "/work", icon: icon(Briefcase), fx: "pop" },
  { label: "Services", href: "/services", icon: icon(Layers), fx: "spin" },
  { label: "About", href: "/about", icon: icon(Users), fx: "wave" },
  { label: "Contact", href: "/contact", icon: icon(Send), fx: "plane" },
  { label: "Track Project", href: "/track", icon: icon(Radar), fx: "drop" },
];

function activeIndex(path: string) {
  return ROUTES.findIndex((r) => (r.href === "/" ? path === "/" : path === r.href || path.startsWith(r.href + "/")));
}

export default function SiteNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const active = useMemo(() => activeIndex(pathname), [pathname]);

  // Items stay real links (crawlable, open-in-new-tab works). Mouse/tap clicks
  // are routed by PageTransition (with the site's page-warp transition); the
  // navbar's own onChange only has to navigate for arrow-key changes.
  const clicked = useRef(false);
  const onClickCapture = (e: React.MouseEvent) => {
    if (!(e.target as HTMLElement).closest("a.nimbus-item")) return;
    // safety net if PageTransition ever stops handling the click: route it here
    if (!e.defaultPrevented && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      return;
    }
    clicked.current = true;
    // the navbar handles the click in the same task (its bubble-phase handler);
    // a microtask would already run between React's capture and bubble
    // listeners, so clear the flag only once the whole click has finished
    setTimeout(() => (clicked.current = false), 0);
  };
  const onChange = (_: number, item: LiquidNavItem) => {
    if (clicked.current) {
      clicked.current = false;
      return;
    }
    if (item.href) navigate(item.href);
  };

  return (
    <div className="tt-lnav" data-idle={active < 0 ? "" : undefined}>
      <span className="tt-lnav-pill" onClickCapture={onClickCapture}>
        <LiquidNavbar
          tone="dark"
          items={ROUTES}
          active={active}
          onChange={onChange}
        />
      </span>
      <NavLink to="/project" className="nav-cta-btn" aria-label="Start a Project">
        <span className="tt-lnav-cta-full">Start a Project</span>
        <span className="tt-lnav-cta-short" aria-hidden="true">Start</span>
        <ArrowRight size={15} />
      </NavLink>
    </div>
  );
}
