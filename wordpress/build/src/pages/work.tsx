/** "/work" — WorkPage with the published projects, as App.tsx passes them. */
import { useSite } from "../../../../src/App";
import WorkPage from "../../../../src/pages/WorkPage";

export default function Work() {
  const site = useSite();
  return <WorkPage projects={site.projects} />;
}
