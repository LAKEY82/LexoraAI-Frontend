import type { CompanyContext } from "./types";

// The company details that pre-fill new analyses. Kept in this
// browser only; Settings edits them, and starting an analysis saves
// the details it used.
const CONTEXT_KEY = "lexita.company_context";

export const EMPTY_CONTEXT: CompanyContext = {
  company_name: "",
  represented_party_name: "",
  business_context: "",
};

export function loadSavedContext(): CompanyContext {
  if (typeof window !== "undefined") {
    try {
      const saved = localStorage.getItem(CONTEXT_KEY);
      if (saved) return { ...EMPTY_CONTEXT, ...JSON.parse(saved) };
    } catch {
      // Ignore unreadable saved values.
    }
  }
  return { ...EMPTY_CONTEXT };
}

export function saveContext(context: CompanyContext) {
  localStorage.setItem(CONTEXT_KEY, JSON.stringify(context));
}

export function clearSavedContext() {
  localStorage.removeItem(CONTEXT_KEY);
}
