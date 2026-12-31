import "./work-page.css";
import { projects as seed } from "../content";
import { ProjectQueue } from "../Scenes";
import { useRefreshOnLoad } from "../FX3D";
type Project = (typeof seed)[number];
export default function WorkPage({ projects }: { projects: Project[] }) {
 useRefreshOnLoad();
 const all=projects.filter(p=>p.published).sort((a,b)=>a.order-b.order);
 return <div className="tt-page tt-work-page tt-inner">
  <ProjectQueue items={all} n="01" direct />
 </div>;
}