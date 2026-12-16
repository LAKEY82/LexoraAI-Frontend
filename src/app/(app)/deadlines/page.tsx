"use client";

import { useEffect, useState } from "react";

import { DeadlineRow } from "@/components/deadline-row";
import {
  Alert,
  Button,
  ButtonLink,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  Segmented,
} from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import type { DeadlineKind, DeadlineList, DeadlineView } from "@/lib/types";
import { ListCardSkeleton } from "@/components/skeletons";

const PAGE_SIZE = 10;

type Tab = { key: string; label: string; kind: DeadlineKind; view: DeadlineView };

const TABS: Tab[] = [
  { key: "overdue", label: "Overdue", kind: "dated", view: "overdue" },
  { key: "next_7", label: "Next 7 days", kind: "dated", view: "next_7" },
  { key: "next_30", label: "Next 30 days", kind: "dated", view: "next_30" },
  { key: "next_90", label: "Next 90 days", kind: "dated", view: "next_90" },
  { key: "later", label: "Later", kind: "dated", view: "later" },
  { key: "all", label: "All dated", kind: "dated", view: "all" },
  { key: "relative", label: "Event-based", kind: "relative", view: "all" },
];

const EMPTY_TEXT: Record<string, string> = {
  overdue: "Nothing is overdue. Well done.",
  next_7: "Nothing is due in the next 7 days.",
  next_30: "Nothing is due in the next 30 days.",
  next_90: "Nothing is due in the next 90 days.",
  later: "No deadlines more than 90 days away.",
  all: "No dated deadlines in your analysed contracts.",
  relative: "No deadlines that depend on an event.",
};

export default function DeadlinesPage() {
  const [tab, setTab] = useState<Tab>(TABS[2]);
  const [includeClosed, setIncludeClosed] = useState(false);
  const [page, setPage] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [data, setData] = useState<DeadlineList | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .listDeadlines({
        view: tab.view,
        kind: tab.kind,
        includeClosed,
        skip: page * PAGE_SIZE,
        limit: PAGE_SIZE,
      })
      .then(
        (result) => {
          if (!active) return;
          setData(result);
          setError(null);
        },
        (err) => {
          if (active) setError(errorMessage(err, "Could not load deadlines."));
        },
      );
    return () => {
      active = false;
    };
  }, [tab, includeClosed, page, reloadKey]);

  function choose(next: Tab) {
    setTab(next);
    setPage(0);
    setData(null);
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  return (
    <>
      <PageHeader
        title="Deadlines"
        description="Obligations with a due date or a triggering event, across all your analysed contracts. Each contract's latest report is used."
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented
          label="Deadline window"
          options={TABS.map((item) => ({
            value: item.key,
            label: item.label,
            count: data?.counts[item.key as keyof DeadlineList["counts"]],
          }))}
          value={tab.key}
          onChange={(key) => choose(TABS.find((item) => item.key === key) ?? TABS[0])}
        />

        <label className="ml-auto flex items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            className="size-4 rounded border-slate-300 accent-navy-600"
            checked={includeClosed}
            onChange={(e) => {
              setIncludeClosed(e.target.checked);
              setPage(0);
            }}
          />
          Show completed and waived
        </label>
      </div>

      <Card>
        <CardHeader
          title={tab.label}
          description={
            data
              ? `${data.total} deadline${data.total === 1 ? "" : "s"}`
              : undefined
          }
        />

        {error ? (
          <div className="p-5">
            <Alert title="Could not load deadlines">{error}</Alert>
          </div>
        ) : !data ? (
          <ListCardSkeleton label="Loading deadlines…" leading />
        ) : data.deadlines.length === 0 ? (
          data.counts.all + data.counts.relative === 0 && !includeClosed ? (
            <EmptyState
              title="No deadlines yet"
              description="Deadlines come from the obligations found when an analysis finishes."
              action={<ButtonLink href="/contracts">Go to contracts</ButtonLink>}
            />
          ) : (
            <EmptyState title={EMPTY_TEXT[tab.key]} />
          )
        ) : (
          <>
            <ul className="divide-y divide-slate-100">
              {data.deadlines.map((item) => (
                <DeadlineRow
                  key={item.obligation_id}
                  item={item}
                  // Counts and windows depend on status: fetch again.
                  onChange={() => setReloadKey((key) => key + 1)}
                />
              ))}
            </ul>

            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-sm text-slate-600">
                <span>
                  Page {page + 1} of {totalPages}
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    disabled={page === 0}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={page + 1 >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>
    </>
  );
}
