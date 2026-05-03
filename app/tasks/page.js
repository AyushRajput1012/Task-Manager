"use client";

import { useEffect, useMemo, useState } from "react";
import RequireAuth from "@/components/RequireAuth";
import { useAuth } from "@/app/providers";
import { apiRequest, asArray } from "@/lib/api";
import { formatDateTime, getId, getUserLabel, toIsoFromDatetimeLocal } from "@/lib/model";

const STATUSES = ["Pending", "In Progress", "Completed"];

function normalizeStatus(value) {
  const raw = String(value || "").trim();
  if (!raw) return "Pending";
  const lowered = raw.toLowerCase().replace(/\s+/g, "");
  if (lowered === "pending") return "Pending";
  if (lowered === "completed") return "Completed";
  if (lowered === "inprogress" || lowered === "in-progress".replace(/\s+/g, "")) return "In Progress";
  if (lowered === "in_progress") return "In Progress";
  return raw;
}

function backendStatusCandidates(uiStatus) {
  const normalized = normalizeStatus(uiStatus);
  if (normalized === "Pending") return ["Pending", "pending", "PENDING"];
  if (normalized === "Completed") return ["Completed", "completed", "COMPLETED"];
  // Most common mismatches for "In Progress".
  return [
    "In Progress",
    "InProgress",
    "inProgress",
    "IN_PROGRESS",
    "in_progress",
    "In-Progress",
    "in-progress",
  ];
}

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

  const memberIdsByProjectId = useMemo(() => {
    /** @type {Record<string, Set<string>>} */
    const map = {};
    for (const p of projects) {
      const pid = getId(p);
      if (!pid) continue;
      const set = new Set();

      const rawMembers = p?.teamMembers;
      if (Array.isArray(rawMembers)) {
        for (const m of rawMembers) {
          if (m && typeof m === "object") {
            const id = getId(m);
            if (id) set.add(id);
          } else if (m) {
            set.add(String(m));
          }
        }
      }

      // Many backends implicitly treat createdBy as a team member.
      if (p?.createdBy && typeof p.createdBy === "object") {
        const id = getId(p.createdBy);
        if (id) set.add(id);
      }

      map[pid] = set;
    }
    return map;
  }, [projects]);

  async function loadAll() {
    setLoading(true);
    setError("");
    try {
      const [taskData, projectData, userData] = await Promise.all([
        apiRequest("/api/tasks", { token }),
        apiRequest("/api/projects", { token }),
        apiRequest("/api/users", { token }).catch(() => []),
      ]);

      const nextTasks = asArray(taskData, ["tasks", "data"]);
      const nextProjects = asArray(projectData, ["projects", "data"]);
      const nextUsers = asArray(userData, ["users", "data"]);

      // Some backends may return tasks outside the current user's accessible projects.
      // Hide those rows to avoid actions failing with "Project not found".
      const allowedProjectIds = new Set(nextProjects.map((p) => getId(p)).filter(Boolean));
      const filteredTasks = nextTasks.filter((t) => {
        const rawProject = t?.projectId;
        const id = rawProject && typeof rawProject === "object" ? getId(rawProject) : String(rawProject || "");
        if (!id) return false;
        if (allowedProjectIds.size === 0) return true;
        return allowedProjectIds.has(id);
      });

      setTasks(filteredTasks);
      setProjects(nextProjects);
      setUsers(nextUsers);

      // reasonable defaults for create form
      if (!projectId && nextProjects.length > 0) {
        setProjectId(getId(nextProjects[0]));
      }
      if (!assignedTo) {
        const fallback =
          nextUsers.find((u) => getId(u) === userId)
            ? userId
            : (nextUsers[0] ? getId(nextUsers[0]) : "");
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

  const eligibleUserOptions = useMemo(() => {
    const members = memberIdsByProjectId[projectId];
    if (!members || members.size === 0) {
      // If we can't determine members, keep current behavior.
      return userOptions;
    }
    return userOptions.filter((u) => members.has(u.id));
  }, [memberIdsByProjectId, projectId, userOptions]);

  useEffect(() => {
    if (!projectId) return;
    const members = memberIdsByProjectId[projectId];
    if (!members) return;

    // If the current assignee isn't a member of the project, pick a valid one.
    if (members.size > 0 && assignedTo && members.has(assignedTo)) return;

    if (members.size > 0) {
      if (userId && members.has(userId)) {
        setAssignedTo(userId);
        return;
      }
      const first = Array.from(members)[0] || "";
      if (first) setAssignedTo(first);
    }
  }, [assignedTo, memberIdsByProjectId, projectId, userId]);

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
                const members = memberIdsByProjectId[projectId];
                if (members && members.size === 0) {
                  throw new Error(
                    "This project has no team members. Add members to the project or create a new project (creator is added automatically)."
                  );
                }
                if (members && members.size > 0 && !members.has(assignedTo)) {
                  throw new Error("assignedTo must be a member of the project team");
                }

                const deadline = toIsoFromDatetimeLocal(deadlineLocal);
                await apiRequest("/api/tasks", {
                  token,
                  method: "POST",
                  body: {
                    title,
                    description,
                    status: backendStatusCandidates(status)[0],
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
                {eligibleUserOptions.length === 0 ? (
                  <option value={userId || ""}>
                    {user?.name || user?.email || "Me"}
                  </option>
                ) : (
                  eligibleUserOptions.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.label}
                    </option>
                  ))
                )}
              </select>
              <div className="mt-1 text-xs text-foreground/70">
                Only members of the selected project can be assigned.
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
  const [status, setStatus] = useState(normalizeStatus(task?.status) || "Pending");
  const [rowError, setRowError] = useState("");

  const taskId = getId(task);
  const taskProjectId =
    typeof task?.projectId === "object" ? getId(task.projectId) : task?.projectId || "";
  const taskAssignedTo =
    typeof task?.assignedTo === "object" ? getId(task.assignedTo) : task?.assignedTo || "";

  const assignedLabel =
    typeof task?.assignedTo === "object"
      ? getUserLabel(task.assignedTo)
      : task?.assignedTo;

  const projectLabel =
    typeof task?.projectId === "object" ? task?.projectId?.name : task?.projectId;

  function formatApiError(err, fallback) {
    const message = err?.message || fallback;
    const data = err?.data;
    if (!data) return message;
    if (typeof data === "string") return `${message} (${data})`;
    try {
      return `${message} (${JSON.stringify(data)})`;
    } catch {
      return message;
    }
  }

  async function updateTaskStatus(nextStatus) {
    const statusCandidates = backendStatusCandidates(nextStatus);

    const primaryPath = `/api/tasks/${taskId}`;
    const scopedPath = taskProjectId ? `/api/projects/${taskProjectId}/tasks/${taskId}` : "";
    const query = { projectId: taskProjectId || undefined };

    // Try candidates across PATCH/PUT. If backend rejects status enum, retry next candidate.
    /** @type {any} */
    let lastErr;
    for (const candidate of statusCandidates) {
      const payload = {
        status: candidate,
        ...(taskAssignedTo ? { assignedTo: taskAssignedTo } : {}),
        ...(taskProjectId ? { projectId: taskProjectId } : {}),
      };

      try {
        await apiRequest(primaryPath, { token, method: "PATCH", query, body: payload });
        return;
      } catch (err) {
        lastErr = err;
        // If it's a method mismatch, try PUT.
        if (err?.status !== 405) {
          // If status is invalid, try another candidate without changing route.
          const errors = err?.data?.errors;
          const invalidStatus =
            Array.isArray(errors) && errors.some((e) => String(e?.field || "").toLowerCase() === "status");
          if (!invalidStatus) {
            // If task truly isn't found, don't keep retrying with different statuses.
            if (err?.status === 404) break;
          }
        }
      }

      try {
        await apiRequest(primaryPath, { token, method: "PUT", query, body: payload });
        return;
      } catch (err) {
        lastErr = err;
        const errors = err?.data?.errors;
        const invalidStatus =
          Array.isArray(errors) && errors.some((e) => String(e?.field || "").toLowerCase() === "status");

        if (invalidStatus) continue;
        if (err?.status === 404) break;
        if (err?.status !== 405) throw err;
      }
    }

    // Only try project-scoped routes when the error indicates project scoping.
    const projectScopingHint = /project\s+not\s+found/i.test(lastErr?.message || "");
    if (!scopedPath || !projectScopingHint) throw lastErr;

    for (const candidate of statusCandidates) {
      const payload = {
        status: candidate,
        ...(taskAssignedTo ? { assignedTo: taskAssignedTo } : {}),
        ...(taskProjectId ? { projectId: taskProjectId } : {}),
      };
      try {
        await apiRequest(scopedPath, { token, method: "PATCH", body: payload });
        return;
      } catch (err) {
        lastErr = err;
        if (err?.status !== 405) {
          const errors = err?.data?.errors;
          const invalidStatus =
            Array.isArray(errors) && errors.some((e) => String(e?.field || "").toLowerCase() === "status");
          if (invalidStatus) continue;
          if (err?.status === 404) break;
        }
      }

      try {
        await apiRequest(scopedPath, { token, method: "PUT", body: payload });
        return;
      } catch (err) {
        lastErr = err;
        const errors = err?.data?.errors;
        const invalidStatus =
          Array.isArray(errors) && errors.some((e) => String(e?.field || "").toLowerCase() === "status");
        if (invalidStatus) continue;
        throw err;
      }
    }

    throw lastErr;
  }

  async function deleteTask() {
    const primaryPath = `/api/tasks/${taskId}`;
    const scopedPath = taskProjectId ? `/api/projects/${taskProjectId}/tasks/${taskId}` : "";
    const query = { projectId: taskProjectId || undefined };
    const body = taskProjectId ? { projectId: taskProjectId } : undefined;

    try {
      await apiRequest(primaryPath, { token, method: "DELETE", query, body });
      return;
    } catch (err) {
      const retryable = err?.status === 404 || err?.status === 405 || /project\s+not\s+found/i.test(err?.message || "");
      if (!retryable || !scopedPath) throw err;
    }

    await apiRequest(scopedPath, { token, method: "DELETE" });
  }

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
            className="rounded-md border px-2 py-1 text-xs hover:bg-foreground/5 disabled:opacity-50"
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              setRowError("");
              try {
                if (!taskId) throw new Error("Task id is missing");

                await updateTaskStatus(status);
                await onChanged();
              } catch (err) {
                setRowError(formatApiError(err, "Failed to update task"));
              } finally {
                setSaving(false);
              }
            }}
          >
            Save
          </button>
          <button
            className="rounded-md border px-2 py-1 text-xs hover:bg-foreground/5 disabled:opacity-50"
            disabled={saving}
            onClick={async () => {
              if (!confirm("Delete this task?")) return;
              setSaving(true);
              setRowError("");
              try {
                if (!taskId) throw new Error("Task id is missing");

                await deleteTask();
                await onChanged();
              } catch (err) {
                setRowError(formatApiError(err, "Failed to delete task"));
              } finally {
                setSaving(false);
              }
            }}
          >
            Delete
          </button>
        </div>

        {rowError ? (
          <div className="mt-2 text-xs text-red-600 dark:text-red-300">{rowError}</div>
        ) : null}
      </td>
    </tr>
  );
}
