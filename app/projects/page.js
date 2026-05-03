"use client";

import { useEffect, useMemo, useState } from "react";
import RequireAuth from "@/components/RequireAuth";
import { useAuth } from "@/app/providers";
import { apiRequest, asArray } from "@/lib/api";
import { formatDateTime, getId, getUserLabel } from "@/lib/model";

export default function ProjectsPage() {
  const { token, user } = useAuth();
  const role = user?.role ? String(user.role).toLowerCase() : "";
  const roleLabel = role ? role[0].toUpperCase() + role.slice(1) : "";
  const canCreate = role === "admin";
  const meId = getId(user);

  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [teamMembers, setTeamMembers] = useState([]);
  const [creating, setCreating] = useState(false);

  const userOptions = useMemo(
    () => users.map((u) => ({ id: getId(u), label: getUserLabel(u) || getId(u) })),
    [users]
  );

  const progressByProjectId = useMemo(() => {
    /** @type {Record<string, { total: number; completed: number }>} */
    const map = {};

    for (const t of tasks) {
      const rawProject = t?.projectId;
      const projectId =
        rawProject && typeof rawProject === "object" ? getId(rawProject) : String(rawProject || "");
      if (!projectId) continue;

      if (!map[projectId]) map[projectId] = { total: 0, completed: 0 };
      map[projectId].total += 1;
      if (t?.status === "Completed") map[projectId].completed += 1;
    }

    return map;
  }, [tasks]);

  async function loadProjects() {
    setLoading(true);
    setError("");
    try {
      const [projectData, taskData, userData] = await Promise.all([
        apiRequest("/api/projects", { token }),
        apiRequest("/api/tasks", { token }).catch(() => []),
        apiRequest("/api/users", { token }).catch(() => []),
      ]);

      setProjects(asArray(projectData, ["projects", "data"]));
      setTasks(asArray(taskData, ["tasks", "data"]));
      setUsers(asArray(userData, ["users", "data"]));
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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">Projects</h1>
            <p className="mt-1 text-sm text-foreground/70">
              Create and manage projects.
            </p>
          </div>
          {roleLabel ? (
            <div className="rounded-full border border-pink-100 bg-white/70 px-3 py-1 text-xs text-foreground/70">
              Role: {roleLabel}
            </div>
          ) : null}
        </div>

        {canCreate ? (
          <section className="mt-6 rounded-md border bg-background p-4">
            <h2 className="text-lg font-semibold">Create project</h2>
            <form
              className="mt-3 grid gap-3 sm:grid-cols-2"
              onSubmit={async (e) => {
                e.preventDefault();
                setCreating(true);
                setError("");
                try {
                  const unique = new Set([...(Array.isArray(teamMembers) ? teamMembers : [])]);
                  if (meId) unique.add(meId);
                  const memberList = Array.from(unique).filter(Boolean);

                  await apiRequest("/api/projects", {
                    token,
                    method: "POST",
                    // Add the creator as a team member so tasks can be assigned.
                    body: {
                      name,
                      description,
                      teamMembers: memberList.length > 0 ? memberList : undefined,
                    },
                  });
                  setName("");
                  setDescription("");
                  setTeamMembers([]);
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

              <label className="block sm:col-span-2">
                <div className="text-sm font-medium">Team Members</div>
                <select
                  className="mt-1 w-full rounded-md border px-3 py-2"
                  multiple
                  value={teamMembers}
                  onChange={(e) => {
                    const next = Array.from(e.target.selectedOptions).map((o) => o.value);
                    setTeamMembers(next);
                  }}
                  disabled={userOptions.length === 0}
                >
                  {userOptions.length === 0 ? (
                    <option value="">Users not available</option>
                  ) : (
                    userOptions.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.label}
                      </option>
                    ))
                  )}
                </select>
                <div className="mt-1 text-xs text-foreground/70">
                  Hold Ctrl/Command to select multiple. You are included automatically.
                </div>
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
        ) : (
          <section className="mt-6 rounded-md border border-pink-100 bg-white/70 p-4 text-sm text-foreground/70">
            Project creation is available to admins only. Ask an admin to create
            a project or update your role.
          </section>
        )}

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
                    <th className="px-3 py-2">Progress</th>
                    <th className="px-3 py-2">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {projects.map((p) => (
                    <tr key={getId(p)} className="border-t">
                      <td className="px-3 py-2 font-medium">{p?.name}</td>
                      <td className="px-3 py-2">{p?.description || "—"}</td>
                      <td className="px-3 py-2">
                        {(() => {
                          const id = getId(p);
                          const stats = progressByProjectId[id] || { total: 0, completed: 0 };
                          const percent = stats.total
                            ? Math.round((stats.completed / stats.total) * 100)
                            : 0;
                          return (
                            <div className="flex items-center gap-2">
                              <div className="w-24 overflow-hidden rounded-full border bg-background">
                                <div
                                  className="h-2 bg-foreground"
                                  style={{ width: `${percent}%` }}
                                  aria-label={`Progress ${percent}%`}
                                />
                              </div>
                              <span className="text-xs text-foreground/70">
                                {percent}%
                              </span>
                            </div>
                          );
                        })()}
                      </td>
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
