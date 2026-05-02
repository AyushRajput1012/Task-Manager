"use client";

import { useEffect, useState } from "react";
import RequireAuth from "@/components/RequireAuth";
import { useAuth } from "@/app/providers";
import { apiRequest } from "@/lib/api";
import { formatDateTime, getId } from "@/lib/model";

export default function ProjectsPage() {
  const { token } = useAuth();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  async function loadProjects() {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest("/api/projects", { token });
      setProjects(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err?.message || "Failed to load projects");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) loadProjects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <RequireAuth>
      <main className="mx-auto w-full max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-semibold">Projects</h1>
        <p className="mt-1 text-sm text-foreground/70">Create and manage projects.</p>

        <section className="mt-6 rounded-md border bg-background p-4">
          <h2 className="text-lg font-semibold">Create project</h2>
          <form
            className="mt-3 grid gap-3 sm:grid-cols-2"
            onSubmit={async (e) => {
              e.preventDefault();
              setCreating(true);
              setError("");
              try {
                await apiRequest("/api/projects", {
                  token,
                  method: "POST",
                  body: { name, description },
                });
                setName("");
                setDescription("");
                await loadProjects();
              } catch (err) {
                setError(err?.message || "Failed to create project");
              } finally {
                setCreating(false);
              }
            }}
          >
            <label className="block">
              <div className="text-sm font-medium">Name</div>
              <input
                className="mt-1 w-full rounded-md border px-3 py-2"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </label>
            <label className="block">
              <div className="text-sm font-medium">Description</div>
              <input
                className="mt-1 w-full rounded-md border px-3 py-2"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>

            <div className="sm:col-span-2">
              <button
                className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background disabled:opacity-50"
                type="submit"
                disabled={creating}
              >
                {creating ? "Creating..." : "Create"}
              </button>
            </div>
          </form>

          {error ? (
            <div className="mt-3 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-400/30 dark:bg-red-500/10 dark:text-red-200">
              {error}
            </div>
          ) : null}
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-semibold">All projects</h2>
          {loading ? (
            <div className="mt-3 text-sm text-foreground/70">Loading...</div>
          ) : projects.length === 0 ? (
            <div className="mt-3 text-sm text-foreground/70">No projects yet.</div>
          ) : (
            <div className="mt-3 overflow-x-auto rounded-md border">
              <table className="w-full text-left text-sm">
                <thead className="bg-foreground/5 text-foreground/70">
                  <tr>
                    <th className="px-3 py-2">Name</th>
                    <th className="px-3 py-2">Description</th>
                    <th className="px-3 py-2">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {projects.map((p) => (
                    <tr key={getId(p)} className="border-t">
                      <td className="px-3 py-2 font-medium">{p?.name}</td>
                      <td className="px-3 py-2">{p?.description || "—"}</td>
                      <td className="px-3 py-2">{formatDateTime(p?.createdAt) || "—"}</td>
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
