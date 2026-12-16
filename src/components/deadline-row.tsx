"use client";

import Link from "next/link";
import { useState } from "react";

import { api } from "@/lib/api";
import { formatDate, humanize, type Tone } from "@/lib/format";
import type { DeadlineItem, ObligationStatus } from "@/lib/types";
import { VerificationBadge } from "./verification-badge";
import { Alert, Badge, Quote, Select, cx } from "./ui";

const STATUSES: ObligationStatus[] = ["pending", "completed", "overdue", "waived"];

// "3 days overdue", "Due today", "In 6 days".
export function dueLabel(item: DeadlineItem): { text: string; tone: Tone } {
  const days = item.days_remaining;
  const closed = item.status === "completed" || item.status === "waived";

  if (closed) return { text: humanize(item.status), tone: "success" };
  if (days === null) {
    return item.is_overdue
      ? { text: "Marked overdue", tone: "danger" }
      : { text: "Depends on an event", tone: "neutral" };
  }
  if (days < 0) {
    const n = -days;
    return { text: `${n} day${n === 1 ? "" : "s"} overdue`, tone: "danger" };
  }
  if (item.is_overdue) return { text: "Marked overdue", tone: "danger" };
  if (days === 0) return { text: "Due today", tone: "warning" };
  if (days === 1) return { text: "Due tomorrow", tone: "warning" };
  if (days <= 7) return { text: `In ${days} days`, tone: "warning" };
  return { text: `In ${days} days`, tone: "info" };
}

function DateTile({ item }: { item: DeadlineItem }) {
  if (!item.deadline_date) {
    return (
      <div className="grid size-12 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-400">
        <svg className="size-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
        </svg>
      </div>
    );
  }
  const [year, month, day] = item.deadline_date.slice(0, 10).split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return (
    <div
      className={cx(
        "flex size-12 shrink-0 flex-col items-center justify-center rounded-lg leading-none",
        item.is_overdue ? "bg-rose-50 text-rose-700" : "bg-navy-50 text-navy-700",
      )}
    >
      <span className="text-[10px] font-semibold uppercase">
        {date.toLocaleString(undefined, { month: "short" })}
      </span>
      <span className="mt-0.5 text-lg font-semibold">{day}</span>
    </div>
  );
}

// Compact row for the dashboard.
export function DeadlineSummaryRow({ item }: { item: DeadlineItem }) {
  const due = dueLabel(item);
  return (
    <li>
      <Link
        href={`/contracts/${item.contract_id}`}
        className="flex items-center gap-3 px-5 py-3 transition hover:bg-slate-50"
      >
        <DateTile item={item} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-slate-900">{item.title}</p>
          <p className="truncate text-xs text-slate-500">
            {item.contract_filename ?? "Deleted contract"} · {item.responsible_party}
          </p>
        </div>
        <Badge tone={due.tone}>{due.text}</Badge>
      </Link>
    </li>
  );
}

// Full row for the deadlines page, with a status control.
export function DeadlineRow({
  item,
  onChange,
}: {
  item: DeadlineItem;
  onChange: (status: ObligationStatus) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const due = dueLabel(item);

  async function changeStatus(status: ObligationStatus) {
    setSaving(true);
    setError(null);
    try {
      await api.updateObligationStatus(item.obligation_id, status);
      onChange(status);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update status.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <li className="px-5 py-4">
      <div className="flex flex-wrap items-start gap-4">
        <DateTile item={item} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium text-slate-900">{item.title}</p>
            <Badge tone={due.tone}>{due.text}</Badge>
            <Badge>{humanize(item.obligation_type)}</Badge>
          </div>
          <p className="mt-1 text-sm text-slate-600">{item.description}</p>
          <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1 text-xs sm:grid-cols-3">
            <div>
              <dt className="text-slate-500">Contract</dt>
              <dd className="truncate font-medium">
                <Link
                  href={`/contracts/${item.contract_id}`}
                  className="text-navy-600 hover:text-navy-500"
                >
                  {item.contract_filename ?? "Deleted contract"}
                </Link>
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Responsible</dt>
              <dd className="font-medium text-slate-800">{item.responsible_party}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Deadline</dt>
              <dd className="font-medium text-slate-800">
                {item.deadline_date
                  ? formatDate(item.deadline_date)
                  : (item.deadline_expression ?? "Not stated")}
                {item.deadline_date && item.deadline_expression
                  ? ` · ${item.deadline_expression}`
                  : ""}
              </dd>
            </div>
          </dl>
        </div>
        <Select
          aria-label="Obligation status"
          className="w-36"
          value={item.status}
          disabled={saving}
          onChange={(e) => changeStatus(e.target.value as ObligationStatus)}
        >
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {humanize(status)}
            </option>
          ))}
        </Select>
      </div>

      {error && (
        <div className="mt-3">
          <Alert>{error}</Alert>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="mt-3 text-xs font-medium text-navy-600 hover:text-navy-500"
      >
        {open ? "Hide source" : "Show source"}
      </button>
      {open && (
        <div className="mt-2 space-y-2">
          {item.trigger_event && (
            <p className="text-xs text-slate-600">
              <span className="font-medium">Triggered by:</span> {item.trigger_event}
            </p>
          )}
          <Quote
            text={item.source_quote}
            location={item.source_location}
            status={<VerificationBadge status={item.verification?.status} />}
          />
        </div>
      )}
    </li>
  );
}
