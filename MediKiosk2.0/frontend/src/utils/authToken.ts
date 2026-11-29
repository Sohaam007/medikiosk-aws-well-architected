/**
 * Scoped browser JWT helper for MediKiosk 2.0.
 *
 * Uses rate-limited `/api/auth/kiosk-session` (role: Kiosk_Device) or
 * `/api/auth/clinician-preview` (role: clinician, when demo sandbox preview
 * is enabled) without embedding any API keys or signing secrets in JS.
 */
import {
  clearAuthEndpointOffline,
  getApiBaseUrl,
  isAuthEndpointOffline,
  isBackendUnavailable,
  isJsonContentType,
  markAuthEndpointOffline,
} from './apiFallback';

const TOKEN_STORAGE_KEYS = {
  kiosk: 'medikiosk_token',
  clinician: 'medikiosk_clinician_token',
} as const;

const ENDPOINTS = {
  kiosk: '/api/auth/kiosk-session',
  clinician: '/api/auth/clinician-preview',
} as const;

function isJwtValid(token: string | null): token is string {
  if (!token || token === 'dev-token') return false;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    const payload = JSON.parse(atob(parts[1])) as { exp?: number };
    return Boolean(payload.exp && payload.exp * 1000 > Date.now() + 60_000);
  } catch {
    return false;
  }
}

export async function ensureSessionToken(mode: 'kiosk' | 'clinician' = 'kiosk'): Promise<string> {
  if (typeof window === 'undefined') return '';
  const storageKey = TOKEN_STORAGE_KEYS[mode];
  const existing = window.localStorage.getItem(storageKey);
  if (isJwtValid(existing)) {
    return existing;
  }

  if (isAuthEndpointOffline()) {
    return import.meta.env.DEV ? 'dev-token' : '';
  }

  try {
    const apiUrl = getApiBaseUrl();
    const res = await fetch(`${apiUrl}${ENDPOINTS[mode]}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: mode === 'clinician' ? 'clinician-console-web' : 'kiosk-main',
      }),
    });
    if (res.ok && isJsonContentType(res)) {
      const payload = (await res.json()) as { access_token?: string };
      if (payload.access_token) {
        clearAuthEndpointOffline();
        window.localStorage.setItem(storageKey, payload.access_token);
        return payload.access_token;
      }
    } else if (isBackendUnavailable(res)) {
      markAuthEndpointOffline();
    }
  } catch {
    markAuthEndpointOffline();
  }

  return import.meta.env.DEV ? 'dev-token' : '';
}

export async function buildAuthHeaders(
  mode: 'kiosk' | 'clinician' = 'kiosk',
  extra: Record<string, string> = {},
): Promise<Record<string, string>> {
  const token = await ensureSessionToken(mode);
  return {
    ...extra,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}
