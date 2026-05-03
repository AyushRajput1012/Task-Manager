"use client";

import { useEffect, useState } from "react";
import RequireAuth from "@/components/RequireAuth";
import { useAuth } from "@/app/providers";
import { apiRequest, asArray } from "@/lib/api";
import { formatDateTime, getId } from "@/lib/model";

export default function UsersPage() {
  const { token, user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const displayName = user?.name || user?.email || "there";

  useEffect(() => {
    let alive = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const data = await apiRequest("/api/users", { token });
        if (!alive) return;
        setUsers(asArray(data, ["users", "data"]));
      } catch (err) {
        if (!alive) return;
        setError(err?.message || "Failed to load users");
      } finally {
        if (alive) setLoading(false);
      }
    }
    if (token) load();
    return () => {
      alive = false;
    };
  }, [token]);

  if (user?.role !== "Admin") {
    return (
      <RequireAuth>
        <main className="mx-auto w-full max-w-5xl px-4 py-8">
          <h1 className="text-2xl font-semibold">Hello {displayName}</h1>
          <p className="mt-2 text-sm text-foreground/70">Admins only.</p>
        </main>
      </RequireAuth>
    );
  }

  return (
    <RequireAuth>
      <main className="mx-auto w-full max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-semibold">Hello {displayName}</h1>
        <p className="mt-1 text-sm text-foreground/70">List of users.</p>

        {loading ? (
          <div className="mt-3 text-sm text-foreground/70">Loading...</div>
        ) : error ? (
          <div className="mt-3 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-400/30 dark:bg-red-500/10 dark:text-red-200">
            {error}
          </div>
        ) : users.length === 0 ? (
          <div className="mt-3 text-sm text-foreground/70">No users.</div>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-md border">
            <table className="w-full text-left text-sm">
              <thead className="bg-foreground/5 text-foreground/70">
                <tr>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2">Email</th>
                  <th className="px-3 py-2">Role</th>
                  <th className="px-3 py-2">Created</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={getId(u)} className="border-t">
                    <td className="px-3 py-2">{u?.name || "—"}</td>
                    <td className="px-3 py-2">{u?.email || "—"}</td>
                    <td className="px-3 py-2">{u?.role || "—"}</td>
                    <td className="px-3 py-2">{formatDateTime(u?.createdAt) || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </RequireAuth>
  );
}
