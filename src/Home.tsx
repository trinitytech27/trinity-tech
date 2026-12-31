import { T } from "./locale";
import HeroFrame from "./HeroFrame";
import ToolsJourney from "./ToolsJourney";
import { Link } from "react-router-dom";
import {
  ArrowRight, Code, Palette, Briefcase, RefreshCw, Sparkles,
  MousePointerClick, ListChecks, Send, Radar,
} from "lucide-react";
import { projects as seed } from "./content";
import { useRefreshOnLoad } from "./FX3D";
import { ProjectQueue } from "./Scenes";
import DomainPreview from "./DomainPreview";
import "./home-overview.css";

type SiteLike = { projects: (typeof seed)[number][]; email: string };

export const PILLAR_ICONS: Record<string, React.ReactNode> = {
  web: <Code size={22} />,
  uiux: <Palette size={22} />,
  business: <Briefcase size={22} />,
  redesign: <RefreshCw size={22} />,
  creative: <Sparkles size={22} />,
};

export const BOOKING_STEPS = [
  { icon: <MousePointerClick size={22} />, title: "Website type", desc: "Portfolio, business, e-commerce, booking, custom app and more." },
  { icon: <ListChecks size={22} />, title: "Features", desc: "Pick the pages and features you need - nothing you don't." },
  { icon: <Palette size={22} />, title: "Design", desc: "Choose a style, page count and the feel you want." },
  { icon: <Send size={22} />, title: "Your details", desc: "Just the basics so we know who we're building for." },
  { icon: <Radar size={22} />, title: "Contact & track", desc: "Email, Google Meet, WhatsApp or call - then track with your ID." },
];

export default function Home({ site }: { site: SiteLike }) {
  useRefreshOnLoad();
  const p = site.projects.filter((x) => x.published).sort((a, b) => a.order - b.order);

  return (
    <div className="tt-home tt-home-compact">
      <HeroFrame projects={p} />
      <ToolsJourney />
      <div className="tt-home-overview">
        <section className="wrap tt-home-section" data-section="Services" aria-label="Our services">
          <DomainPreview />
        </section>
      </div>
      {p.length > 0 && <ProjectQueue items={p.slice(0, 3)} n="03" compact />}
      <div className="wrap tt-home-work-end" data-reveal="rise">
        <Link to="/work" className="tt-btn tt-btn-primary"><T>{"View all projects"}</T> <ArrowRight size={17} /></Link>
      </div>
    </div>
  );
}
