"use client";

import { useEffect, useState } from "react";

import {
  ContractGroupHeader,
  groupByContract,
} from "@/components/contract-group";
import { Pager } from "@/components/pager";
import { RiskCard } from "@/components/risk-card";
import { ListCardSkeleton } from "@/components/skeletons";
import {
  Alert,
  ButtonLink,
  Card,
  EmptyState,
  PageHeader,
  Segmented,
  Select,
} from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useMarkSectionSeen } from "@/lib/unseen";
import type { RiskLevelFilter, RiskList } from "@/lib/types";

const PAGE_SIZE = 20;

const TABS: { value: RiskLevelFilter; label: string }[] = [
  { value: "all", label: "All risks" },
  { value: "critical", label: "Critical" },
  { value: "high", label: "High" },
  { value: "moderate", label: "Moderate" },
  { value: "low", label: "Low" },
];

export default function RisksPage() {
  useMarkSectionSeen("risks");
  const [level, setLevel] = useState<RiskLevelFilter>("all");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<RiskList | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .listRisks({ level, category, skip: page * PAGE_SIZE, limit: PAGE_SIZE })
      .then(
        (result) => {
          if (!active) return;
          setData(result);
          setError(null);
        },
        (err) => {
          if (active) setError(errorMessage(err, "Could not load risks."));
        },
      );
    return () => {
      active = false;
    };
  }, [level, category, page]);

  function chooseLevel(next: RiskLevelFilter) {
    setLevel(next);
    // Categories differ per level, so start each tab unfiltered.
    setCategory("");
    setPage(0);
    setData(null);
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  return (
    <>
      <PageHeader
        title="Risks"
        description="Every risk found in your analysed contracts, contract by contract, highest score first. Each contract's latest report is used."
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented
          label="Risk level"
          options={TABS.map((tab) => ({
            value: tab.value,
            label: tab.label,
            count: data?.counts[tab.value],
          }))}
          value={level}
          onChange={chooseLevel}
        />

        <Select
          aria-label="Filter by category"
          className="ml-auto w-56"
          value={category}
          disabled={!data || data.categories.length === 0}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(0);
          }}
        >
          <option value="">All categories</option>
          {data?.categories.map((item) => (
            <option key={item.name} value={item.name}>
              {item.name} ({item.count})
            </option>
          ))}
        </Select>
      </div>

      {error ? (
        <Alert title="Could not load risks">{error}</Alert>
      ) : !data ? (
        <Card>
          <ListCardSkeleton label="Loading risks…" leading rows={4} />
        </Card>
      ) : data.risks.length === 0 ? (
        <Card>
          {data.counts.all === 0 ? (
            <EmptyState
              title="No risks yet"
              description="Risks appear here once an analysis of one of your contracts finishes."
              action={
                <ButtonLink href="/contracts">Go to contracts</ButtonLink>
              }
            />
          ) : (
            <EmptyState title="No risks match this filter." />
          )}
        </Card>
      ) : (
        <>
          <p className="mb-3 text-sm text-slate-500">
            {data.total} risk{data.total === 1 ? "" : "s"}
          </p>
          <div className="space-y-8">
            {groupByContract(data.risks).map((group) => (
              <section key={group.contractId} aria-label={group.title}>
                <ContractGroupHeader
                  group={group}
                  totals={data.contracts}
                  noun="risk"
                  variant="heading"
                />
                <div className="space-y-3">
                  {group.items.map((risk) => (
                    <RiskCard
                      key={`${risk.analysis_id}-${risk.risk_index}`}
                      risk={risk}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
          {totalPages > 1 && (
            <Card className="mt-4">
              <Pager page={page} totalPages={totalPages} onChange={setPage} />
            </Card>
          )}
        </>
      )}
    </>
  );
}
