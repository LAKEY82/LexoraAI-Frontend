import { Suspense } from "react";

import { ContractView } from "./contract-view";
import { ContractSkeleton } from "@/components/skeletons";

// ContractView reads the contract id from the URL, so it sits
// inside Suspense: the loading state is prerendered, the view
// streams in once the id is known.
export default function ContractPage() {
  return (
    <Suspense fallback={<ContractSkeleton />}>
      <ContractView />
    </Suspense>
  );
}
