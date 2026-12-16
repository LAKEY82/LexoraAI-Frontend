"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { useUnseen } from "@/lib/unseen";
import type { UnseenSection } from "@/lib/types";

import { cx } from "./ui";

interface NavItem {
  href: string;
  label: string;
  // URL prefixes that count as this section (an analysis is a report).
  match: string[];
  icon: string;
  // Shows a red count of what is new since the page was last opened.
  unseen?: UnseenSection;
}

const nav: NavItem[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    match: ["/dashboard"],
    icon: "m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25",
  },
  {
    href: "/contracts",
    label: "Contracts",
    match: ["/contracts"],
    icon: "M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z",
  },
  {
    href: "/reports",
    label: "Reports",
    match: ["/reports", "/analyses"],
    unseen: "reports",
    icon: "M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z",
  },
  {
    href: "/risks",
    label: "Risks",
    match: ["/risks"],
    unseen: "risks",
    icon: "M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z",
  },
  {
    href: "/obligations",
    label: "Obligations",
    match: ["/obligations"],
    unseen: "obligations",
    icon: "M9 12.75 11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 0 1-1.043 3.296 3.745 3.745 0 0 1-3.296 1.043A3.745 3.745 0 0 1 12 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 0 1-3.296-1.043 3.745 3.745 0 0 1-1.043-3.296A3.745 3.745 0 0 1 3 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 0 1 1.043-3.296 3.746 3.746 0 0 1 3.296-1.043A3.746 3.746 0 0 1 12 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 0 1 3.296 1.043 3.746 3.746 0 0 1 1.043 3.296A3.745 3.745 0 0 1 21 12Z",
  },
  {
    href: "/deadlines",
    label: "Deadlines",
    match: ["/deadlines"],
    icon: "M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5",
  },
];

type Layout = "sidebar" | "bar";

const base: Record<Layout, string> = {
  sidebar:
    "flex items-center gap-3 rounded-full px-4 py-2.5 text-sm transition",
  bar: "flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-sm transition",
};
// Active item is a filled navy pill, as in the reference design.
const inactive = "text-slate-600 hover:bg-white hover:text-slate-900";
const active = "bg-navy-600 font-medium text-white";

function NewBadge({ count }: { count: number }) {
  return (
    <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-rose-600 px-1.5 text-[11px] leading-none font-semibold text-white">
      {count > 99 ? "99+" : count}
      <span className="sr-only"> new</span>
    </span>
  );
}

function NavItemLink({
  item,
  layout,
  isActive,
}: {
  item: NavItem;
  layout: Layout;
  isActive: boolean;
}) {
  const { counts } = useUnseen();
  const newCount = item.unseen && !isActive ? (counts?.[item.unseen] ?? 0) : 0;

  return (
    <Link
      href={item.href}
      aria-current={isActive ? "page" : undefined}
      className={cx(base[layout], isActive ? active : inactive)}
    >
      <svg
        className="size-5 shrink-0"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.5}
        aria-hidden="true"
      >
        <path strokeLinecap="round" strokeLinejoin="round" d={item.icon} />
      </svg>
      {item.label}
      {newCount > 0 && <NewBadge count={newCount} />}
    </Link>
  );
}

// Only this leaf reads the URL, so the rest of the shell can be
// prerendered. Until it hydrates, the links render unhighlighted.
function ActiveNav({ layout }: { layout: Layout }) {
  const pathname = usePathname();
  return nav.map((item) => (
    <NavItemLink
      key={item.href}
      item={item}
      layout={layout}
      isActive={item.match.some((prefix) => pathname.startsWith(prefix))}
    />
  ));
}

export function NavLinks({ layout = "sidebar" }: { layout?: Layout }) {
  return (
    <nav
      className={cx(
        "flex gap-1",
        layout === "sidebar" ? "flex-col" : "items-center",
      )}
    >
      <Suspense
        fallback={nav.map((item) => (
          <NavItemLink
            key={item.href}
            item={item}
            layout={layout}
            isActive={false}
          />
        ))}
      >
        <ActiveNav layout={layout} />
      </Suspense>
    </nav>
  );
}
