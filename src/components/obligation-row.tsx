"use client";

import { useId, useState } from "react";

import { api } from "@/lib/api";
import { formatDate, humanize } from "@/lib/format";
import type { DeadlineItem, ObligationStatus } from "@/lib/types";
import { dueLabel } from "./deadline-row";
import { VerificationBadge } from "./verification-badge";
import { Alert, Quote, cx } from "./ui";

const STATUSES: ObligationStatus[] = [
  "pending",
  "completed",
  "overdue",
  "waived",
];

const STATUS_STYLE: Record<ObligationStatus, string> = {
  pending: "bg-sky-50 text-sky-800 ring-sky-200",
  overdue: "bg-rose-50 text-rose-800 ring-rose-200",
  completed: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  waived: "bg-slate-100 text-slate-700 ring-slate-200",
};

const TONE_TEXT = {
  danger: "text-rose-700",
  warning: "text-amber-700",
  success: "text-emerald-700",
  info: "text-slate-500",
  neutral: "text-slate-500",
} as const;

function sentence(text: string): string {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

/** The deadline column: what is due, then how soon. */
function Deadline({ item }: { item: DeadlineItem }) {
  if (item.deadline_type === "fixed_date" && item.deadline_date) {
    const due = dueLabel(item);
    return (
      <>
        <p className="font-medium text-slate-900">
          {formatDate(item.deadline_date)}
        </p>
        <p className={cx("text-xs", TONE_TEXT[due.tone])}>{due.text}</p>
      </>
    );
  }
  if (item.deadline_expression) {
    return (
      <>
        <p className="font-medium text-slate-900">
          {sentence(item.deadline_expression)}
        </p>
        <p className="text-xs text-slate-500">
          {item.trigger_event ? "After an event" : "No fixed date"}
        </p>
      </>
    );
  }
  return (
    <>
      <p className="text-slate-400">No deadline</p>
      <p className="text-xs text-slate-500">{humanize(item.frequency)}</p>
    </>
  );
}

function Detail({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-sm text-slate-800">{children}</dd>
    </div>
  );
}

export const OBLIGATION_COLUMNS =
  "md:grid-cols-[minmax(0,1fr)_11rem_11rem_8.5rem]";

/** Column titles that sit above a list of rows (wide screens only). */
export function ObligationColumns() {
  return (
    <div
      className={cx(
        "hidden gap-6 border-b border-slate-100 px-5 py-2.5 text-xs font-medium tracking-wide text-slate-500 uppercase md:grid",
        OBLIGATION_COLUMNS,
      )}
    >
      <span className="pl-8">Obligation</span>
      <span>Responsible</span>
      <span>Deadline</span>
      <span>Status</span>
    </div>
  );
}

export function ObligationRow({
  item,
  onChange,
}: {
  item: DeadlineItem;
  onChange: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const detailsId = useId();

  async function changeStatus(status: ObligationStatus) {
    setSaving(true);
    setError(null);
    try {
      await api.updateObligationStatus(item.obligation_id, status);
      onChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update status.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <li className={cx(open && "bg-slate-50/60")}>
      <div
        className={cx(
          "grid gap-x-6 gap-y-3 px-5 py-4 md:items-center",
          OBLIGATION_COLUMNS,
        )}
      >
        {/* Obligation: the whole cell toggles the details. */}
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls={detailsId}
          className="flex min-w-0 items-start gap-3 text-left"
        >
          <svg
            className={cx(
              "mt-0.5 size-5 shrink-0 text-slate-400 transition-transform",
              open && "rotate-90",
            )}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.75}
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m8.25 4.5 7.5 7.5-7.5 7.5"
            />
          </svg>
          <span className="min-w-0">
            <span className="block font-medium text-slate-900">
              {item.title}
            </span>
            <span className="mt-0.5 line-clamp-1 text-xs text-slate-500">
              {humanize(item.obligation_type)}
              {!open && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="inline">
                    {item.description}
                  </span>
                </>
              )}
            </span>
          </span>
        </button>

        <div className="pl-8 text-sm md:pl-0">
          <p className="text-xs text-slate-500 md:hidden">Responsible</p>
          <p
            className="truncate font-medium text-slate-800"
            title={item.responsible_party}
          >
            {item.responsible_party}
          </p>
        </div>

        <div className="pl-8 text-sm md:pl-0">
          <p className="text-xs text-slate-500 md:hidden">Deadline</p>
          <Deadline item={item} />
        </div>

        <div className="pl-8 md:pl-0">
          <select
            aria-label={`Status of ${item.title}`}
            value={item.status}
            disabled={saving}
            onChange={(e) => changeStatus(e.target.value as ObligationStatus)}
            className={cx(
              "w-full cursor-pointer rounded-full border-0 py-1.5 pr-8 pl-3 text-sm font-medium ring-1 ring-inset focus:ring-2 focus:ring-navy-600 focus:outline-none disabled:opacity-60",
              STATUS_STYLE[item.status],
            )}
          >
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {humanize(status)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="px-5 pb-4 pl-13">
          <Alert>{error}</Alert>
        </div>
      )}

      <div id={detailsId} hidden={!open} className="space-y-4 px-5 pb-5 pl-13">
        <p className="text-sm leading-relaxed text-slate-700">
          {item.description}
        </p>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Detail label="How often">
            {humanize(item.frequency)}
            {item.frequency_details ? ` · ${item.frequency_details}` : ""}
          </Detail>
          <Detail label="Triggered by">
            {item.trigger_event || "Not event-based"}
          </Detail>
          <Detail label="Deadline as written">
            {item.deadline_expression || "Not stated"}
          </Detail>
        </dl>
        <Quote
          text={item.source_quote}
          location={item.source_location}
          status={<VerificationBadge status={item.verification?.status} />}
        />
      </div>
    </li>
  );
}
