"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useAuth } from "@/lib/auth";
import { UnseenProvider } from "@/lib/unseen";
import { Logo } from "./logo";
import { NavLinks } from "./nav-links";
import { ProfileMenu } from "./profile-menu";
import { PageSkeleton } from "./skeletons";

export { Logo };

// Wraps every signed-in page: redirects to /login without a session.
//
// The page ({children}) is always rendered, only hidden until the
// session is confirmed. Next.js needs every page segment in the render
// tree to validate instant navigation; returning a spinner in its place
// drops the page ("Could not validate that a segment ... has instant
// navigation"). Without a session, a page's requests fail locally
// (no token, nothing sent) while the shell redirects to /login.
export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const ready = !loading && user !== null;

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  return (
    <UnseenProvider enabled={ready}>
      <div className="min-h-full lg:pl-72">
        {/* Sidebar (large screens) */}
        <aside className="fixed inset-y-0 left-0 z-20 hidden w-72 flex-col bg-slate-50 px-5 py-6 lg:flex">
          <Link href="/dashboard" aria-label="Lexita home" className="px-2">
            <Logo />
          </Link>

          <div className="mt-8 flex-1 overflow-y-auto">
            <NavLinks layout="sidebar" />
          </div>

          <div className="mt-4 border-t border-slate-200/80 pt-4">
            <ProfileMenu
              name={user?.name}
              email={user?.email}
              ready={ready}
              onSignOut={() => logout()}
            />
          </div>
        </aside>

        {/* Top bar (small screens) */}
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur lg:hidden">
          <div className="flex h-16 items-center gap-3 px-4">
            <Link href="/dashboard" aria-label="Lexita home">
              <Logo />
            </Link>
            <div className="ml-auto">
              <ProfileMenu
                variant="compact"
                name={user?.name}
                email={user?.email}
                ready={ready}
                onSignOut={() => logout()}
              />
            </div>
          </div>
          <div className="overflow-x-auto px-3 pb-3">
            <NavLinks layout="bar" />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-9">
          {!ready && <PageSkeleton />}
          <div hidden={!ready}>{children}</div>
        </main>
      </div>
    </UnseenProvider>
  );
}
