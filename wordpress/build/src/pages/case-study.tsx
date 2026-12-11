/** "/work/{slug}" — App.tsx's CaseStudy reads the slug from the route. */
import { Route, Routes } from "react-router-dom";
import { CaseStudy } from "../../../../src/App";

export default function CaseStudyPage() {
  return (
    <Routes>
      <Route path="/work/:slug" element={<CaseStudy />} />
    </Routes>
  );
}
