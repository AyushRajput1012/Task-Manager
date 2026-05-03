"use client";

import { useEffect, useMemo, useState } from "react";
import RequireAuth from "@/components/RequireAuth";
import { useAuth } from "@/app/providers";
import { apiRequest, asArray } from "@/lib/api";
import { isOverdue } from "@/lib/model";

export default function DashboardPage() {
  const { token } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const data = await apiRequest("/api/tasks", { token });
        if (!alive) return;
        setTasks(asArray(data, ["tasks", "data"]));
      } catch (err) {
        if (!alive) return;
        setError(err?.message || "Failed to load tasks");
      } finally {
        if (alive) setLoading(false);
      }
    }
    if (token) load();
    return () => {
      alive = false;
    };
  }, [token]);

  const stats = useMemo(() => {
    const byStatus = { Pending: 0, "In Progress": 0, Completed: 0 };
    let overdue = 0;
    for (const t of tasks) {
      if (t?.status && byStatus[t.status] !== undefined) byStatus[t.status] += 1;
      if (isOverdue(t)) overdue += 1;
    }
    return { total: tasks.length, ...byStatus, overdue };
  }, [tasks]);

  return (
    <RequireAuth>
      <main className="mx-auto w-full max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="mt-1 text-sm text-foreground/70">
          Overview of your tasks and progress.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <StatCard label="Total" value={stats.total} />
          <StatCard label="Pending" value={stats.Pending} />
          <StatCard label="In Progress" value={stats["In Progress"]} />
          <StatCard label="Completed" value={stats.Completed} />
          <StatCard label="Overdue" value={stats.overdue} />
        </div>

        <section className="mt-8">
          <h2 className="text-lg font-semibold">Recent tasks</h2>
          {loading ? (
            <div className="mt-3 text-sm text-foreground/70">Loading...</div>
          ) : error ? (
            <div className="mt-3 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-400/30 dark:bg-red-500/10 dark:text-red-200">
              {error}
            </div>
          ) : tasks.length === 0 ? (
            <div className="mt-3 text-sm text-foreground/70">No tasks yet.</div>
          ) : (
            <div className="mt-3 overflow-x-auto rounded-md border">
              <table className="w-full text-left text-sm">
                <thead className="bg-foreground/5 text-foreground/70">
                  <tr>
                    <th className="px-3 py-2">Title</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Overdue</th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.slice(0, 8).map((t) => (
                    <tr key={t?._id || t?.id} className="border-t">
                      <td className="px-3 py-2">{t?.title}</td>
                      <td className="px-3 py-2">{t?.status}</td>
                      <td className="px-3 py-2">{isOverdue(t) ? "Yes" : "No"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </RequireAuth>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="rounded-md border bg-background px-3 py-3">
      <div className="text-xs text-foreground/70">{label}</div>
      <div className="mt-1 text-xl font-semibold">{value}</div>
    </div>
  );
}
