import { Badge } from "./ui";
import { humanize, statusTone } from "@/lib/format";

const labels: Record<string, string> = {
  verified: "Verified in contract",
  normalized_match: "Verified (minor wording differences)",
  not_found: "Quote not found in contract",
  invalid_location: "Quote found at a different location",
  ambiguous: "Quote matches several places",
  missing: "No evidence",
};

export function VerificationBadge({ status }: { status: string | null | undefined }) {
  if (!status) return null;
  return <Badge tone={statusTone(status)}>{labels[status] ?? humanize(status)}</Badge>;
}
