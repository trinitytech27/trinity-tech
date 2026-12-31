import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { T } from "../locale";
import "./inner-pages.css";
export function InnerIntro({ kicker, title, sub, children }: { kicker: string; title: string; sub?: string; children?: ReactNode }) {
 return <header className="wrap tt-inner-intro"><span className="tt-eyebrow"><T>{kicker}</T></span><h1><T>{title}</T></h1>{sub && <p><T>{sub}</T></p>}{children}</header>;
}
export function InnerHeading({ title, sub }: { title: string; sub?: string }) {
 return <header className="tt-inner-heading" data-reveal="rise"><h2><T>{title}</T></h2>{sub && <p><T>{sub}</T></p>}</header>;
}
export function InnerStart() {
 return <Link className="tt-btn tt-btn-primary" to="/project"><T>{"Start a project"}</T> <ArrowRight size={17} aria-hidden="true"/></Link>;
}