"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/app/providers";

function NavLink({ href, children }) {
  const pathname = usePathname();
  const active = pathname === href;
  return (
    <Link
      href={href}
      className={
        active
          ? "text-sm font-medium text-foreground"
          : "text-sm text-foreground/70 transition hover:text-foreground"
      }
    >
      {children}
    </Link>
  );
}

export default function NavBar() {
  const router = useRouter();
  const { isAuthenticated, user, logout } = useAuth();
  const role = user?.role;

  return (
    <header className="sticky top-0 z-40 border-b border-pink-100 bg-white/70 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <div className="flex items-center gap-4">
          <Link href="/" className="text-lg font-semibold tracking-tight">
            <span className="font-[var(--font-display)]">Team</span> Task
            Manager
          </Link>
          {isAuthenticated ? (
            <nav className="hidden items-center gap-4 md:flex">
              <NavLink href="/dashboard">Dashboard</NavLink>
              <NavLink href="/projects">Projects</NavLink>
              <NavLink href="/tasks">Tasks</NavLink>
              {role === "Admin" ? <NavLink href="/users">Users</NavLink> : null}
            </nav>
          ) : null}
        </div>

        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <div className="hidden text-sm text-foreground/70 sm:block">
                {user?.name || user?.email}
                {role ? ` • ${role}` : ""}
              </div>
              <button
                className="rounded-full border border-pink-200 px-3 py-1.5 text-sm text-foreground/80 transition hover:border-pink-400 hover:text-foreground"
                onClick={() => {
                  logout();
                  router.push("/login");
                }}
              >
                Logout
              </button>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                href="/login"
                className="rounded-full border border-pink-200 px-3 py-1.5 text-sm text-foreground/80 transition hover:border-pink-400 hover:text-foreground"
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="rounded-full bg-pink-600 px-3 py-1.5 text-sm font-medium text-white shadow-sm shadow-pink-200 transition hover:bg-pink-400"
              >
                Signup
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
