import { Suspense } from "react";

import { AnalysisView } from "./analysis-view";
import { AnalysisSkeleton } from "@/components/skeletons";

// AnalysisView reads the analysis id from the URL, so it sits
// inside Suspense: the loading state is prerendered, the view
// streams in once the id is known.
export default function AnalysisPage() {
  return (
    <Suspense fallback={<AnalysisSkeleton />}>
      <AnalysisView />
    </Suspense>
  );
}
