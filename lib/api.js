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

  let res;
  try {
    res = await fetch(url, {
      method,
      headers: finalHeaders,
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
  } catch (err) {
    const code = err?.code || err?.cause?.code;
    const reason = code ? `${code}` : (err?.message || "Network error");
    const hint =
      "Cannot reach backend. Check your internet/DNS and set NEXT_PUBLIC_API_BASE_URL to a reachable backend.";
    throw new ApiError(0, `${hint} (${reason})`, { cause: err });
  }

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

/**
 * Normalizes list responses.
 * Some backends return an array directly, others wrap it like { projects: [...] }.
 */
export function asArray(data, keys = []) {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== "object") return [];

  for (const key of keys) {
    const value = data[key];
    if (Array.isArray(value)) return value;

    // Handle one level of nesting, e.g. { data: { projects: [...] } }
    if (value && typeof value === "object") {
      for (const nestedKey of keys) {
        const nestedValue = value[nestedKey];
        if (Array.isArray(nestedValue)) return nestedValue;
      }
    }
  }

  return [];
}

function safeJsonParse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
