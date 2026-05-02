"use client";

import { useEffect, useMemo, useState } from "react";
import RequireAuth from "@/components/RequireAuth";
import { useAuth } from "@/app/providers";
import { apiRequest } from "@/lib/api";
import { formatDateTime, getId, getUserLabel, toIsoFromDatetimeLocal } from "@/lib/model";

const STATUSES = ["Pending", "In Progress", "Completed"];

export default function TasksPage() {
  const { token, user } = useAuth();

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("Pending");
  const [assignedTo, setAssignedTo] = useState("");
  const [projectId, setProjectId] = useState("");
  const [deadlineLocal, setDeadlineLocal] = useState("");
  const [creating, setCreating] = useState(false);

  const userId = user?._id || user?.id || "";

  async function loadAll() {
    setLoading(true);
    setError("");
    try {
      const [taskData, projectData, userData] = await Promise.all([
        apiRequest("/api/tasks", { token }),
        apiRequest("/api/projects", { token }),
        apiRequest("/api/users", { token }).catch(() => []),
      ]);

      setTasks(Array.isArray(taskData) ? taskData : []);
      setProjects(Array.isArray(projectData) ? projectData : []);
      setUsers(Array.isArray(userData) ? userData : []);

      // reasonable defaults for create form
      if (!projectId && Array.isArray(projectData) && projectData.length > 0) {
        setProjectId(getId(projectData[0]));
      }
      if (!assignedTo) {
        const fallback =
          (Array.isArray(userData) && userData.find((u) => getId(u) === userId))
            ? userId
            : (Array.isArray(userData) && userData[0] ? getId(userData[0]) : "");
        setAssignedTo(fallback);
      }
    } catch (err) {
      setError(err?.message || "Failed to load tasks");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const projectOptions = useMemo(
    () => projects.map((p) => ({ id: getId(p), label: p?.name || getId(p) })),
    [projects]
  );

  const userOptions = useMemo(
    () => users.map((u) => ({ id: getId(u), label: getUserLabel(u) || getId(u) })),
    [users]
  );

  return (
    <RequireAuth>
      <main className="mx-auto w-full max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-semibold">Tasks</h1>
        <p className="mt-1 text-sm text-foreground/70">
          Create tasks, assign them, and track status.
        </p>

        <section className="mt-6 rounded-md border bg-background p-4">
          <h2 className="text-lg font-semibold">Create task</h2>
          <form
            className="mt-3 grid gap-3 sm:grid-cols-2"
            onSubmit={async (e) => {
              e.preventDefault();
              setCreating(true);
              setError("");
              try {
                const deadline = toIsoFromDatetimeLocal(deadlineLocal);
                await apiRequest("/api/tasks", {
                  token,
                  method: "POST",
                  body: {
                    title,
                    description,
                    status,
                    assignedTo,
                    projectId,
                    deadline,
                  },
                });
                setTitle("");
                setDescription("");
                setStatus("Pending");
                setDeadlineLocal("");
                await loadAll();
              } catch (err) {
                setError(err?.message || "Failed to create task");
              } finally {
                setCreating(false);
              }
            }}
          >
            <label className="block">
              <div className="text-sm font-medium">Title</div>
              <input
                className="mt-1 w-full rounded-md border px-3 py-2"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </label>

            <label className="block">
              <div className="text-sm font-medium">Status</div>
              <select
                className="mt-1 w-full rounded-md border px-3 py-2"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>

            <label className="block sm:col-span-2">
              <div className="text-sm font-medium">Description</div>
              <input
                className="mt-1 w-full rounded-md border px-3 py-2"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>

            <label className="block">
              <div className="text-sm font-medium">Project</div>
              <select
                className="mt-1 w-full rounded-md border px-3 py-2"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                required
              >
                {projectOptions.length === 0 ? (
                  <option value="">No projects yet</option>
                ) : (
                  projectOptions.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))
                )}
              </select>
            </label>

            <label className="block">
              <div className="text-sm font-medium">Assigned To</div>
              <select
                className="mt-1 w-full rounded-md border px-3 py-2"
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                required
              >
                {userOptions.length === 0 ? (
                  <option value={userId || ""}>
                    {user?.name || user?.email || "Me"}
                  </option>
                ) : (
                  userOptions.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.label}
                    </option>
                  ))
                )}
              </select>
              <div className="mt-1 text-xs text-foreground/70">
                If users can’t be loaded, it defaults to you.
              </div>
            </label>

            <label className="block sm:col-span-2">
              <div className="text-sm font-medium">Deadline</div>
              <input
                className="mt-1 w-full rounded-md border px-3 py-2"
                value={deadlineLocal}
                onChange={(e) => setDeadlineLocal(e.target.value)}
                type="datetime-local"
                required
              />
            </label>

            <div className="sm:col-span-2">
              <button
                className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background disabled:opacity-50"
                type="submit"
                disabled={creating || projectOptions.length === 0}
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
          <h2 className="text-lg font-semibold">All tasks</h2>
          {loading ? (
            <div className="mt-3 text-sm text-foreground/70">Loading...</div>
          ) : tasks.length === 0 ? (
            <div className="mt-3 text-sm text-foreground/70">No tasks yet.</div>
          ) : (
            <div className="mt-3 overflow-x-auto rounded-md border">
              <table className="w-full text-left text-sm">
                <thead className="bg-foreground/5 text-foreground/70">
                  <tr>
                    <th className="px-3 py-2">Title</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Assigned</th>
                    <th className="px-3 py-2">Project</th>
                    <th className="px-3 py-2">Deadline</th>
                    <th className="px-3 py-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.map((t) => (
                    <TaskRow
                      key={getId(t)}
                      task={t}
                      token={token}
                      onChanged={loadAll}
                    />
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

function TaskRow({ task, token, onChanged }) {
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(task?.status || "Pending");

  const assignedLabel =
    typeof task?.assignedTo === "object"
      ? getUserLabel(task.assignedTo)
      : task?.assignedTo;

  const projectLabel =
    typeof task?.projectId === "object" ? task?.projectId?.name : task?.projectId;

  return (
    <tr className="border-t">
      <td className="px-3 py-2 font-medium">{task?.title}</td>
      <td className="px-3 py-2">
        <select
          className="rounded-md border px-2 py-1"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          disabled={saving}
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </td>
      <td className="px-3 py-2">{assignedLabel || "—"}</td>
      <td className="px-3 py-2">{projectLabel || "—"}</td>
      <td className="px-3 py-2">{formatDateTime(task?.deadline) || "—"}</td>
      <td className="px-3 py-2">
        <div className="flex items-center gap-2">
          <button
            className="rounded-md border px-2 py-1 text-xs hover:bg-muted disabled:opacity-50"
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              try {
                await apiRequest(`/api/tasks/${getId(task)}`, {
                  token,
                  method: "PUT",
                  body: { status },
                });
                await onChanged();
              } finally {
                setSaving(false);
              }
            }}
          >
            Save
          </button>
          <button
            className="rounded-md border px-2 py-1 text-xs hover:bg-muted disabled:opacity-50"
            disabled={saving}
            onClick={async () => {
              if (!confirm("Delete this task?")) return;
              setSaving(true);
              try {
                await apiRequest(`/api/tasks/${getId(task)}`, {
                  token,
                  method: "DELETE",
                });
                await onChanged();
              } finally {
                setSaving(false);
              }
            }}
          >
            Delete
          </button>
        </div>
      </td>
    </tr>
  );
}
