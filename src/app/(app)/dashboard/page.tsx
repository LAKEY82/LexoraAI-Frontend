"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

import { BarList, type BarDatum } from "@/components/bar-list";
import { dueLabel } from "@/components/deadline-row";
import {
  Alert,
  Badge,
  ButtonLink,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  Segmented,
  cx,
} from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import {
  documentTitle,
  fileExtension,
  formatDate,
  humanize,
  riskTone,
  statusTone,
} from "@/lib/format";
import type { Dashboard } from "@/lib/types";
import { DashboardSkeleton } from "@/components/skeletons";

const POLL_MS = 10000;

// Severity is ordered, so one hue from light to dark.
const RISK_ROWS: { key: string; label: string; color: string }[] = [
  { key: "critical", label: "Critical", color: "bg-rose-700" },
  { key: "high", label: "High", color: "bg-rose-500" },
  { key: "moderate", label: "Moderate", color: "bg-rose-300" },
  { key: "low", label: "Low", color: "bg-rose-200" },
  { key: "not_assessed", label: "Not assessed", color: "bg-slate-300" },
];

const STATUS_ROWS: { key: string; label: string; color: string }[] = [
  { key: "pending", label: "Pending", color: "bg-sky-500" },
  { key: "overdue", label: "Overdue", color: "bg-rose-600" },
  { key: "completed", label: "Completed", color: "bg-emerald-500" },
  { key: "waived", label: "Waived", color: "bg-slate-400" },
];

type Panel = "reports" | "risk" | "deadlines";

const plusIcon = "M12 4.5v15m7.5-7.5h-15";

function PlusIcon() {
  return (
    <svg
      className="size-4"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d={plusIcon} />
    </svg>
  );
}

// Headline figure: label, big number, quiet footnote.
function Tile({
  label,
  value,
  hint,
  href,
  alert = false,
}: {
  label: string;
  value: number;
  hint: string;
  href: string;
  alert?: boolean;
}) {
  const flagged = alert && value > 0;
  return (
    <Link
      href={href}
      className="group block rounded-2xl border border-slate-200/80 bg-white px-5 py-5 transition hover:border-navy-200 hover:shadow-sm"
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-700">{label}</p>
        {flagged && (
          <span
            className="size-2 rounded-full bg-brand-500"
            aria-label="Needs attention"
          />
        )}
      </div>
      <p
        className={cx(
          "mt-3 text-[2.75rem] leading-none font-bold tracking-tight tabular-nums",
          flagged ? "text-brand-600" : "text-slate-950",
        )}
      >
        {value}
      </p>
      <p className="mt-4 text-xs text-slate-400 group-hover:text-slate-500">
        {hint}
      </p>
    </Link>
  );
}

// One full-width row: title and subtitle, two facts, a status
// badge and one action. On small screens the parts stack.
function ItemRow({
  title,
  subtitle,
  badge,
  facts,
  href,
  action,
}: {
  title: string;
  subtitle: string;
  badge: ReactNode;
  facts: [string, ReactNode][];
  href: string;
  action: string;
}) {
  return (
    <li className="grid grid-cols-1 items-center gap-x-6 gap-y-3 px-5 py-4 transition hover:bg-slate-50/70 md:grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)_minmax(0,1fr)_8.5rem_9.5rem]">
      <div className="min-w-0">
        <Link
          href={href}
          className="block truncate text-base font-medium text-slate-900 hover:text-navy-500"
        >
          {title}
        </Link>
        <p className="mt-0.5 truncate text-sm text-slate-500">{subtitle}</p>
      </div>

      {facts.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <p className="text-xs text-slate-500">{label}</p>
          <div className="mt-0.5 truncate text-sm font-medium text-slate-900">
            {value}
          </div>
        </div>
      ))}

      <div>{badge}</div>

      <div className="md:text-right">
        <ButtonLink href={href} variant="soft">
          {action}
        </ButtonLink>
      </div>
    </li>
  );
}

function GettingStarted() {
  const steps = [
    ["Upload a contract", "PDF or DOCX, up to 15 MB."],
    ["Extract its text", "One click on the contract page."],
    ["Run an analysis", "Tell Lexita which party you represent."],
  ];
  return (
    <Card>
      <EmptyState
        title="Welcome to Lexita"
        description="Your dashboard fills in once you have analysed a contract. Three steps to get there:"
        action={
          <ButtonLink href="/contracts">
            <PlusIcon />
            Upload a contract
          </ButtonLink>
        }
      />
      <ol className="mx-auto grid max-w-3xl gap-4 px-6 pb-10 sm:grid-cols-3">
        {steps.map(([title, text], index) => (
          <li key={title} className="rounded-2xl bg-slate-50 p-4">
            <span className="grid size-7 place-items-center rounded-full bg-brand-500 text-sm font-semibold text-white">
              {index + 1}
            </span>
            <p className="mt-3 text-sm font-medium text-slate-900">{title}</p>
            <p className="mt-1 text-xs text-slate-500">{text}</p>
          </li>
        ))}
      </ol>
    </Card>
  );
}

function PanelEmpty({ children }: { children: ReactNode }) {
  return (
    <li className="px-6 py-12 text-center text-sm text-slate-500">
      {children}
    </li>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const [panel, setPanel] = useState<Panel>("reports");

  useEffect(() => {
    let active = true;
    api.getDashboard().then(
      (result) => {
        if (!active) return;
        setData(result);
        setError(null);
      },
      (err) => {
        if (active)
          setError(errorMessage(err, "Could not load the dashboard."));
      },
    );
    return () => {
      active = false;
    };
  }, [tick]);

  // Keep figures fresh while an analysis is running.
  const running = (data?.analyses.in_progress ?? 0) > 0;
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setTick((t) => t + 1), POLL_MS);
    return () => clearTimeout(timer);
  }, [running, tick]);

  const header = (
    <PageHeader
      title="Dashboard"
      description={
        user
          ? `Welcome back, ${user.name.split(" ")[0]}. Here is what needs your attention across your contracts.`
          : "What needs your attention across your contracts."
      }
      action={
        <ButtonLink href="/contracts">
          <PlusIcon />
          Upload contract
        </ButtonLink>
      }
    />
  );

  if (error) {
    return (
      <>
        {header}
        <Alert title="Could not load the dashboard">{error}</Alert>
      </>
    );
  }
  if (!data) {
    return (
      <>
        {header}
        <DashboardSkeleton />
      </>
    );
  }
  if (data.contracts.total === 0) {
    return (
      <>
        {header}
        <GettingStarted />
      </>
    );
  }

  const { contracts, analyses, risk, obligations } = data;
  const open =
    (obligations.by_status.pending ?? 0) + (obligations.by_status.overdue ?? 0);
  const highRisk =
    (risk.distribution.critical ?? 0) + (risk.distribution.high ?? 0);

  const riskBars: BarDatum[] = RISK_ROWS.map((row) => ({
    label: row.label,
    value: risk.distribution[row.key] ?? 0,
    color: row.color,
  }));
  const statusBars: BarDatum[] = STATUS_ROWS.map((row) => ({
    label: row.label,
    value: obligations.by_status[row.key] ?? 0,
    color: row.color,
  }));
  const typeEntries = Object.entries(obligations.by_type);
  const typeBars: BarDatum[] = [
    ...typeEntries.slice(0, 6).map(([key, value]) => ({
      label: humanize(key),
      value,
      color: "bg-brand-500",
    })),
    ...(typeEntries.length > 6
      ? [
          {
            label: "Other types",
            value: typeEntries
              .slice(6)
              .reduce((sum, [, value]) => sum + value, 0),
            color: "bg-brand-300",
          },
        ]
      : []),
  ];

  const panels: { value: Panel; label: string; count: number }[] = [
    {
      value: "reports",
      label: "Recent reports",
      count: data.recent_reports.length,
    },
    {
      value: "risk",
      label: "Highest risk",
      count: risk.riskiest_contracts.length,
    },
    {
      value: "deadlines",
      label: "Next deadlines",
      count: data.upcoming_deadlines.length,
    },
  ];
  const viewAll: Record<Panel, string> = {
    reports: "/reports",
    risk: "/reports",
    deadlines: "/deadlines",
  };

  let cards: ReactNode;
  if (panel === "reports") {
    cards =
      data.recent_reports.length === 0 ? (
        <PanelEmpty>
          No reports yet. Run an analysis on a contract to create one.
        </PanelEmpty>
      ) : (
        data.recent_reports.map((report) => (
          <ItemRow
            key={report.analysis_id}
            title={documentTitle(report.contract_filename)}
            subtitle={[
              fileExtension(report.contract_filename),
              report.represented_party_name || report.company_name
                ? `For ${report.represented_party_name || report.company_name}`
                : "Contract analysis",
            ]
              .filter(Boolean)
              .join(" · ")}
            badge={
              <Badge tone={statusTone(report.status)}>
                {humanize(report.status)}
              </Badge>
            }
            facts={[
              [
                "Overall risk",
                report.overall_risk_level ? (
                  <Badge tone={riskTone(report.overall_risk_level)}>
                    {humanize(report.overall_risk_level)}
                  </Badge>
                ) : report.status === "completed" ? (
                  "Not assessed"
                ) : report.status === "failed" ? (
                  "Not completed"
                ) : (
                  `${report.progress.percentage}% done`
                ),
              ],
              ["Date", formatDate(report.completed_at ?? report.created_at)],
            ]}
            href={`/analyses/${report.analysis_id}`}
            action={
              report.status === "completed"
                ? "Open report"
                : report.status === "failed"
                  ? "See what failed"
                  : "View progress"
            }
          />
        ))
      );
  } else if (panel === "risk") {
    cards =
      risk.riskiest_contracts.length === 0 ? (
        <PanelEmpty>No risk ratings yet.</PanelEmpty>
      ) : (
        risk.riskiest_contracts.map((item) => (
          <ItemRow
            key={item.contract_id}
            title={documentTitle(item.contract_filename)}
            subtitle={[
              fileExtension(item.contract_filename),
              "From the latest report",
            ]
              .filter(Boolean)
              .join(" · ")}
            badge={
              <Badge tone={riskTone(item.overall_risk_level)}>
                {humanize(item.overall_risk_level)}
              </Badge>
            }
            facts={[
              ["Risks found", item.total_risks],
              ["Top score", item.highest_risk_score ?? "–"],
            ]}
            href={`/analyses/${item.analysis_id}`}
            action="Open report"
          />
        ))
      );
  } else {
    cards =
      data.upcoming_deadlines.length === 0 ? (
        <PanelEmpty>
          {obligations.relative_deadlines > 0
            ? `No dated deadlines are open. ${obligations.relative_deadlines} depend${obligations.relative_deadlines === 1 ? "s" : ""} on an event instead.`
            : "No dated deadlines are open."}
        </PanelEmpty>
      ) : (
        data.upcoming_deadlines.map((item) => {
          const due = dueLabel(item);
          return (
            <ItemRow
              key={item.obligation_id}
              title={item.title}
              subtitle={documentTitle(item.contract_filename)}
              badge={<Badge tone={due.tone}>{due.text}</Badge>}
              facts={[
                ["Responsible", item.responsible_party],
                [
                  "Due date",
                  item.deadline_date ? formatDate(item.deadline_date) : "–",
                ],
              ]}
              href={`/contracts/${item.contract_id}`}
              action="View contract"
            />
          );
        })
      );
  }

  return (
    <>
      {header}

      {/* What needs attention now */}
      {(obligations.overdue > 0 ||
        highRisk > 0 ||
        analyses.in_progress > 0) && (
        <div className="mb-6 grid gap-3 md:grid-cols-3">
          {obligations.overdue > 0 && (
            <Alert
              title={`${obligations.overdue} obligation${obligations.overdue === 1 ? " is" : "s are"} overdue`}
            >
              <Link href="/deadlines" className="font-medium underline">
                Review overdue deadlines
              </Link>
            </Alert>
          )}
          {highRisk > 0 && (
            <Alert
              tone="warning"
              title={`${highRisk} contract${highRisk === 1 ? " is" : "s are"} high or critical risk`}
            >
              <button
                type="button"
                className="font-medium underline"
                onClick={() => {
                  setPanel("risk");
                  document
                    .getElementById("dashboard-lists")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              >
                Show the highest-risk contracts
              </button>
            </Alert>
          )}
          {analyses.in_progress > 0 && (
            <Alert
              tone="info"
              title={`${analyses.in_progress} analysis${analyses.in_progress === 1 ? " is" : "es are"} running`}
            >
              <Link href="/reports" className="font-medium underline">
                Follow progress in Reports
              </Link>
            </Alert>
          )}
        </div>
      )}

      {/* Headline figures */}
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Tile
          label="Contracts"
          value={contracts.total}
          hint={`${contracts.analysed} analysed · ${contracts.not_analysed} not yet`}
          href="/contracts"
        />
        <Tile
          label="Open obligations"
          value={open}
          hint={`${obligations.total} obligations in total`}
          href="/deadlines"
        />
        <Tile
          label="Overdue"
          value={obligations.overdue}
          hint="Past their due date"
          href="/deadlines"
          alert
        />
        <Tile
          label="Due in 30 days"
          value={obligations.due_next_30}
          hint={`${obligations.due_next_7} within the next 7 days`}
          href="/deadlines"
        />
      </div>

      {contracts.analysed === 0 ? (
        <Card>
          <EmptyState
            title="No analysed contracts yet"
            description={
              contracts.needs_attention > 0
                ? `${contracts.needs_attention} contract${contracts.needs_attention === 1 ? " needs" : "s need"} attention before it can be analysed (scanned PDF or failed extraction).`
                : "Open a contract and run an analysis to see risk and obligation charts here."
            }
            action={<ButtonLink href="/contracts">Go to contracts</ButtonLink>}
          />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card>
            <CardHeader
              title="Contracts by overall risk"
              description={`${risk.total_risks} risks and ${risk.total_conflicts} conflicts across ${contracts.analysed} contract${contracts.analysed === 1 ? "" : "s"}`}
            />
            <div className="px-5 py-4">
              <BarList
                data={riskBars}
                caption="Number of contracts at each overall risk level"
              />
            </div>
          </Card>
          <Card>
            <CardHeader
              title="Obligations by status"
              description={`${obligations.total} obligations`}
            />
            <div className="px-5 py-4">
              <BarList
                data={statusBars}
                caption="Number of obligations in each status"
                emptyText="No obligations found yet."
              />
            </div>
          </Card>
          <Card>
            <CardHeader
              title="Obligations by type"
              description="Most common first"
            />
            <div className="px-5 py-4">
              <BarList
                data={typeBars}
                caption="Number of obligations of each type"
                emptyText="No obligations found yet."
              />
            </div>
          </Card>
        </div>
      )}

      {/* Reports, risky contracts and deadlines as one long list */}
      <section
        id="dashboard-lists"
        className="mt-6 scroll-mt-6 overflow-hidden rounded-3xl border border-slate-200/80 bg-white"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 sm:px-5">
          <Segmented
            label="Dashboard lists"
            options={panels}
            value={panel}
            onChange={setPanel}
          />
          <ButtonLink href={viewAll[panel]} variant="secondary">
            View all
          </ButtonLink>
        </div>
        <ul className="divide-y divide-slate-100">{cards}</ul>
      </section>
    </>
  );
}
