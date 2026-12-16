"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";

import { api, setSessionExpiredHandler, tokens } from "./api";
import type { TokenResponse, User } from "./types";

interface AuthState {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  signInWith: (pair: TokenResponse) => Promise<void>;
  logout: () => Promise<void>;
  logoutEverywhere: () => Promise<void>;
  updateName: (name: string) => Promise<void>;
  changePassword: (current: string, next: string) => Promise<void>;
  setPassword: (next: string) => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Restore the session from stored tokens on first load.
  useEffect(() => {
    let cancelled = false;

    async function restore() {
      if (!tokens.access && !tokens.refresh) {
        setLoading(false);
        return;
      }
      try {
        const me = await api.me();
        if (!cancelled) setUser(me);
      } catch {
        tokens.clear();
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    restore();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setSessionExpiredHandler(() => {
      setUser(null);
      router.replace("/login");
    });
    return () => setSessionExpiredHandler(null);
  }, [router]);

  // Start a session from tokens the server has just issued.
  const signInWith = useCallback(async (pair: TokenResponse) => {
    tokens.set(pair);
    setUser(await api.me());
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      await signInWith(await api.login(email, password));
    },
    [signInWith],
  );

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      await api.register(name, email, password);
      await signInWith(await api.login(email, password));
    },
    [signInWith],
  );

  const logout = useCallback(async () => {
    const refreshToken = tokens.refresh;
    if (refreshToken) {
      // Revoke on the server, but sign out locally even if that fails.
      await api.logout(refreshToken).catch(() => undefined);
    }
    tokens.clear();
    setUser(null);
    router.replace("/login");
  }, [router]);

  // Revokes every session on the server (this one included), then signs
  // out locally. Throws if the server call fails, so the caller can
  // say so instead of pretending other devices were signed out.
  const logoutEverywhere = useCallback(async () => {
    await api.logoutAll();
    tokens.clear();
    setUser(null);
    router.replace("/login");
  }, [router]);

  const updateName = useCallback(async (name: string) => {
    setUser(await api.updateMe(name));
  }, []);

  // The server signs out every other session and returns a new token
  // pair, so this device stays signed in.
  const changePassword = useCallback(async (current: string, next: string) => {
    tokens.set(await api.changePassword(current, next));
  }, []);

  const setPassword = useCallback(async (next: string) => {
    await api.setPassword(next);
    setUser(await api.me());
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      register,
      signInWith,
      logout,
      logoutEverywhere,
      updateName,
      changePassword,
      setPassword,
    }),
    [
      user,
      loading,
      login,
      register,
      signInWith,
      logout,
      logoutEverywhere,
      updateName,
      changePassword,
      setPassword,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}
