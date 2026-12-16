"use client";

import { useState } from "react";

import {
  Alert,
  Button,
  Card,
  CardHeader,
  Field,
  Input,
  PageHeader,
  Textarea,
} from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import {
  clearSavedContext,
  EMPTY_CONTEXT,
  loadSavedContext,
  saveContext,
} from "@/lib/company-context";
import type { CompanyContext } from "@/lib/types";

const MIN_PASSWORD = 8;
const MAX_PASSWORD = 128;

function PasswordCard() {
  const { user, changePassword, setPassword } = useAuth();
  // Accounts created with Google start without a password.
  const hasPassword = user?.has_password !== false;
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const nextError =
    next.length === 0
      ? null
      : next.length < MIN_PASSWORD
        ? `Use at least ${MIN_PASSWORD} characters.`
        : hasPassword && next === current
          ? "Choose a password different from your current one."
          : null;
  const confirmError =
    confirm.length > 0 && confirm !== next
      ? "The passwords don't match."
      : null;
  const canSubmit =
    (!hasPassword || current.length > 0) &&
    next.length >= MIN_PASSWORD &&
    !nextError &&
    confirm === next;

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!canSubmit) return;
    setSaving(true);
    setError(null);
    setDone(null);
    try {
      if (hasPassword) {
        await changePassword(current, next);
      } else {
        await setPassword(next);
      }
      setCurrent("");
      setNext("");
      setConfirm("");
      setDone(
        hasPassword
          ? "Password changed. Other devices have been signed out."
          : "Password set. You can now also sign in with your email.",
      );
    } catch (err) {
      setError(errorMessage(err, "Could not save your password."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <div id="password" className="scroll-mt-8">
        <CardHeader
          title="Password"
          description={
            hasPassword
              ? "Changing your password signs you out on every other device."
              : "You sign in with Google. Set a password to also sign in with your email."
          }
        />
      </div>
      <form onSubmit={onSubmit} className="space-y-5 p-5">
        <div className="grid gap-5 sm:grid-cols-3">
          {hasPassword && (
            <Field label="Current password">
              <Input
                type="password"
                value={current}
                onChange={(event) => setCurrent(event.target.value)}
                autoComplete="current-password"
                maxLength={MAX_PASSWORD}
                required
              />
            </Field>
          )}
          <Field
            label="New password"
            hint={`At least ${MIN_PASSWORD} characters.`}
            error={nextError}
          >
            <Input
              type="password"
              value={next}
              onChange={(event) => setNext(event.target.value)}
              autoComplete="new-password"
              maxLength={MAX_PASSWORD}
              required
            />
          </Field>
          <Field label="Confirm new password" error={confirmError}>
            <Input
              type="password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              autoComplete="new-password"
              maxLength={MAX_PASSWORD}
              required
            />
          </Field>
        </div>

        {error && <Alert>{error}</Alert>}
        {done && <Alert tone="success">{done}</Alert>}

        <div className="flex justify-end">
          <Button type="submit" loading={saving} disabled={!canSubmit}>
            {hasPassword ? "Update password" : "Set password"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

function AnalysisDefaultsCard() {
  // Reads this browser's saved values; rendered only on the client.
  const [saved, setSaved] = useState<CompanyContext>(loadSavedContext);
  const [form, setForm] = useState<CompanyContext>(saved);
  const [message, setMessage] = useState<string | null>(null);

  const trimmed: CompanyContext = {
    company_name: form.company_name.trim(),
    represented_party_name: form.represented_party_name.trim(),
    business_context: form.business_context.trim(),
  };
  const changed =
    trimmed.company_name !== saved.company_name ||
    trimmed.represented_party_name !== saved.represented_party_name ||
    trimmed.business_context !== saved.business_context;
  const hasSaved = Object.values(saved).some((value) => value !== "");

  function update(key: keyof CompanyContext, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
    setMessage(null);
  }

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!changed) return;
    saveContext(trimmed);
    setSaved(trimmed);
    setForm(trimmed);
    setMessage("Saved. New analyses will start with these details.");
  }

  function onClear() {
    clearSavedContext();
    setSaved({ ...EMPTY_CONTEXT });
    setForm({ ...EMPTY_CONTEXT });
    setMessage("Cleared. New analyses will start with empty details.");
  }

  return (
    <Card>
      <div id="analysis-defaults" className="scroll-mt-8">
        <CardHeader
          title="Analysis defaults"
          description="Pre-filled when you start an analysis, so you don't retype them. Saved in this browser only."
        />
      </div>
      <form onSubmit={onSubmit} className="space-y-5 p-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Your company">
            <Input
              value={form.company_name}
              onChange={(event) => update("company_name", event.target.value)}
              placeholder="ABC Technologies (Pvt) Ltd."
              maxLength={150}
            />
          </Field>
          <Field
            label="Party you usually represent"
            hint="As it usually appears in your contracts."
          >
            <Input
              value={form.represented_party_name}
              onChange={(event) =>
                update("represented_party_name", event.target.value)
              }
              placeholder="ABC Technologies (Pvt) Ltd."
              maxLength={200}
            />
          </Field>
        </div>
        <Field
          label="Business context"
          hint={`What usually matters to you: costs, data, liability, exit rights… (${form.business_context.length}/2000)`}
        >
          <Textarea
            rows={4}
            value={form.business_context}
            onChange={(event) => update("business_context", event.target.value)}
            placeholder="We are usually the customer. Our main concerns are cost control, data protection and our right to terminate…"
            maxLength={2000}
          />
        </Field>

        {message && <Alert tone="success">{message}</Alert>}

        <div className="flex flex-wrap justify-end gap-2">
          {hasSaved && (
            <Button type="button" variant="ghost" onClick={onClear}>
              Clear defaults
            </Button>
          )}
          <Button type="submit" disabled={!changed}>
            Save defaults
          </Button>
        </div>
      </form>
    </Card>
  );
}

export default function SettingsPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Your password and the details new analyses start with."
      />
      <div className="max-w-4xl space-y-6">
        <PasswordCard />
        {/* Client-only: it reads this browser's saved defaults. */}
        {user && <AnalysisDefaultsCard />}
      </div>
    </div>
  );
}
