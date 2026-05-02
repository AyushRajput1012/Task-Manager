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
          : "text-sm text-foreground/70 hover:text-foreground"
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
    <header className="border-b bg-background/80">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-2.5">
        <div className="flex items-center gap-4">
          <Link href="/" className="font-semibold">
            Task Manager
          </Link>
          {isAuthenticated ? (
            <nav className="flex items-center gap-4">
              <NavLink href="/dashboard">Dashboard</NavLink>
              <NavLink href="/projects">Projects</NavLink>
              <NavLink href="/tasks">Tasks</NavLink>
              {role === "Admin" ? <NavLink href="/users">Users</NavLink> : null}
              <NavLink href="/api-docs">API Docs</NavLink>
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
                className="rounded-md border px-3 py-1.5 text-sm hover:bg-foreground/5"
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
                className="rounded-md border px-3 py-1.5 text-sm hover:bg-foreground/5"
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="rounded-md border px-3 py-1.5 text-sm hover:bg-foreground/5"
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
