import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { AuthProvider } from "@/lib/auth";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Lexita — Contract Intelligence",
  description:
    "Upload contracts, analyse risks and conflicts, and track obligations.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      // Browser extensions (e.g. Grammarly) add attributes to <html> and
      // <body> before React loads. This silences only those attribute
      // mismatches on these two tags, not on anything inside them.
      suppressHydrationWarning
    >
      <body
        className="flex min-h-full flex-col bg-white text-slate-900"
        suppressHydrationWarning
      >
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
