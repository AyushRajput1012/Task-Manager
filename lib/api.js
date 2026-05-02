export class ApiError extends Error {
  /** @param {number} status */
  constructor(status, message, data) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

/**
 * Minimal fetch wrapper for the backend.
 * Always call with a path like `/api/...` so Next.js rewrites can proxy it.
 */
export async function apiRequest(
  path,
  { method = "GET", token, body, query, headers } = {}
) {
  let url = path;

  if (query && Object.keys(query).length > 0) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === "") continue;
      params.set(key, String(value));
    }
    const qs = params.toString();
    if (qs) url = `${path}?${qs}`;
  }

  /** @type {Record<string, string>} */
  const finalHeaders = {
    ...(body ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(headers || {}),
  };

  const res = await fetch(url, {
    method,
    headers: finalHeaders,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });

  const text = await res.text();
  const data = text ? safeJsonParse(text) : null;

  if (!res.ok) {
    const message =
      (data && typeof data === "object" && data.message) ||
      res.statusText ||
      "Request failed";
    throw new ApiError(res.status, message, data);
  }

  return data;
}

function safeJsonParse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
