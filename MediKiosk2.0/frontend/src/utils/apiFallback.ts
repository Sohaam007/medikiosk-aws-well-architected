/**
 * Shared resilience utilities for GitHub Pages static mode (`404` HTML for `/api/*`,
 * SPA `index.html` fallback) and paused AWS CloudFront/ALB (`502`/`503`/`504`) states.
 *
 * Preserves 100% of live FastAPI `200` responses and genuine server validation errors
 * (`400`/`401`/`403`/`409`/`422`/`429` JSON payloads).
 */

const UNAVAILABLE_STATUSES = new Set([405, 502, 503, 504, 520, 521, 522, 523, 524]);
const AUTH_OFFLINE_COOLDOWN_MS = 30_000;

let authOfflineUntilMs = 0;

/**
 * Resolve the configured API base URL (empty string for same-origin `/api/*`).
 */
export function getApiBaseUrl(): string {
  return (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
}

/**
 * Prefix an internal public-folder path with `import.meta.env.BASE_URL` safely.
 */
export function withBasePath(path: string): string {
  const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalizedPath}`;
}

/**
 * Detect HTML error pages or SPA `index.html` responses returned where JSON is expected.
 */
export function isHtmlPayload(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const trimmed = value.trimStart().toLowerCase();
  return (
    trimmed.startsWith('<!doctype') ||
    trimmed.startsWith('<html') ||
    trimmed.startsWith('<head') ||
    trimmed.includes('</html>')
  );
}

/**
 * Check whether an HTTP response carries a JSON content-type header.
 */
export function isJsonContentType(response?: Response | null): boolean {
  if (!response) return false;
  const ct = (response.headers?.get('content-type') || '').toLowerCase();
  return ct.includes('application/json') || ct.includes('+json');
}

/**
 * Determine whether an SDK or `fetch` outcome indicates an unavailable/static backend
 * (network error, GitHub Pages 404 HTML, SPA 200 HTML, or paused CloudFront 502/503/504)
 * as opposed to a live backend JSON validation/auth error (400/401/403/422/429).
 */
export function isBackendUnavailable(
  response?: Response | null,
  error?: unknown,
  data?: unknown,
): boolean {
  if (isHtmlPayload(data) || isHtmlPayload(error)) {
    return true;
  }

  if (response) {
    const ct = (response.headers?.get('content-type') || '').toLowerCase();
    if (ct.includes('text/html')) {
      return true;
    }
    if (UNAVAILABLE_STATUSES.has(response.status)) {
      return true;
    }
    if (response.status === 404 || response.status === 403) {
      // Static hosts (GitHub Pages HTML 404 or S3 OAC XML 403) return non-JSON for unknown `/api/*` routes.
      // FastAPI / WAF JSON responses carry application/json `{ detail: ... }`.
      return !isJsonContentType(response);
    }
    if (response.status === 500 && !isJsonContentType(response)) {
      return true;
    }
    // Any other HTTP response (e.g., 200/201 JSON, or 400/401/403/409/422/429 JSON) means backend answered.
    return false;
  }

  // No HTTP Response object: if data also wasn't parsed, it is a network/transport failure.
  if (data === undefined || data === null) {
    return true;
  }
  return false;
}

/**
 * Check whether a non-2xx SDK response is a genuine JSON error from a live backend
 * (e.g. validation `422`, rate limit `429`, unauthorized `401`, conflict `409`).
 */
export function isLiveServerRejection(
  response?: Response | null,
  error?: unknown,
): boolean {
  if (!error) return false;
  return !isBackendUnavailable(response, error, undefined);
}

/**
 * Extract a clean human-readable message from a live JSON error payload, ignoring HTML strings.
 */
export function extractJsonErrorDetail(error: unknown): string | null {
  if (!error || isHtmlPayload(error)) return null;
  if (typeof error === 'object') {
    const record = error as { detail?: unknown; message?: unknown };
    if (typeof record.detail === 'string' && !isHtmlPayload(record.detail)) {
      return record.detail;
    }
    if (Array.isArray(record.detail) && record.detail.length > 0) {
      const first = record.detail[0] as { msg?: unknown } | undefined;
      if (first && typeof first.msg === 'string') {
        return first.msg;
      }
    }
    if (typeof record.message === 'string' && !isHtmlPayload(record.message)) {
      return record.message;
    }
  }
  return null;
}

/**
 * Verify an SDK result holds a parsed non-HTML JSON payload.
 */
export function hasJsonData<T>(res: {
  data?: T;
  response?: Response;
  error?: unknown;
}): res is { data: NonNullable<T>; response?: Response } {
  if (res.data === undefined || res.data === null) return false;
  if (isHtmlPayload(res.data)) return false;
  if (res.response && !isJsonContentType(res.response)) {
    const ct = (res.response.headers?.get('content-type') || '').toLowerCase();
    if (ct.includes('text/html')) return false;
  }
  return true;
}

export type SafeFetchJsonResult<T> =
  | { ok: true; data: T; response: Response }
  | { ok: false; offline: boolean; status?: number; detail?: string; response?: Response };

/**
 * Fetch JSON cleanly without crashing on 404 HTML, SPA 200 HTML fallback, or 502/503/504 responses.
 */
export async function safeFetchJson<T>(
  url: string,
  init?: RequestInit,
): Promise<SafeFetchJsonResult<T>> {
  try {
    const response = await fetch(url, init);
    const jsonCt = isJsonContentType(response);

    if (!jsonCt || UNAVAILABLE_STATUSES.has(response.status)) {
      return {
        ok: false,
        offline: true,
        status: response.status,
        response,
      };
    }

    const parsed = (await response.json()) as unknown;
    if (isHtmlPayload(parsed)) {
      return {
        ok: false,
        offline: true,
        status: response.status,
        response,
      };
    }

    if (!response.ok) {
      return {
        ok: false,
        offline: response.status >= 502 || (response.status === 404 && !jsonCt),
        status: response.status,
        detail: extractJsonErrorDetail(parsed) ?? undefined,
        response,
      };
    }

    return {
      ok: true,
      data: parsed as T,
      response,
    };
  } catch {
    return {
      ok: false,
      offline: true,
    };
  }
}

export function isAuthEndpointOffline(): boolean {
  return Date.now() < authOfflineUntilMs;
}

export function markAuthEndpointOffline(cooldownMs = AUTH_OFFLINE_COOLDOWN_MS): void {
  authOfflineUntilMs = Date.now() + cooldownMs;
}

export function clearAuthEndpointOffline(): void {
  authOfflineUntilMs = 0;
}
