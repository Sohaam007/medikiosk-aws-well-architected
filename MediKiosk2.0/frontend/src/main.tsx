import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import { client } from './client/client.gen';
import {
  clearAuthEndpointOffline,
  getApiBaseUrl,
  isAuthEndpointOffline,
  isBackendUnavailable,
  isJsonContentType,
  markAuthEndpointOffline,
} from './utils/apiFallback';

// Configure Hey-API client SDK base URL and JWT auth resolution
client.setConfig({
  baseUrl: getApiBaseUrl(),
  auth: async () => {
    const existing = localStorage.getItem('medikiosk_token');
    if (existing && existing !== 'dev-token') {
      try {
        const parts = existing.split('.');
        if (parts.length === 3) {
          const payload = JSON.parse(atob(parts[1]));
          // Only return existing token if it has at least 60s validity remaining
          if (payload.exp && payload.exp * 1000 > Date.now() + 60000) {
            return existing;
          }
        }
      } catch {
        localStorage.removeItem('medikiosk_token');
      }
    }
    if (isAuthEndpointOffline()) {
      return import.meta.env.DEV ? 'dev-token' : '';
    }
    try {
      const apiUrl = getApiBaseUrl();
      const res = await fetch(`${apiUrl}/api/auth/kiosk-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ client_id: 'kiosk-main' }),
      });
      if (res.ok && isJsonContentType(res)) {
        const payload = (await res.json()) as { access_token?: string };
        if (payload.access_token) {
          clearAuthEndpointOffline();
          localStorage.setItem('medikiosk_token', payload.access_token);
          return payload.access_token;
        }
      } else if (isBackendUnavailable(res)) {
        markAuthEndpointOffline();
      }
    } catch {
      markAuthEndpointOffline();
    }
    return import.meta.env.DEV ? 'dev-token' : '';
  },
});

// Register PWA Service Worker for offline capability and caching
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${(import.meta.env.BASE_URL || '/').replace(/\/+$/, '')}/sw.js`)
      .then((reg) => {
        console.log('MediKiosk ServiceWorker active, scope:', reg.scope);
      })
      .catch((err) => {
        console.error('MediKiosk ServiceWorker registration failed:', err);
      });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);

