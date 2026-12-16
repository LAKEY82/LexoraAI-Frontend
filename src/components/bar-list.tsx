import Link from "next/link";

import { cx } from "./ui";

export interface BarDatum {
  label: string;
  value: number;
  // Tailwind background class for the bar.
  color: string;
  href?: string;
}

// Horizontal bars, one per row, each labelled with its name and value,
// so the colour is never the only way to tell rows apart. Hovering a
// row shows its share of the total.
export function BarList({
  data,
  emptyText = "No data yet.",
  caption,
}: {
  data: BarDatum[];
  emptyText?: string;
  caption: string;
}) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const max = Math.max(1, ...data.map((item) => item.value));

  if (total === 0) {
    return <p className="px-5 py-8 text-center text-sm text-slate-500">{emptyText}</p>;
  }

  return (
    <table className="w-full table-fixed text-sm">
      <caption className="sr-only">{caption}</caption>
      <colgroup>
        <col className="w-[42%]" />
        <col />
        <col className="w-12" />
      </colgroup>
      <thead className="sr-only">
        <tr>
          <th scope="col">Category</th>
          <th scope="col">Bar</th>
          <th scope="col">Count and share</th>
        </tr>
      </thead>
      <tbody>
        {data.map((item) => {
          const share = Math.round((item.value / total) * 100);
          const label = item.href ? (
            <Link href={item.href} className="hover:text-navy-600">
              {item.label}
            </Link>
          ) : (
            item.label
          );
          return (
            <tr
              key={item.label}
              title={`${item.label}: ${item.value} (${share}%)`}
              className="group"
            >
              <th
                scope="row"
                className="truncate py-1.5 pr-3 text-left font-normal text-slate-600 group-hover:text-slate-900"
              >
                {label}
              </th>
              <td className="py-1.5" aria-hidden="true">
                <div className="h-2.5 w-full rounded-[4px] bg-slate-100">
                  {item.value > 0 && (
                    <div
                      className={cx("h-full rounded-[4px] transition-opacity group-hover:opacity-80", item.color)}
                      style={{ width: `${Math.max(2, (item.value / max) * 100)}%` }}
                    />
                  )}
                </div>
              </td>
              <td className="py-1.5 pl-3 text-right font-medium text-slate-900 tabular-nums">
                {item.value}
                <span className="sr-only"> ({share}%)</span>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
