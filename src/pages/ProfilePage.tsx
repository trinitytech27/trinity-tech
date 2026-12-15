import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { team } from "../content";
import { PageHero, useRefreshOnLoad } from "../FX3D";

/** Leadership profile: /about/:slug. Text matches the prerendered HTML and structured data. */
export default function ProfilePage() {
  useRefreshOnLoad();
  const { slug } = useParams();
  const person = team.find((m) => m.slug === slug);

  if (!person) {
    return (
      <div className="tt-page">
        <PageHero index="03" kicker="Leadership" title="Profile not found." sub="This profile does not exist." />
        <section className="tt-section wrap tt-first">
          <Link to="/about#leadership" className="tt-hf-btn">
            <ArrowLeft size={16} /> Back to Leadership
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="tt-page">
      <PageHero
        index="03"
        kicker={"Leadership · " + person.role}
        title={person.name}
        accent={person.role + " of Trinity Tech."}
        sub={person.bio}
      />

      <section className="tt-section wrap tt-first" aria-label={person.name + " profile"}>
        <div className="tt-team">
          <div className="tt-flip-face front" style={{ position: "relative", transform: "none" }}>
            <div className="tt-avatar lg">{person.initials}</div>
            <span className="tt-team-role">{person.role}, Trinity Tech</span>
            <h2>{person.name}</h2>
            <p>{person.bio}</p>
            <ul>
              {person.focus.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <a href={person.linkedin} target="_blank" rel="noopener noreferrer" className="tt-team-mail">
              {person.name} on LinkedIn <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
        <div className="tt-hf-actions" style={{ marginTop: "2rem", flexWrap: "wrap" }}>
          <Link to="/about#leadership" className="tt-hf-btn">
            <ArrowLeft size={16} /> Leadership
          </Link>
          <Link to="/work" className="tt-hf-btn">
            See our work
          </Link>
          <Link to="/project" className="tt-hf-btn solid">
            Start Your Project <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </div>
  );
}
