"use client";

import { useEffect, useState } from "react";

import { ListCardSkeleton } from "@/components/skeletons";
import { Alert, Button, Card, CardHeader, PageHeader } from "@/components/ui";
import { api, errorMessage, refreshTokens } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDateTime, parseApiDate } from "@/lib/format";
import type { Session, SessionList } from "@/lib/types";
import { describeDevice, type DeviceKind } from "@/lib/user-agent";

const deviceIcons: Record<DeviceKind, string> = {
  desktop:
    "M9 17.25v1.007a3 3 0 0 1-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0 1 15 18.257V17.25m6-12V15a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 15V5.25m18 0A2.25 2.25 0 0 0 18.75 3H5.25A2.25 2.25 0 0 0 3 5.25m18 0V12a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 12V5.25",
  mobile:
    "M10.5 1.5H8.25A2.25 2.25 0 0 0 6 3.75v16.5a2.25 2.25 0 0 0 2.25 2.25h7.5A2.25 2.25 0 0 0 18 20.25V3.75a2.25 2.25 0 0 0-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18.75h3",
  tablet:
    "M10.5 19.5h3m-6.75 2.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-15a2.25 2.25 0 0 0-2.25-2.25H6.75A2.25 2.25 0 0 0 4.5 4.5v15a2.25 2.25 0 0 0 2.25 2.25Z",
  unknown:
    "M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 5.25h.008v.008H12v-.008Z",
};

function timeAgo(value: string | null, now: number): string {
  if (!value) return "Unknown";
  const seconds = Math.max(0, (now - parseApiDate(value).getTime()) / 1000);
  if (seconds < 90) return "Just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} minutes ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return days === 1 ? "Yesterday" : `${days} days ago`;
  return formatDateTime(value);
}

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-0.5 truncate text-sm text-slate-900">{value}</dd>
    </div>
  );
}

function DeviceRow({
  session,
  now,
  busy,
  onSignOut,
}: {
  session: Session;
  now: number;
  busy: boolean;
  onSignOut: () => void;
}) {
  const [showAgent, setShowAgent] = useState(false);
  const device = describeDevice(session.user_agent);
  const title = session.user_agent
    ? `${device.browser} on ${device.os}`
    : "Unknown device";

  return (
    <li className="px-5 py-5">
      <div className="flex flex-wrap items-start gap-4">
        <span
          className={`grid size-11 shrink-0 place-items-center rounded-xl ${
            session.current
              ? "bg-navy-600 text-white"
              : "bg-slate-100 text-slate-600"
          }`}
          aria-hidden="true"
        >
          <svg
            className="size-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d={deviceIcons[device.kind]}
            />
          </svg>
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-medium text-slate-900">{title}</p>
            {session.current && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200 ring-inset">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                This device
              </span>
            )}
          </div>
          <p className="mt-0.5 text-sm text-slate-500">
            {session.current
              ? "You're using this one now"
              : `Last active ${timeAgo(session.last_used_at, now).toLowerCase()}`}
          </p>

          <dl className="mt-4 grid gap-4 sm:grid-cols-3">
            <Detail
              label="IP address"
              value={
                <span className="font-mono text-[13px]">
                  {session.ip_address ?? "Unknown"}
                </span>
              }
            />
            <Detail
              label="Signed in"
              value={formatDateTime(session.signed_in_at)}
            />
            <Detail
              label="Stays signed in until"
              value={formatDateTime(session.expires_at)}
            />
          </dl>

          {session.user_agent && (
            <div className="mt-3">
              <button
                type="button"
                onClick={() => setShowAgent((value) => !value)}
                aria-expanded={showAgent}
                className="text-xs font-medium text-navy-600 hover:text-navy-500"
              >
                {showAgent ? "Hide browser details" : "Show browser details"}
              </button>
              {showAgent && (
                <p className="mt-2 rounded-xl bg-slate-50 px-3 py-2 font-mono text-xs break-all text-slate-600">
                  {session.user_agent}
                </p>
              )}
            </div>
          )}
        </div>

        <Button
          variant="secondary"
          loading={busy}
          onClick={onSignOut}
          className="shrink-0 sm:w-40"
        >
          {session.current ? "Sign out" : "Sign out device"}
        </Button>
      </div>
    </li>
  );
}

type Confirm = "others" | "everywhere" | null;

export default function DevicesPage() {
  const { logout, logoutEverywhere } = useAuth();
  const [data, setData] = useState<SessionList | null>(null);
  const [now, setNow] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  useEffect(() => {
    let active = true;

    api
      .listSessions()
      .then(async (list) => {
        // A sign-in from before device tracking can't be matched to
        // this browser. Renewing its tokens once gives it an identity.
        if (!list.current_identified && (await refreshTokens())) {
          return api.listSessions();
        }
        return list;
      })
      .then((list) => {
        if (!active) return;
        setData(list);
        setNow(Date.now());
        setError(null);
      })
      .catch((err) => {
        if (active) setError(errorMessage(err, "Could not load your devices."));
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const reload = () => setReloadKey((key) => key + 1);

  async function signOutDevice(session: Session) {
    if (session.current) {
      await logout();
      return;
    }
    setBusyId(session.session_id);
    setNotice(null);
    setError(null);
    try {
      await api.revokeSession(session.session_id);
      const device = describeDevice(session.user_agent);
      setNotice(
        session.user_agent
          ? `Signed out ${device.browser} on ${device.os}.`
          : "Signed out that device.",
      );
      reload();
    } catch (err) {
      setError(errorMessage(err, "Could not sign out that device."));
    } finally {
      setBusyId(null);
    }
  }

  async function confirmAction() {
    setConfirmBusy(true);
    setError(null);
    try {
      if (confirm === "everywhere") {
        await logoutEverywhere();
        return;
      }
      const result = await api.revokeOtherSessions();
      setNotice(
        result.revoked_sessions === 1
          ? "Signed out 1 other device."
          : `Signed out ${result.revoked_sessions} other devices.`,
      );
      setConfirm(null);
      reload();
    } catch (err) {
      setError(errorMessage(err, "Could not sign out those devices."));
    } finally {
      setConfirmBusy(false);
    }
  }

  const sessions = data?.sessions ?? [];
  const others = sessions.filter((session) => !session.current).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Devices"
        description="Every browser and device signed in to your account."
      />

      <div className="max-w-4xl space-y-6">
        {error && <Alert>{error}</Alert>}
        {notice && <Alert tone="success">{notice}</Alert>}

        {!data && !error ? (
          <ListCardSkeleton label="Loading your devices…" rows={2} leading />
        ) : data ? (
          <Card>
            <CardHeader
              title="Signed-in devices"
              description={
                sessions.length === 1
                  ? "Only this device is signed in."
                  : `${sessions.length} devices are signed in. Don't recognise one? Sign it out and change your password.`
              }
            />
            <ul className="divide-y divide-slate-100">
              {sessions.map((session) => (
                <DeviceRow
                  key={session.session_id}
                  session={session}
                  now={now}
                  busy={busyId === session.session_id}
                  onSignOut={() => signOutDevice(session)}
                />
              ))}
            </ul>
          </Card>
        ) : null}

        {data && (
          <Card>
            <CardHeader
              title="Sign out of several devices"
              description="Useful if you signed in on a shared computer or lost a device."
            />
            <div className="divide-y divide-slate-100 px-5">
              <div className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    All other devices
                  </p>
                  <p className="text-sm text-slate-500">
                    Keep this browser signed in and sign out everywhere else.
                  </p>
                </div>
                <Button
                  variant="secondary"
                  disabled={others === 0 || !data.current_identified}
                  onClick={() => setConfirm("others")}
                >
                  Sign out other devices
                </Button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    Everywhere
                  </p>
                  <p className="text-sm text-slate-500">
                    Sign out every device, including this browser.
                  </p>
                </div>
                <Button
                  variant="secondary"
                  onClick={() => setConfirm("everywhere")}
                >
                  Sign out everywhere
                </Button>
              </div>
            </div>

            {confirm && (
              <div className="mx-5 mb-5 rounded-2xl bg-rose-50 p-4 ring-1 ring-rose-200 ring-inset">
                <p className="text-sm font-medium text-rose-800">
                  {confirm === "others"
                    ? `Sign out ${others === 1 ? "1 other device" : `${others} other devices`}?`
                    : "Sign out of every device?"}
                </p>
                <p className="mt-1 text-sm text-rose-700">
                  {confirm === "others"
                    ? "They'll need to sign in again. This browser stays signed in."
                    : "You'll need to sign in again here and everywhere else."}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    variant="danger"
                    loading={confirmBusy}
                    onClick={confirmAction}
                  >
                    {confirm === "others"
                      ? "Yes, sign them out"
                      : "Yes, sign out everywhere"}
                  </Button>
                  <Button
                    variant="ghost"
                    disabled={confirmBusy}
                    onClick={() => setConfirm(null)}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}
