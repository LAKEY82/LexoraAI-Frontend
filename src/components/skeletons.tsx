import type { ReactNode } from "react";

import { cx } from "./ui";

// Grey placeholder blocks shaped like the content that is loading.
// The pulse is skipped for people who ask for reduced motion, and
// screen readers hear one "Loading …" message instead of the blocks.

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cx(
        "rounded-lg bg-slate-200/70 motion-safe:animate-pulse",
        className,
      )}
    />
  );
}

function Loading({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

function Panel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cx(
        "rounded-2xl border border-slate-200/80 bg-white",
        className,
      )}
    >
      {children}
    </div>
  );
}

// ---------- Building blocks ----------

export function PageHeaderSkeleton({ action = true }: { action?: boolean }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="space-y-3">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      {action && <Skeleton className="h-10 w-40 rounded-full" />}
    </div>
  );
}

function CardHeaderSkeleton() {
  return (
    <div className="space-y-2 border-b border-slate-100 px-5 py-4">
      <Skeleton className="h-5 w-40" />
      <Skeleton className="h-4 w-24" />
    </div>
  );
}

export function StatTilesSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <Panel key={i} className="px-5 py-5">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="mt-4 h-10 w-16" />
          <Skeleton className="mt-4 h-3 w-36" />
        </Panel>
      ))}
    </div>
  );
}

export function SegmentedSkeleton({ tabs = 4 }: { tabs?: number }) {
  return (
    <div
      className="inline-flex gap-1 rounded-full bg-slate-100 p-1"
      aria-hidden="true"
    >
      {Array.from({ length: tabs }, (_, i) => (
        <Skeleton
          key={i}
          className={cx(
            "h-8 rounded-full",
            i === 0 ? "w-24 bg-white" : "w-20 bg-slate-200/60",
          )}
        />
      ))}
    </div>
  );
}

// Rows of a list: optional leading tile, two lines of text, and a few
// columns on the right (figures, a badge or a button).
export function ListRowsSkeleton({
  rows = 5,
  leading = false,
  columns = 2,
}: {
  rows?: number;
  leading?: boolean;
  columns?: number;
}) {
  return (
    <ul className="divide-y divide-slate-100" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="flex items-center gap-4 px-5 py-4">
          {leading && <Skeleton className="size-12 shrink-0 rounded-lg" />}
          <div className="min-w-0 flex-1 space-y-2">
            {/* Vary widths a little so it reads as text, not a grid. */}
            <Skeleton
              className={cx("h-4", ["w-2/3", "w-1/2", "w-3/5"][i % 3])}
            />
            <Skeleton
              className={cx("h-3", ["w-1/3", "w-2/5", "w-1/4"][i % 3])}
            />
          </div>
          {Array.from({ length: columns }, (_, c) => (
            <div key={c} className="hidden w-20 space-y-2 md:block">
              <Skeleton className="h-3 w-12" />
              <Skeleton className="h-4 w-16" />
            </div>
          ))}
          <Skeleton className="h-9 w-24 shrink-0 rounded-full" />
        </li>
      ))}
    </ul>
  );
}

function BarsSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-4 px-5 py-5">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton
            className={cx(
              "h-2.5 flex-none",
              ["w-2/5", "w-1/4", "w-1/3", "w-1/6", "w-1/5"][i % 5],
            )}
          />
          <Skeleton className="ml-auto h-3.5 w-6" />
        </div>
      ))}
    </div>
  );
}

// ---------- Whole-area skeletons ----------

/** A card holding a list, for list pages while their data loads. */
export function ListCardSkeleton({
  label,
  rows = 5,
  leading = false,
  columns = 2,
}: {
  label: string;
  rows?: number;
  leading?: boolean;
  columns?: number;
}) {
  return (
    <Loading label={label}>
      <ListRowsSkeleton rows={rows} leading={leading} columns={columns} />
    </Loading>
  );
}

export function DashboardSkeleton() {
  return (
    <Loading label="Loading your dashboard…">
      <StatTilesSkeleton />
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {[5, 4, 6].map((rows, i) => (
          <Panel key={i}>
            <CardHeaderSkeleton />
            <BarsSkeleton rows={rows} />
          </Panel>
        ))}
      </div>
      <Panel className="mt-6 overflow-hidden rounded-3xl">
        <div className="flex items-center justify-between border-b border-slate-100 p-4 sm:px-5">
          <SegmentedSkeleton tabs={3} />
          <Skeleton className="h-10 w-24 rounded-full" />
        </div>
        <ListRowsSkeleton rows={4} />
      </Panel>
    </Loading>
  );
}

export function ContractSkeleton() {
  return (
    <Loading label="Loading contract…">
      <div className="mb-8 space-y-3">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-8 w-96 max-w-full" />
      </div>
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <Panel>
            <CardHeaderSkeleton />
            <div className="grid grid-cols-3 gap-4 p-5">
              {[0, 1, 2].map((i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-6 w-12" />
                </div>
              ))}
            </div>
            <div className="space-y-2 px-5 pb-5">
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-11/12" />
              <Skeleton className="h-3 w-4/5" />
            </div>
          </Panel>
          <Panel>
            <CardHeaderSkeleton />
            <div className="space-y-4 p-5">
              {[0, 1].map((i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-10 w-full rounded-xl" />
                </div>
              ))}
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-10 w-36 rounded-full" />
            </div>
          </Panel>
        </div>
        <div className="lg:col-span-2">
          <AnalysesListSkeleton />
        </div>
      </div>
    </Loading>
  );
}

export function AnalysesListSkeleton() {
  return (
    <Panel>
      <CardHeaderSkeleton />
      <ListRowsSkeleton rows={3} columns={0} />
    </Panel>
  );
}

export function AnalysisSkeleton() {
  return (
    <Loading label="Loading analysis…">
      <div className="mb-8 space-y-3">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-8 w-96 max-w-full" />
        <Skeleton className="h-4 w-64" />
      </div>
      <StatTilesSkeleton />
      <div className="mt-6 mb-4">
        <SegmentedSkeleton tabs={5} />
      </div>
      <Panel>
        <CardHeaderSkeleton />
        <div className="space-y-3 p-5">
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-11/12" />
          <Skeleton className="h-3 w-5/6" />
          <Skeleton className="h-3 w-2/3" />
        </div>
        <div className="grid gap-4 border-t border-slate-100 p-5 sm:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-4 w-40" />
            </div>
          ))}
        </div>
      </Panel>
    </Loading>
  );
}

/** Generic page while the session is checked: header and a few cards. */
export function PageSkeleton() {
  return (
    <Loading label="Loading…">
      <PageHeaderSkeleton />
      <StatTilesSkeleton />
      <Panel className="mt-6">
        <CardHeaderSkeleton />
        <ListRowsSkeleton rows={4} />
      </Panel>
    </Loading>
  );
}
