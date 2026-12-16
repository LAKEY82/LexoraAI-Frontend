// Display helpers: labels and colour classes for backend values.

export function humanize(value: string | null | undefined): string {
  if (!value) return "—";
  const text = value.replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// "Managed_IT_Services-Agreement.pdf" -> "Managed IT Services Agreement",
// for card titles; the real filename is still shown where it matters.
export function documentTitle(filename: string | null | undefined): string {
  if (!filename) return "Deleted contract";
  const title = filename
    .replace(/\.[a-z0-9]{2,5}$/i, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return title || filename;
}

export function fileExtension(filename: string | null | undefined): string {
  const match = filename?.match(/\.([a-z0-9]{2,5})$/i);
  return match ? match[1].toUpperCase() : "";
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// The API returns naive UTC timestamps (no "Z"); treat them as UTC.
export function parseApiDate(value: string): Date {
  return new Date(/[zZ]|[+-]\d\d:\d\d$/.test(value) ? value : `${value}Z`);
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  return parseApiDate(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  // Plain dates (YYYY-MM-DD) are calendar dates, not instants.
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(undefined, {
      dateStyle: "medium",
    });
  }
  return parseApiDate(value).toLocaleDateString(undefined, {
    dateStyle: "medium",
  });
}

export type Tone = "neutral" | "info" | "success" | "warning" | "danger";

export const toneClasses: Record<Tone, string> = {
  neutral: "bg-slate-100 text-slate-700 ring-slate-200",
  info: "bg-sky-50 text-sky-700 ring-sky-200",
  success: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  warning: "bg-amber-50 text-amber-800 ring-amber-200",
  danger: "bg-rose-50 text-rose-700 ring-rose-200",
};

export function riskTone(level: string | null | undefined): Tone {
  switch (level) {
    case "critical":
    case "high":
      return "danger";
    case "moderate":
      return "warning";
    case "low":
      return "success";
    default:
      return "neutral";
  }
}

export function statusTone(status: string | null | undefined): Tone {
  switch (status) {
    case "completed":
    case "extracted":
    case "verified":
    case "matched":
    case "resolved":
      return "success";
    case "processing":
    case "extracting":
    case "queued":
    case "pending":
    case "normalized_match":
      return "info";
    case "needs_ocr":
    case "possible_match":
    case "requires_human_review":
    case "ambiguous":
    case "waived":
    case "unresolved":
      return "warning";
    case "failed":
    case "extraction_failed":
    case "not_found":
    case "invalid_location":
    case "missing":
    case "overdue":
      return "danger";
    default:
      return "neutral";
  }
}

export function isVerified(status: string | null | undefined): boolean {
  return status === "verified" || status === "normalized_match";
}
