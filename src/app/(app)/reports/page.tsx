"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import {
  Alert,
  Badge,
  Button,
  ButtonLink,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  ProgressBar,
  Segmented,
} from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useMarkSectionSeen } from "@/lib/unseen";
import { formatDateTime, humanize, riskTone, statusTone } from "@/lib/format";
import type {
  AnalysisReportItem,
  AnalysisReportList,
  ReportStatusFilter,
} from "@/lib/types";
import { ListCardSkeleton } from "@/components/skeletons";

const PAGE_SIZE = 10;
const POLL_MS = 5000;

const FILTERS: { value: ReportStatusFilter | null; label: string }[] = [
  { value: null, label: "All" },
  { value: "completed", label: "Completed" },
  { value: "in_progress", label: "In progress" },
  { value: "failed", label: "Failed" },
];

function isRunning(report: AnalysisReportItem) {
  return report.status === "queued" || report.status === "processing";
}

function Figure({ label, value }: { label: string; value: number | null }) {
  return (
    <div className="min-w-16">
      <p className="text-base font-semibold text-slate-900 tabular-nums">
        {value ?? "–"}
      </p>
      <p className="text-xs text-slate-500">{label}</p>
    </div>
  );
}

function ReportRow({ report }: { report: AnalysisReportItem }) {
  const name = report.contract_filename ?? "Deleted contract";
  const party = report.represented_party_name || report.company_name;

  return (
    <li>
      <Link
        href={`/analyses/${report.analysis_id}`}
        className="flex flex-col gap-4 px-5 py-4 transition hover:bg-slate-50 md:flex-row md:items-center"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm font-medium text-slate-900">
              {name}
            </p>
            <Badge tone={statusTone(report.status)}>
              {humanize(report.status)}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {party ? <>For {party} · </> : null}
            {formatDateTime(report.completed_at ?? report.created_at)}
          </p>
          {isRunning(report) && (
            <div className="mt-3 max-w-sm">
              <ProgressBar value={report.progress.percentage} />
              <p className="mt-1 text-xs text-slate-500">
                {report.progress.stage_label} · {report.progress.percentage}%
              </p>
            </div>
          )}
          {report.status === "failed" && report.progress.failed_stage && (
            <p className="mt-1 text-xs text-red-600">
              Stopped during {humanize(report.progress.failed_stage)}
            </p>
          )}
        </div>

        {report.status === "completed" && (
          <div className="flex items-center gap-6">
            <div className="min-w-24">
              <Badge tone={riskTone(report.overall_risk_level)}>
                {report.overall_risk_level
                  ? `${humanize(report.overall_risk_level)} risk`
                  : "Risk not assessed"}
              </Badge>
            </div>
            <Figure label="Risks" value={report.total_risks} />
            <Figure label="Conflicts" value={report.total_conflicts} />
            <Figure label="Obligations" value={report.total_obligations} />
          </div>
        )}

        <span className="hidden text-slate-400 md:block" aria-hidden="true">
          →
        </span>
      </Link>
    </li>
  );
}

export default function ReportsPage() {
  useMarkSectionSeen("reports");
  const [filter, setFilter] = useState<ReportStatusFilter | null>(null);
  const [page, setPage] = useState(0);
  const [tick, setTick] = useState(0);
  const [data, setData] = useState<AnalysisReportList | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api.listReports(page * PAGE_SIZE, PAGE_SIZE, filter ?? undefined).then(
      (result) => {
        if (!active) return;
        setData(result);
        setLoadError(null);
      },
      (err) => {
        if (active) setLoadError(errorMessage(err, "Could not load reports."));
      },
    );
    return () => {
      active = false;
    };
  }, [filter, page, tick]);

  // Refresh while any report on screen is still running.
  const anyRunning = data?.reports.some(isRunning) ?? false;
  useEffect(() => {
    if (!anyRunning) return;
    const timer = setTimeout(() => setTick((t) => t + 1), POLL_MS);
    return () => clearTimeout(timer);
  }, [anyRunning, tick]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  function chooseFilter(value: ReportStatusFilter | null) {
    setFilter(value);
    setPage(0);
    setData(null);
  }

  return (
    <>
      <PageHeader
        title="Reports"
        description="Every contract analysis you have run, newest first. Open one to see its risks, conflicts, obligations and evidence."
      />

      <div className="mb-4">
        <Segmented
          label="Filter reports by status"
          options={FILTERS.map((item) => ({
            value: item.value ?? "all",
            label: item.label,
          }))}
          value={filter ?? "all"}
          onChange={(value) =>
            chooseFilter(value === "all" ? null : (value as ReportStatusFilter))
          }
        />
      </div>

      <Card>
        <CardHeader
          title="Analysis reports"
          description={data ? `${data.total} in total` : undefined}
        />

        {loadError ? (
          <div className="p-5">
            <Alert title="Could not load reports">{loadError}</Alert>
          </div>
        ) : !data ? (
          <ListCardSkeleton label="Loading reports…" columns={3} />
        ) : data.reports.length === 0 ? (
          filter ? (
            <EmptyState
              title="No reports match this filter"
              description="Choose another filter to see the rest."
            />
          ) : (
            <EmptyState
              title="No reports yet"
              description="Open a contract, extract its text and run an analysis. Its report will appear here."
              action={
                <ButtonLink href="/contracts">Go to contracts</ButtonLink>
              }
            />
          )
        ) : (
          <>
            <ul className="divide-y divide-slate-100">
              {data.reports.map((report) => (
                <ReportRow key={report.analysis_id} report={report} />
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
