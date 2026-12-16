"use client";

import { useEffect, useState } from "react";

import {
  ContractGroupHeader,
  groupByContract,
} from "@/components/contract-group";
import { ObligationColumns, ObligationRow } from "@/components/obligation-row";
import { Pager } from "@/components/pager";
import { ListCardSkeleton } from "@/components/skeletons";
import {
  Alert,
  ButtonLink,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  Segmented,
  Select,
} from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useMarkSectionSeen } from "@/lib/unseen";
import { humanize } from "@/lib/format";
import type { ObligationOverview, ObligationStatusFilter } from "@/lib/types";

const PAGE_SIZE = 20;

const TABS: { value: ObligationStatusFilter; label: string; empty: string }[] = [
  {
    value: "open",
    label: "Open",
    empty: "Nothing open. Every obligation is completed or waived.",
  },
  { value: "pending", label: "Pending", empty: "No pending obligations." },
  { value: "overdue", label: "Overdue", empty: "Nothing is marked overdue." },
  {
    value: "completed",
    label: "Completed",
    empty: "No obligations are marked completed yet.",
  },
  { value: "waived", label: "Waived", empty: "No obligations are waived." },
  { value: "all", label: "All", empty: "No obligations found." },
];

export default function ObligationsPage() {
  useMarkSectionSeen("obligations");
  const [status, setStatus] = useState<ObligationStatusFilter>("open");
  const [type, setType] = useState("");
  const [page, setPage] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [data, setData] = useState<ObligationOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .listAllObligations({
        status,
        type,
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
          if (active)
            setError(errorMessage(err, "Could not load obligations."));
        },
      );
    return () => {
      active = false;
    };
  }, [status, type, page, reloadKey]);

  function chooseStatus(next: ObligationStatusFilter) {
    setStatus(next);
    setType("");
    setPage(0);
    setData(null);
  }

  const tab = TABS.find((item) => item.value === status) ?? TABS[0];
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  return (
    <>
      <PageHeader
        title="Obligations"
        description="What each party has to do, contract by contract, soonest deadline first. Each contract's latest report is used."
        action={
          <ButtonLink href="/deadlines" variant="secondary">
            View deadlines
          </ButtonLink>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented
          label="Obligation status"
          options={TABS.map((item) => ({
            value: item.value,
            label: item.label,
            count: data?.counts[item.value],
          }))}
          value={status}
          onChange={chooseStatus}
        />

        <Select
          aria-label="Filter by type"
          className="ml-auto w-56"
          value={type}
          disabled={!data || data.types.length === 0}
          onChange={(e) => {
            setType(e.target.value);
            setPage(0);
          }}
        >
          <option value="">All types</option>
          {data?.types.map((item) => (
            <option key={item.name} value={item.name}>
              {humanize(item.name)} ({item.count})
            </option>
          ))}
        </Select>
      </div>

      <Card>
        <CardHeader
          title={type ? `${tab.label} · ${humanize(type)}` : tab.label}
          description={
            data
              ? `${data.total} obligation${data.total === 1 ? "" : "s"}`
              : undefined
          }
        />

        {error ? (
          <div className="p-5">
            <Alert title="Could not load obligations">{error}</Alert>
          </div>
        ) : !data ? (
          <ListCardSkeleton label="Loading obligations…" />
        ) : data.obligations.length === 0 ? (
          data.counts.all === 0 ? (
            <EmptyState
              title="No obligations yet"
              description="Obligations are extracted when an analysis of one of your contracts finishes."
              action={
                <ButtonLink href="/contracts">Go to contracts</ButtonLink>
              }
            />
          ) : (
            <EmptyState
              title={type ? "No obligations of this type here." : tab.empty}
            />
          )
        ) : (
          <>
            <ObligationColumns />
            {groupByContract(data.obligations).map((group) => (
              <section key={group.contractId} aria-label={group.title}>
                <ContractGroupHeader
                  group={group}
                  totals={data.contracts}
                  noun="obligation"
                />
                <ul className="divide-y divide-slate-100">
                  {group.items.map((item) => (
                    <ObligationRow
                      key={item.obligation_id}
                      item={item}
                      // A status change moves it between tabs: fetch again.
                      onChange={() => setReloadKey((key) => key + 1)}
                    />
                  ))}
                </ul>
              </section>
            ))}
            <Pager page={page} totalPages={totalPages} onChange={setPage} />
          </>
        )}
      </Card>
    </>
  );
}
