"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { api, errorMessage } from "@/lib/api";
import { formatDate, humanize, statusTone } from "@/lib/format";
import type { Obligation, ObligationList, ObligationStatus } from "@/lib/types";
import { VerificationBadge } from "./verification-badge";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Quote,
  Select,
} from "./ui";
import { ListCardSkeleton } from "./skeletons";

const PAGE_SIZE = 10;
const STATUSES: ObligationStatus[] = [
  "pending",
  "completed",
  "overdue",
  "waived",
];

type Scope = { kind: "contract" | "analysis"; id: string };

function deadlineText(obligation: Obligation): string {
  if (obligation.deadline_type === "fixed_date" && obligation.deadline_date) {
    return formatDate(obligation.deadline_date);
  }
  if (obligation.deadline_expression) return obligation.deadline_expression;
  return "No deadline stated";
}

export function ObligationCard({
  obligation,
  onChange,
  source,
}: {
  obligation: Obligation;
  onChange: (updated: Obligation) => void;
  /** Where it came from, shown above the title on cross-contract lists. */
  source?: { href: string; label: string };
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  async function changeStatus(status: ObligationStatus) {
    setSaving(true);
    setError(null);
    try {
      onChange(
        await api.updateObligationStatus(obligation.obligation_id, status),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update status.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <li className="px-5 py-4">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          {source && (
            <Link
              href={source.href}
              className="mb-1 inline-block text-xs font-medium text-navy-600 hover:text-navy-500"
            >
              {source.label}
            </Link>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium text-slate-900">
              {obligation.title}
            </p>
            <Badge>{humanize(obligation.obligation_type)}</Badge>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            {obligation.description}
          </p>
          <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1 text-xs sm:grid-cols-3">
            <div>
              <dt className="text-slate-500">Responsible</dt>
              <dd className="font-medium text-slate-800">
                {obligation.responsible_party}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Deadline</dt>
              <dd className="font-medium text-slate-800">
                {deadlineText(obligation)}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Frequency</dt>
              <dd className="font-medium text-slate-800">
                {humanize(obligation.frequency)}
                {obligation.frequency_details
                  ? ` · ${obligation.frequency_details}`
                  : ""}
              </dd>
            </div>
          </dl>
        </div>

        <div className="flex items-center gap-2">
          <Select
            aria-label="Obligation status"
            className="w-36"
            value={obligation.status}
            disabled={saving}
            onChange={(e) => changeStatus(e.target.value as ObligationStatus)}
          >
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {humanize(status)}
              </option>
            ))}
          </Select>
          <Badge tone={statusTone(obligation.status)}>
            {humanize(obligation.status)}
          </Badge>
        </div>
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
          {obligation.trigger_event && (
            <p className="text-xs text-slate-600">
              <span className="font-medium">Triggered by:</span>{" "}
              {obligation.trigger_event}
            </p>
          )}
          <Quote
            text={obligation.source_quote}
            location={obligation.source_location}
            status={
              <VerificationBadge status={obligation.verification?.status} />
            }
          />
        </div>
      )}
    </li>
  );
}

export function ObligationsPanel({
  scope,
  allowReextract = false,
  description,
}: {
  scope: Scope;
  allowReextract?: boolean;
  description?: string;
}) {
  const [statusFilter, setStatusFilter] = useState<ObligationStatus | "">("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<ObligationList | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reextracting, setReextracting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Bumped to fetch the current page again.
  const [reloadKey, setReloadKey] = useState(0);
  const reload = () => setReloadKey((key) => key + 1);

  useEffect(() => {
    let active = true;
    const skip = page * PAGE_SIZE;
    const status = statusFilter || undefined;
    const request =
      scope.kind === "contract"
        ? api.listContractObligations(scope.id, skip, PAGE_SIZE, status)
        : api.listAnalysisObligations(scope.id, skip, PAGE_SIZE, status);

    request.then(
      (result) => {
        if (!active) return;
        setData(result);
        setError(null);
      },
      (err) => {
        if (active) setError(errorMessage(err, "Could not load obligations."));
      },
    );
    return () => {
      active = false;
    };
  }, [scope.kind, scope.id, page, statusFilter, reloadKey]);

  async function reextract() {
    setReextracting(true);
    setNotice(null);
    setError(null);
    try {
      const result = await api.reextractObligations(scope.id);
      setNotice(
        `Extraction finished: ${result.total_obligations} obligations found.`,
      );
      setPage(0);
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Extraction failed.");
    } finally {
      setReextracting(false);
    }
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  return (
    <Card>
      <CardHeader
        title="Obligations"
        description={
          description ??
          (data
            ? `${data.total} obligation${data.total === 1 ? "" : "s"}`
            : undefined)
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="Filter by status"
              className="w-40"
              value={statusFilter}
              onChange={(e) => {
                setPage(0);
                setStatusFilter(e.target.value as ObligationStatus | "");
              }}
            >
              <option value="">All statuses</option>
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {humanize(status)}
                </option>
              ))}
            </Select>
            {allowReextract && (
              <Button
                variant="secondary"
                loading={reextracting}
                onClick={reextract}
              >
                {reextracting ? "Extracting…" : "Extract again"}
              </Button>
            )}
          </div>
        }
      />

      {(error || notice) && (
        <div className="px-5 pt-4">
          {error ? (
            <Alert>{error}</Alert>
          ) : (
            <Alert tone="success">{notice}</Alert>
          )}
        </div>
      )}

      {!data && !error ? (
        <ListCardSkeleton label="Loading obligations…" />
      ) : data && data.obligations.length === 0 ? (
        <EmptyState
          title={
            statusFilter
              ? `No ${statusFilter} obligations`
              : "No obligations found"
          }
          description={
            statusFilter
              ? "Try another status filter."
              : "Obligations appear here once an analysis has finished."
          }
        />
      ) : data ? (
        <>
          <ul className="divide-y divide-slate-100">
            {data.obligations.map((obligation) => (
              <ObligationCard
                key={obligation.obligation_id}
                obligation={obligation}
                onChange={(updated) => {
                  // Leave the filtered view if the item no longer matches.
                  if (statusFilter && updated.status !== statusFilter) {
                    reload();
                    return;
                  }
                  setData(
                    (current) =>
                      current && {
                        ...current,
                        obligations: current.obligations.map((item) =>
                          item.obligation_id === updated.obligation_id
                            ? updated
                            : item,
                        ),
                      },
                  );
                }}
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
      ) : null}
    </Card>
  );
}
