"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters =
    parts.length > 1
      ? parts[0][0] + parts[parts.length - 1][0]
      : name.trim().slice(0, 2);
  return letters.toUpperCase();
}

export function Avatar({
  name,
  className = "size-9 rounded-xl text-sm",
}: {
  name?: string;
  className?: string;
}) {
  return (
    <span
      className={`grid shrink-0 place-items-center bg-navy-600 font-semibold text-white ${className}`}
      aria-hidden="true"
    >
      {name ? initials(name) : ""}
    </span>
  );
}

function Icon({ d, className = "size-5" }: { d: string; className?: string }) {
  return (
    <svg
      className={`shrink-0 ${className}`}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d={d} />
    </svg>
  );
}

const icons = {
  user: "M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z",
  cog: "M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28Z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  devices:
    "M9 17.25v1.007a3 3 0 0 1-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0 1 15 18.257V17.25m6-12V15a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 15V5.25m18 0A2.25 2.25 0 0 0 18.75 3H5.25A2.25 2.25 0 0 0 3 5.25m18 0V12a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 12V5.25",
  signOut:
    "M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9",
  chevron: "m8.25 15 3.75-3.75L15.75 15",
};

const itemBase =
  "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm outline-none transition";
const itemClass = `${itemBase} text-slate-700 hover:bg-slate-100 hover:text-slate-900 focus-visible:bg-slate-100 focus-visible:text-slate-900`;
const dangerItemClass = `${itemBase} text-rose-600 hover:bg-rose-50 hover:text-rose-700 focus-visible:bg-rose-50 focus-visible:text-rose-700`;

// The account button with its menu: Profile, Settings, Devices and
// sign out. "sidebar" opens upwards from the bottom of the
// sidebar; "compact" is the avatar-only button in the small-screen bar
// and opens downwards.
export function ProfileMenu({
  name,
  email,
  ready,
  onSignOut,
  variant = "sidebar",
}: {
  name?: string;
  email?: string;
  ready: boolean;
  onSignOut: () => void;
  variant?: "sidebar" | "compact";
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  // Close on a click outside or Escape; focus the first item on open.
  useEffect(() => {
    if (!open) return;

    menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();

    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Arrow keys move between items; Tab leaves the menu and closes it.
  function onMenuKeyDown(event: React.KeyboardEvent) {
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [],
    );
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      items[(index + step + items.length) % items.length]?.focus();
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      items[event.key === "Home" ? 0 : items.length - 1]?.focus();
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  }

  const close = () => setOpen(false);
  const compact = variant === "compact";

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        disabled={!ready}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={compact ? "Account menu" : undefined}
        onClick={() => setOpen((value) => !value)}
        className={
          compact
            ? "rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2 disabled:opacity-60"
            : `flex w-full items-center gap-3 rounded-2xl border bg-white p-2.5 text-left outline-none transition focus-visible:ring-2 focus-visible:ring-navy-600 disabled:cursor-default ${
                open
                  ? "border-slate-300 shadow-sm"
                  : "border-slate-200/80 hover:border-slate-300"
              }`
        }
      >
        <Avatar name={name} />
        {!compact &&
          (name ? (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-slate-900">
                  {name}
                </span>
                <span className="block truncate text-xs text-slate-500">
                  {email}
                </span>
              </span>
              <Icon
                d={icons.chevron}
                className={`size-4 text-slate-400 transition ${open ? "" : "rotate-180"}`}
              />
            </>
          ) : (
            <span className="flex-1 space-y-1.5" aria-hidden="true">
              <span className="block h-3.5 w-24 animate-pulse rounded bg-slate-100" />
              <span className="block h-3 w-32 animate-pulse rounded bg-slate-100" />
            </span>
          ))}
      </button>

      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label="Account"
          onKeyDown={onMenuKeyDown}
          className={`absolute z-30 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lg ${
            compact
              ? "top-full right-0 mt-2 w-64"
              : "bottom-full left-0 mb-2 w-full"
          }`}
        >
          {compact && (
            <div className="border-b border-slate-100 px-3 pt-1.5 pb-2.5">
              <p className="truncate text-sm font-medium text-slate-900">
                {name}
              </p>
              <p className="truncate text-xs text-slate-500">{email}</p>
            </div>
          )}
          <div className={compact ? "pt-1.5" : ""}>
            <Link
              role="menuitem"
              href="/profile"
              onClick={close}
              className={itemClass}
            >
              <Icon d={icons.user} className="size-[1.125rem] text-slate-500" />
              Profile
            </Link>
            <Link
              role="menuitem"
              href="/settings"
              onClick={close}
              className={itemClass}
            >
              <Icon d={icons.cog} className="size-[1.125rem] text-slate-500" />
              Settings
            </Link>
            <Link
              role="menuitem"
              href="/devices"
              onClick={close}
              className={itemClass}
            >
              <Icon
                d={icons.devices}
                className="size-[1.125rem] text-slate-500"
              />
              Devices
            </Link>
          </div>
          <div className="mt-1.5 border-t border-slate-100 pt-1.5">
            <button
              role="menuitem"
              type="button"
              onClick={() => {
                close();
                onSignOut();
              }}
              className={dangerItemClass}
            >
              <Icon d={icons.signOut} className="size-[1.125rem]" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
