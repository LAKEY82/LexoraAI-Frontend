"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useAuth } from "@/lib/auth";
import { GoogleButton } from "./google-button";
import { Logo, LogoMark } from "./logo";
import { Alert, Button, Card, Field, Input } from "./ui";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const { user, loading, login, register } = useAuth();
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) router.replace("/dashboard");
  }, [loading, user, router]);

  const isRegister = mode === "register";

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (isRegister && name.trim().length < 2) {
      setError("Please enter your name (at least 2 characters).");
      return;
    }
    if (password.length < 8) {
      setError("Passwords are at least 8 characters long.");
      return;
    }

    setSubmitting(true);
    try {
      if (isRegister) {
        await register(name.trim(), email.trim(), password);
      } else {
        await login(email.trim(), password);
      }
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-1">
      {/* Brand panel (large screens) */}
      <aside className="relative hidden w-[44%] flex-col justify-between overflow-hidden bg-navy-700 p-12 text-white lg:flex">
        <div
          className="pointer-events-none absolute -right-24 -bottom-24 size-[28rem] rounded-full border-[40px] border-white/[0.03]"
          aria-hidden="true"
        />
        <div className="flex items-center gap-3">
          <LogoMark className="size-11" />
          <span className="text-xl font-bold tracking-[0.14em] uppercase">
            Lexita
          </span>
        </div>
        <div className="relative max-w-md">
          <p className="text-3xl leading-tight font-medium tracking-tight">
            Know what every contract asks of you{" "}
            <span className="text-brand-400">before it costs you.</span>
          </p>
          <ul className="mt-8 space-y-3 text-sm text-navy-200">
            {[
              "Risks scored and backed by quotes from the contract",
              "Clauses that contradict each other, side by side",
              "Every obligation and deadline in one calendar",
            ].map((line) => (
              <li key={line} className="flex items-start gap-3">
                <span
                  className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-500"
                  aria-hidden="true"
                />
                {line}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-navy-300">
          Contract intelligence for growing businesses
        </p>
      </aside>

      <div className="flex flex-1 items-center justify-center bg-slate-50 px-4 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex flex-col items-center text-center">
            <Logo className="lg:hidden" />
            <h1 className="mt-6 text-2xl font-medium tracking-tight lg:mt-0">
              {isRegister ? "Create your account" : "Sign in to Lexita"}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {isRegister
                ? "Analyse contracts, risks and obligations in one place."
                : "Welcome back. Pick up where you left off."}
            </p>
          </div>

          <Card className="space-y-4 p-6">
            {error && <Alert>{error}</Alert>}

            <GoogleButton onError={setError} />

            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span className="h-px flex-1 bg-slate-200" />
              or use your email
              <span className="h-px flex-1 bg-slate-200" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {isRegister && (
                <Field label="Full name">
                  <Input
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </Field>
              )}

              <Field label="Email">
                <Input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </Field>

              <Field
                label="Password"
                hint={isRegister ? "At least 8 characters." : undefined}
              >
                <Input
                  type="password"
                  autoComplete={
                    isRegister ? "new-password" : "current-password"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </Field>

              <Button type="submit" className="w-full" loading={submitting}>
                {isRegister ? "Create account" : "Sign in"}
              </Button>
            </form>
          </Card>

          <p className="mt-6 text-center text-sm text-slate-500">
            {isRegister ? "Already have an account? " : "New to Lexita? "}
            <Link
              href={isRegister ? "/login" : "/register"}
              className="font-medium text-navy-600 hover:text-navy-500"
            >
              {isRegister ? "Sign in" : "Create an account"}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
