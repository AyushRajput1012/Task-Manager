export function getId(entity) {
  if (!entity || typeof entity !== "object") return "";
  return entity._id || entity.id || "";
}

export function getUserLabel(user) {
  if (!user || typeof user !== "object") return "";
  const name = user.name || "";
  const email = user.email || "";
  if (name && email) return `${name} (${email})`;
  return name || email || getId(user);
}

export function toIsoFromDatetimeLocal(value) {
  // value example: "2026-05-10T12:00"
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString();
}

export function formatDateTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString();
}

export function isOverdue(task) {
  const deadline = task?.deadline;
  if (!deadline) return false;
  const status = task?.status;
  if (status === "Completed") return false;
  const date = new Date(deadline);
  if (Number.isNaN(date.getTime())) return false;
  return date.getTime() < Date.now();
}
