"use client";

import { useState } from "react";

import { Avatar } from "@/components/profile-menu";
import {
  Alert,
  Button,
  Card,
  CardHeader,
  Field,
  Input,
  PageHeader,
} from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { User } from "@/lib/types";

function normaliseName(value: string): string {
  return value.split(/\s+/).filter(Boolean).join(" ");
}

function ProfileCard({ user }: { user: User }) {
  const { updateName } = useAuth();
  const [name, setName] = useState(user.name);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const cleaned = normaliseName(name);
  const nameError =
    cleaned.length < 2
      ? "Enter at least 2 characters."
      : cleaned.length > 100
        ? "Use 100 characters or fewer."
        : null;
  const changed = cleaned !== user.name;

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (nameError || !changed) return;
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      await updateName(cleaned);
      setName(cleaned);
      setSaved(true);
    } catch (err) {
      setError(errorMessage(err, "Could not update your name."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader
        title="Profile"
        description="How your name appears across Lexita."
      />
      <form onSubmit={onSubmit} className="space-y-5 p-5">
        <div className="flex items-center gap-4">
          <Avatar
            name={cleaned || user.name}
            className="size-14 rounded-2xl text-lg"
          />
          <div className="min-w-0">
            <p className="truncate font-medium text-slate-900">
              {cleaned || user.name}
            </p>
            <p className="truncate text-sm text-slate-500">{user.email}</p>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            label="Full name"
            error={changed && nameError ? nameError : null}
          >
            <Input
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setSaved(false);
              }}
              autoComplete="name"
              maxLength={120}
              required
            />
          </Field>
          <Field label="Email" hint="Your sign-in email can't be changed.">
            <Input
              value={user.email}
              readOnly
              disabled
              className="w-full cursor-not-allowed bg-slate-50 text-slate-500"
            />
          </Field>
        </div>

        {error && <Alert>{error}</Alert>}
        {saved && <Alert tone="success">Your name has been updated.</Alert>}

        <div className="flex justify-end gap-2">
          {changed && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setName(user.name);
                setError(null);
              }}
            >
              Cancel
            </Button>
          )}
          <Button
            type="submit"
            loading={saving}
            disabled={!changed || Boolean(nameError)}
          >
            Save changes
          </Button>
        </div>
      </form>
    </Card>
  );
}

export default function ProfilePage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile"
        description="Your name and the email you sign in with."
      />
      <div className="max-w-4xl">
        {/* Keyed by user so the form starts from the loaded name. */}
        {user && <ProfileCard key={user.user_id} user={user} />}
      </div>
    </div>
  );
}
