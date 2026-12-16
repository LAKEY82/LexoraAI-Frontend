"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Logo } from "@/components/logo";
import {
  Alert,
  Button,
  ButtonLink,
  Card,
  Field,
  Input,
  LoadingBlock,
} from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { readGoogleReturn } from "@/lib/google";
import type { GoogleExchange } from "@/lib/types";

// The code works once, and React runs effects twice in development, so
// every run on this page load shares one exchange.
let pending: Promise<GoogleExchange> | null = null;

async function exchange(): Promise<GoogleExchange> {
  const { code, verifier } = readGoogleReturn();
  return api.exchangeGoogleCode(code, verifier);
}

// The backend sends the browser here after Google.
export default function GoogleReturnPage() {
  const { loading, signInWith } = useAuth();
  const router = useRouter();

  const [error, setError] = useState<string | null>(null);
  const [link, setLink] = useState<{ token: string; email: string } | null>(
    null,
  );

  useEffect(() => {
    // Wait until any earlier session has been checked, so that check
    // can't clear the new tokens.
    if (loading) return;
    let active = true;
    pending ??= exchange();
    pending
      .then(async (result) => {
        if (!active) return;
        if (result.status === "signed_in") {
          await signInWith(result.tokens);
          router.replace("/dashboard");
        } else {
          setLink({ token: result.link_token, email: result.email });
        }
      })
      .catch((err) => {
        if (active) setError(errorMessage(err, "Could not sign you in."));
      });
    return () => {
      active = false;
    };
  }, [loading, signInWith, router]);

  return (
    <div className="flex flex-1 items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        {error ? (
          <Card className="space-y-4 p-6">
            <Alert>{error}</Alert>
            <ButtonLink href="/login" className="w-full">
              Back to sign in
            </ButtonLink>
          </Card>
        ) : link ? (
          <LinkForm token={link.token} email={link.email} />
        ) : (
          <LoadingBlock label="Signing you in…" />
        )}
      </div>
    </div>
  );
}

function LinkForm({ token, email }: { token: string; email: string }) {
  const { signInWith } = useAuth();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const result = await api.linkGoogle(token, password);
      if (result.status === "signed_in") {
        await signInWith(result.tokens);
        router.replace("/dashboard");
      }
    } catch (err) {
      setError(errorMessage(err, "Could not connect your Google account."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="p-6">
      <h1 className="text-lg font-medium tracking-tight">
        Connect Google to your account
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        There is already a Lexita account for{" "}
        <span className="font-medium wrap-break-word text-slate-700">
          {email}
        </span>
        . Enter its password once, and next time Google is enough.
      </p>
      <form onSubmit={onSubmit} className="mt-5 space-y-4">
        {error && <Alert>{error}</Alert>}
        {/* Lets password managers pick the right account. */}
        <input
          type="email"
          value={email}
          autoComplete="username"
          readOnly
          hidden
        />
        <Field label="Lexita password">
          <Input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            maxLength={128}
            required
          />
        </Field>
        <Button
          type="submit"
          className="w-full"
          loading={submitting}
          disabled={!password}
        >
          Connect and sign in
        </Button>
        <ButtonLink href="/login" variant="ghost" className="w-full">
          Cancel
        </ButtonLink>
      </form>
    </Card>
  );
}
