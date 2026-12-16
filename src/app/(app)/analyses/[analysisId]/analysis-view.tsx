"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { ObligationsPanel } from "@/components/obligations-panel";
import { RiskCard } from "@/components/risk-card";
import {
  Alert,
  Badge,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  ProgressBar,
  Quote,
  Select,
  Spinner,
  Stat,
  cx,
} from "@/components/ui";
import { VerificationBadge } from "@/components/verification-badge";
import { ApiError, api, errorMessage } from "@/lib/api";
import { useUnseen } from "@/lib/unseen";
import {
  formatDateTime,
  humanize,
  isVerified,
  riskTone,
  statusTone,
} from "@/lib/format";
import type {
  AnalysisDetail,
  ReportTabId,
  AnalysisProgress,
  AnalysisResult,
  ConflictReport,
  EvidenceValidationReport,
  RiskRegisterReport,
} from "@/lib/types";
import { AnalysisSkeleton } from "@/components/skeletons";

const STAGES: { id: string; label: string }[] = [
  { id: "contract_verification", label: "Checking the contract" },
  { id: "batch_understanding", label: "Reading each section" },
  { id: "cross_batch_conflict_detection", label: "Comparing sections for conflicts" },
  { id: "understanding_synthesis", label: "Building the full picture" },
  { id: "evidence_validation", label: "Verifying every quote" },
  { id: "risk_scoring", label: "Scoring risks" },
  { id: "obligations_extraction", label: "Extracting obligations" },
];

// ---------- Progress ----------

function ProgressCard({
  progress,
  failed,
}: {
  progress: AnalysisProgress;
  failed: boolean;
}) {
  const activeId = failed ? progress.failed_stage : progress.current_stage;
  const activeIndex = STAGES.findIndex((stage) => stage.id === activeId);

  return (
    <Card>
      <CardHeader
        title={failed ? "Analysis stopped" : "Analysis in progress"}
        description={
          failed
            ? `Failed during: ${progress.stage_label.replace(/^Failed during /, "")}`
            : "This page updates automatically. You can leave and come back."
        }
        action={
          <span className="text-sm font-semibold text-slate-700">
            {progress.percentage}%
          </span>
        }
      />
      <div className="px-5 py-5">
        <ProgressBar value={progress.percentage} tone={failed ? "danger" : "info"} />
        <ol className="mt-6 space-y-3">
          {STAGES.map((stage, index) => {
            const done = activeIndex === -1 ? false : index < activeIndex;
            const active = index === activeIndex;
            return (
              <li key={stage.id} className="flex items-center gap-3 text-sm">
                <span
                  className={cx(
                    "grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold",
                    done && "bg-emerald-100 text-emerald-700",
                    active && !failed && "bg-navy-100 text-navy-700",
                    active && failed && "bg-rose-100 text-rose-700",
                    !done && !active && "bg-slate-100 text-slate-400",
                  )}
                >
                  {done ? "✓" : active && failed ? "!" : active ? (
                    <Spinner className="size-3.5" />
                  ) : (
                    index + 1
                  )}
                </span>
                <span
                  className={cx(
                    done && "text-slate-700",
                    active && "font-medium text-slate-900",
                    !done && !active && "text-slate-400",
                  )}
                >
                  {stage.label}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </Card>
  );
}

// ---------- Overview ----------

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-3 text-sm font-semibold tracking-wide text-slate-500 uppercase">
        {title}
      </h3>
      {children}
    </section>
  );
}

function OverviewTab({ result }: { result: AnalysisResult }) {
  const u = result.understanding;
  const facts: [string, string | null][] = [
    ["Contract type", u.contract_type],
    ["Effective date", u.effective_date],
    ["Expiry date", u.expiry_date],
    ["Governing law", u.governing_law],
    ["Jurisdiction", u.jurisdiction],
    ["You are", `${u.represented_party} (${u.represented_party_role})`],
  ];

  return (
    <div className="space-y-6">
      <Card className="space-y-8 p-6">
        <Section title="Summary">
          <p className="text-sm leading-relaxed text-slate-700">{u.summary}</p>
          {u.overall_explanation && u.overall_explanation !== u.summary && (
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              {u.overall_explanation}
            </p>
          )}
        </Section>

        <dl className="grid gap-4 sm:grid-cols-3">
          {facts.map(([label, value]) => (
            <div key={label} className="rounded-lg bg-slate-50 px-4 py-3">
              <dt className="text-xs text-slate-500">{label}</dt>
              <dd className="mt-0.5 text-sm font-medium text-slate-900">
                {value || "Not stated"}
              </dd>
            </div>
          ))}
        </dl>

        <Section title="Parties">
          <ul className="grid gap-3 sm:grid-cols-2">
            {u.parties.map((party) => (
              <li key={party.name} className="rounded-lg ring-1 ring-slate-200 px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium text-slate-900">{party.name}</p>
                  <Badge>{party.role}</Badge>
                </div>
                <p className="mt-1 text-sm text-slate-600">{party.description}</p>
              </li>
            ))}
          </ul>
        </Section>

        {u.main_responsibilities.length > 0 && (
          <Section title="Your main responsibilities">
            <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
              {u.main_responsibilities.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </Section>
        )}
      </Card>

      {u.important_terms.length > 0 && (
        <Card>
          <CardHeader title="Key terms" description="The commercial terms that matter most." />
          <ul className="divide-y divide-slate-100">
            {u.important_terms.map((term, index) => (
              <li key={`${term.term}-${index}`} className="space-y-2 px-5 py-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-medium text-slate-900">{term.term}</p>
                  <p className="text-sm font-semibold text-navy-700">{term.value}</p>
                </div>
                <p className="text-sm text-slate-600">{term.explanation}</p>
                <Quote text={term.source_quote} location={term.source_location} />
              </li>
            ))}
          </ul>
        </Card>
      )}

      {u.observations.length > 0 && (
        <Card>
          <CardHeader title="Observations" />
          <ul className="divide-y divide-slate-100">
            {u.observations.map((item, index) => (
              <li key={index} className="space-y-2 px-5 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium text-slate-900">{item.observation}</p>
                  <Badge tone={item.importance === "high" ? "danger" : item.importance === "medium" ? "warning" : "neutral"}>
                    {humanize(item.importance)} importance
                  </Badge>
                </div>
                <p className="text-sm text-slate-600">{item.explanation}</p>
                <Quote text={item.source_quote} location={item.source_location} />
              </li>
            ))}
          </ul>
        </Card>
      )}

      {u.missing_information.length > 0 && (
        <Alert tone="warning" title="Information the contract does not state">
          <ul className="list-disc space-y-1 pl-5">
            {u.missing_information.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Alert>
      )}
    </div>
  );
}

// ---------- Risks ----------

function RisksTab({ register }: { register: RiskRegisterReport | null }) {
  if (!register || register.entries.length === 0) {
    return (
      <Card>
        <EmptyState
          title="No risks identified"
          description="The analysis did not find material risks for your party."
        />
      </Card>
    );
  }

  const entries = [...register.entries].sort((a, b) => b.risk_score - a.risk_score);

  return (
    <div className="space-y-4">
      {!register.is_consistent && (
        <Alert tone="warning" title="Some risks need a closer look">
          {register.total_issues} consistency issue
          {register.total_issues === 1 ? "" : "s"} found. They are listed under the
          affected risks.
        </Alert>
      )}
      {entries.map((risk) => (
        <RiskCard key={risk.risk_index} risk={risk} />
      ))}
    </div>
  );
}

// ---------- Conflicts ----------

function ConflictsTab({ report }: { report: ConflictReport | null }) {
  if (!report || report.entries.length === 0) {
    return (
      <Card>
        <EmptyState
          title="No conflicts found"
          description="No clauses in this contract contradict each other."
        />
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {report.entries.map((conflict) => (
        <Card key={conflict.conflict_index}>
          <CardHeader
            title={humanize(conflict.field_name)}
            description={conflict.description}
            action={
              <Badge tone={statusTone(conflict.resolution_status)}>
                {humanize(conflict.resolution_status)}
              </Badge>
            }
          />
          <div className="grid gap-4 px-5 py-4 md:grid-cols-2">
            {conflict.conflicting_values.map((claim, index) => (
              <div key={index} className="space-y-2 rounded-lg ring-1 ring-slate-200 p-4">
                <p className="text-xs font-medium text-slate-500">Version {index + 1}</p>
                <p className="text-base font-semibold text-slate-900">{claim.value}</p>
                <p className="text-sm text-slate-600">{claim.explanation}</p>
                <Quote
                  text={claim.source_quote}
                  location={claim.source_location}
                  status={<VerificationBadge status={claim.evidence_verification?.status} />}
                />
              </div>
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}

// ---------- Evidence ----------

function EvidenceTab({ report }: { report: EvidenceValidationReport }) {
  const [filter, setFilter] = useState("all");
  const items = report.evidence.filter((item) =>
    filter === "all"
      ? true
      : filter === "unverified"
        ? !isVerified(item.status)
        : item.status === filter,
  );

  return (
    <Card>
      <CardHeader
        title="Evidence check"
        description="Every quote the analysis relies on, checked against the original contract text."
        action={
          <Select
            aria-label="Filter evidence"
            className="w-48"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">All ({report.total_evidence})</option>
            <option value="unverified">Unverified ({report.unverified_evidence})</option>
            {Object.entries(report.status_counts)
              .filter(([, count]) => count > 0)
              .map(([status, count]) => (
                <option key={status} value={status}>
                  {humanize(status)} ({count})
                </option>
              ))}
          </Select>
        }
      />
      {items.length === 0 ? (
        <EmptyState title="Nothing to show" description="No evidence matches this filter." />
      ) : (
        <ul className="divide-y divide-slate-100">
          {items.map((item) => (
            <li key={item.path} className="space-y-2 px-5 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-600">
                  {item.path}
                </code>
                <VerificationBadge status={item.status} />
              </div>
              <Quote
                text={item.source_quote}
                location={
                  item.matched_source_locations.length > 0
                    ? `Found at ${item.matched_source_locations.join(", ")}`
                    : item.claimed_source_location
                }
              />
              {item.message && !isVerified(item.status) && (
                <p className="text-xs text-slate-500">{item.message}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

// ---------- Report ----------

type TabId = ReportTabId;

function Report({ analysis, result }: { analysis: AnalysisDetail; result: AnalysisResult }) {
  const [tab, setTab] = useState<TabId>("overview");
  // Tabs opened so far; null on older reports, which show no badges.
  const [seenTabs, setSeenTabs] = useState<string[] | null>(analysis.seen_tabs ?? null);

  function openTab(id: TabId) {
    setTab(id);
    if (seenTabs && !seenTabs.includes(id)) {
      setSeenTabs([...seenTabs, id]);
      api.markReportTabSeen(analysis.analysis_id, id).catch(() => {
        // Not critical: the badge returns on the next visit.
      });
    }
  }
  const register = result.risk_register;
  const conflicts = result.conflict_report;
  const evidence = result.evidence_validation;
  const party = result.party_validation;

  const tabs: { id: TabId; label: string; count?: number }[] = [
    { id: "overview", label: "Overview" },
    { id: "risks", label: "Risks", count: register?.total_risks ?? result.risk_summary.total_risks },
    { id: "conflicts", label: "Conflicts", count: conflicts?.total_conflicts ?? 0 },
    { id: "obligations", label: "Obligations", count: result.obligations_summary?.total_obligations },
    { id: "evidence", label: "Evidence", count: evidence.total_evidence },
  ];

  return (
    <>
      {party && party.status !== "matched" && (
        <div className="mb-6">
          <Alert tone="warning" title="Check the party you represent">
            {party.message}
          </Alert>
        </div>
      )}

      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat
          label="Overall risk"
          value={
            <Badge tone={riskTone(result.risk_summary.overall_risk_level)} className="px-3 py-1 text-base">
              {humanize(result.risk_summary.overall_risk_level)}
            </Badge>
          }
          hint={
            result.risk_summary.highest_risk_score !== null
              ? `Highest score ${result.risk_summary.highest_risk_score} / 25`
              : undefined
          }
        />
        <Stat label="Risks" value={result.risk_summary.total_risks} />
        <Stat
          label="Conflicting clauses"
          value={conflicts?.total_conflicts ?? 0}
          hint={conflicts?.unresolved_conflicts ? `${conflicts.unresolved_conflicts} unresolved` : undefined}
        />
        <Stat
          label="Quotes verified"
          value={`${Math.round(evidence.verification_rate)}%`}
          hint={`${evidence.verified_evidence} of ${evidence.total_evidence}`}
        />
      </div>

      <div className="mb-6 border-b border-slate-200">
        <nav className="-mb-px flex gap-6 overflow-x-auto" aria-label="Report sections">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => openTab(item.id)}
              className={cx(
                "flex items-center gap-2 border-b-2 px-1 pb-3 text-sm font-medium whitespace-nowrap transition",
                tab === item.id
                  ? "border-navy-600 text-navy-700"
                  : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700",
              )}
            >
              {item.label}
              {item.count !== undefined &&
                (seenTabs && !seenTabs.includes(item.id) && item.count > 0 ? (
                  // Not opened yet: the count sits in a red circle.
                  <span className="grid h-5 min-w-5 place-items-center rounded-full bg-rose-600 px-1.5 text-xs leading-none font-semibold text-white">
                    {item.count}
                    <span className="sr-only"> new</span>
                  </span>
                ) : (
                  <span
                    className={cx(
                      "rounded-full px-2 py-0.5 text-xs",
                      tab === item.id ? "bg-navy-100 text-navy-700" : "bg-slate-100 text-slate-600",
                    )}
                  >
                    {item.count}
                  </span>
                ))}
            </button>
          ))}
        </nav>
      </div>

      {tab === "overview" && <OverviewTab result={result} />}
      {tab === "risks" && <RisksTab register={register} />}
      {tab === "conflicts" && <ConflictsTab report={conflicts} />}
      {tab === "obligations" && (
        <ObligationsPanel scope={{ kind: "analysis", id: analysis.analysis_id }} allowReextract />
      )}
      {tab === "evidence" && <EvidenceTab report={evidence} />}
    </>
  );
}

// ---------- Page ----------

export function AnalysisView() {
  const { analysisId } = useParams<{ analysisId: string }>();
  const [analysis, setAnalysis] = useState<AnalysisDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Bumped every few seconds while the analysis runs.
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let active = true;
    api.getAnalysis(analysisId).then(
      (result) => {
        if (!active) return;
        setAnalysis(result);
        setError(null);
      },
      (err) => {
        if (!active) return;
        setError(
          err instanceof ApiError && err.status === 404
            ? "Analysis not found."
            : errorMessage(err, "Could not load the analysis."),
        );
      },
    );
    return () => {
      active = false;
    };
  }, [analysisId, tick]);

  const running = analysis?.status === "queued" || analysis?.status === "processing";

  // When a report finishes here, update the sidebar's "new" counts.
  const { refresh: refreshUnseen } = useUnseen();
  const completed = analysis?.status === "completed";
  useEffect(() => {
    if (completed) refreshUnseen();
  }, [completed, refreshUnseen]);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setTick((t) => t + 1), 3000);
    return () => clearInterval(timer);
  }, [running]);

  if (!analysis) {
    return error ? <Alert title="Something went wrong">{error}</Alert> : <AnalysisSkeleton />;
  }

  const result = analysis.result;
  const title =
    result?.understanding.contract_title || "Contract analysis";

  return (
    <>
      <PageHeader
        eyebrow={
          <Link href={`/contracts/${analysis.contract_id}`} className="hover:text-slate-700">
            ← Back to contract
          </Link>
        }
        title={title}
        description={
          analysis.status === "completed"
            ? `Completed ${formatDateTime(analysis.completed_at)}`
            : `Started ${formatDateTime(analysis.created_at)}`
        }
        action={<Badge tone={statusTone(analysis.status)}>{humanize(analysis.status)}</Badge>}
      />

      {error && (
        <div className="mb-6">
          <Alert tone="warning">{error}</Alert>
        </div>
      )}

      {running && <ProgressCard progress={analysis.progress} failed={false} />}

      {analysis.status === "failed" && (
        <div className="space-y-6">
          <Alert title="The analysis did not finish">
            {analysis.error ?? "An unexpected error occurred."}{" "}
            <Link
              href={`/contracts/${analysis.contract_id}`}
              className="font-medium underline"
            >
              Run it again
            </Link>
            .
          </Alert>
          <ProgressCard progress={analysis.progress} failed />
        </div>
      )}

      {analysis.status === "completed" && result && (
        <Report analysis={analysis} result={result} />
      )}
    </>
  );
}
