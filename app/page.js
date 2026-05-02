"use client";

import Link from "next/link";
import { useAuth } from "@/app/providers";

export default function Home() {
  const { loading, isAuthenticated } = useAuth();

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-16">
      <div className="max-w-xl">
        <h1 className="text-4xl font-semibold tracking-tight">Task Manager</h1>
        <p className="mt-3 text-sm text-foreground/70">
          Projects, tasks, and progress tracking.
        </p>

        <div className="mt-7 flex flex-wrap gap-3">
        {loading ? null : isAuthenticated ? (
          <Link
            href="/dashboard"
            className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background"
          >
            Go to dashboard
          </Link>
        ) : (
          <>
            <Link
              href="/login"
              className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background"
            >
              Login
            </Link>
            <Link
              href="/signup"
              className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-foreground/5"
            >
              Signup
            </Link>
          </>
        )}
        <Link
          href="/api-docs"
          className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-foreground/5"
        >
          API Docs
        </Link>
        </div>
      </div>
    </main>
  );
}
