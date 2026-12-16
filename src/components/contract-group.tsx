import Link from "next/link";

import { documentTitle } from "@/lib/format";
import type { ContractGroup } from "@/lib/types";
import { cx } from "./ui";

interface Groupable {
  contract_id: string;
  analysis_id: string;
  contract_filename: string | null;
}

export interface ItemGroup<T> {
  contractId: string;
  analysisId: string;
  title: string;
  items: T[];
}

/** Split a page of items, already sorted contract by contract, into runs. */
export function groupByContract<T extends Groupable>(
  items: T[],
): ItemGroup<T>[] {
  const groups: ItemGroup<T>[] = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (last && last.contractId === item.contract_id) {
      last.items.push(item);
    } else {
      groups.push({
        contractId: item.contract_id,
        analysisId: item.analysis_id,
        title: documentTitle(item.contract_filename) || "Deleted contract",
        items: [item],
      });
    }
  }
  return groups;
}

/** "6 risks", or "Showing 2 of 6 risks" when the contract spans pages. */
function countText(shown: number, total: number, noun: string): string {
  const plural = (n: number) => `${noun}${n === 1 ? "" : "s"}`;
  return shown < total
    ? `Showing ${shown} of ${total} ${plural(total)}`
    : `${total} ${plural(total)}`;
}

export function ContractGroupHeader({
  group,
  totals,
  noun,
  variant = "band",
}: {
  group: ItemGroup<unknown>;
  totals: ContractGroup[];
  noun: string;
  /** "band": a grey strip inside a card. "heading": a heading above cards. */
  variant?: "band" | "heading";
}) {
  const total =
    totals.find((item) => item.contract_id === group.contractId)?.count ??
    group.items.length;

  return (
    <div
      className={cx(
        "flex items-center justify-between gap-3",
        variant === "band"
          ? "border-b border-slate-100 bg-slate-50 px-5 py-2.5"
          : "mb-3 px-1",
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <svg
          className="size-4 shrink-0 text-slate-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.75}
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"
          />
        </svg>
        <h3
          className={cx(
            "truncate font-semibold text-slate-900",
            variant === "band" ? "text-sm" : "text-base",
          )}
        >
          {group.title}
        </h3>
        <span className="shrink-0 text-sm text-slate-500">
          {countText(group.items.length, total, noun)}
        </span>
      </div>
      <Link
        href={`/analyses/${group.analysisId}`}
        className="shrink-0 text-xs font-medium text-navy-600 hover:underline"
      >
        Open report
      </Link>
    </div>
  );
}
