// Sign in with Google. The backend does the work; this only starts it and
// reads the result from the address it sends the browser back to.
//
// A random "verifier" stays in this tab and only its hash is sent, so the
// one-time code in the return address is useless anywhere else.

import { API_URL } from "./api";

const VERIFIER_KEY = "lexita.google_verifier";

function base64Url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

// Leaves the app: the browser goes to Google through the backend.
export async function startGoogleSignIn(): Promise<void> {
  const verifier = base64Url(crypto.getRandomValues(new Uint8Array(32)));
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(verifier),
  );
  sessionStorage.setItem(VERIFIER_KEY, verifier);
  // The API, not a Next.js page.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(
    `${API_URL}/auth/google/login?challenge=${base64Url(new Uint8Array(digest))}`,
  );
}

const ERRORS: Record<string, string> = {
  cancelled: "Google sign-in was cancelled.",
  expired: "This Google sign-in has expired. Please try again.",
  unavailable:
    "Google sign-in isn't set up yet. Use your email and password instead.",
  unverified:
    "Google hasn't verified this email address. Verify it with Google, then try again.",
  inactive: "This account is unavailable.",
  conflict:
    "The Lexita account with this email is connected to a different Google account.",
};

const FAILED = "Google sign-in didn't work. Please try again.";

export interface GoogleReturn {
  code: string;
  verifier: string;
}

// Reads the result once and removes it from the address bar and history.
// Throws an Error with a message for the user.
export function readGoogleReturn(): GoogleReturn {
  const params = new URLSearchParams(window.location.hash.slice(1));
  const verifier = sessionStorage.getItem(VERIFIER_KEY);
  sessionStorage.removeItem(VERIFIER_KEY);
  window.history.replaceState(null, "", window.location.pathname);

  const error = params.get("error");
  if (error) throw new Error(ERRORS[error] ?? FAILED);

  const code = params.get("code");
  if (!code || !verifier) throw new Error(ERRORS.expired);
  return { code, verifier };
}
