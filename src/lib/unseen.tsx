"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { api } from "./api";
import type { UnseenCounts, UnseenSection } from "./types";

// How often the sidebar checks for newly finished reports.
const POLL_MS = 30_000;

interface UnseenState {
  counts: UnseenCounts | null;
  /** Fetch the counts now (e.g. when a report has just finished). */
  refresh: () => void;
  /** Record that a section was opened and take the returned counts. */
  markSeen: (section: UnseenSection) => void;
}

const UnseenContext = createContext<UnseenState>({
  counts: null,
  refresh: () => {},
  markSeen: () => {},
});

export function UnseenProvider({
  enabled,
  children,
}: {
  enabled: boolean;
  children: React.ReactNode;
}) {
  const [counts, setCounts] = useState<UnseenCounts | null>(null);

  const refresh = useCallback(() => {
    api.getUnseen().then(setCounts, () => {
      // Badges are a nicety: keep the last counts if this fails.
    });
  }, []);

  const markSeen = useCallback((section: UnseenSection) => {
    // Clear the badge straight away, then take the server's counts.
    setCounts((current) => (current ? { ...current, [section]: 0 } : current));
    api.markSectionSeen(section).then(setCounts, () => {});
  }, []);

  useEffect(() => {
    if (!enabled) return;
    refresh();
    const timer = setInterval(refresh, POLL_MS);
    const onFocus = () => refresh();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [enabled, refresh]);

  const value = useMemo(
    () => ({ counts, refresh, markSeen }),
    [counts, refresh, markSeen],
  );
  return (
    <UnseenContext.Provider value={value}>{children}</UnseenContext.Provider>
  );
}

export function useUnseen(): UnseenState {
  return useContext(UnseenContext);
}

/**
 * Call on a section's page: marks it seen on arrival, and again if
 * something new arrives while the page is open.
 */
export function useMarkSectionSeen(section: UnseenSection) {
  const { counts, markSeen } = useUnseen();
  const pending = counts?.[section] ?? 0;
  const loaded = counts !== null;

  useEffect(() => {
    if (loaded && pending > 0) markSeen(section);
  }, [loaded, pending, section, markSeen]);
}
