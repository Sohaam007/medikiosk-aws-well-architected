import { useState, useEffect, useCallback } from 'react';
import type { QueueEntry } from '../client/types.gen';
import { ensureSessionToken } from '../utils/authToken';

export interface QueueLiveState {
  items: QueueEntry[];
  totalCount: number;
  isConnected: boolean;
  error: Error | null;
}

/**
 * Hook to manage a live Server-Sent Events (SSE) stream for the clinician queue.
 * Uses fetch ReadableStream with Authorization Bearer header instead of query-string tokens.
 */
export function useQueueLive(endpoint = '/api/clinician/queue/live') {
  const [state, setState] = useState<QueueLiveState>({
    items: [],
    totalCount: 0,
    isConnected: false,
    error: null,
  });

  const handlePayload = useCallback((rawJson: string) => {
    try {
      const data = JSON.parse(rawJson);
      if (data && data.type === 'queue_state' && Array.isArray(data.entries)) {
        setState((prev) => ({
          ...prev,
          items: data.entries,
          totalCount:
            typeof data.total_count === 'number' ? data.total_count : data.entries.length,
        }));
      } else if (Array.isArray(data)) {
        setState((prev) => ({
          ...prev,
          items: data,
          totalCount: data.length,
        }));
      } else if (data && typeof data === 'object' && 'session_id' in data) {
        const singleEntry = data as QueueEntry;
        setState((prev) => ({
          ...prev,
          items: [...prev.items, singleEntry],
          totalCount: prev.totalCount + 1,
        }));
      }
    } catch (err) {
      console.error('Failed to parse SSE message data:', err);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    async function streamQueue() {
      try {
        const token = await ensureSessionToken('clinician');
        if (!token || cancelled) return;

        const apiUrl = import.meta.env.VITE_API_URL || '';
        const res = await fetch(`${apiUrl}${endpoint}`, {
          headers: {
            Accept: 'text/event-stream',
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        });

        if (!res.ok || !res.body) {
          throw new Error(`SSE stream HTTP ${res.status}`);
        }

        if (!cancelled) {
          setState((prev) => ({ ...prev, isConnected: true, error: null }));
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (!cancelled) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split('\n\n');
          buffer = frames.pop() ?? '';
          for (const frame of frames) {
            const dataLines = frame
              .split('\n')
              .filter((line) => line.startsWith('data:'))
              .map((line) => line.slice(5).trim());
            if (dataLines.length > 0) {
              handlePayload(dataLines.join('\n'));
            }
          }
        }
      } catch (err) {
        if (cancelled || (err instanceof Error && err.name === 'AbortError')) {
          return;
        }
        setState((prev) => ({
          ...prev,
          isConnected: false,
          error: err instanceof Error ? err : new Error('SSE stream connection error'),
        }));
      }
    }

    void streamQueue();
    return () => {
      cancelled = true;
      controller.abort();
      setState((prev) => ({ ...prev, isConnected: false }));
    };
  }, [endpoint, handlePayload]);

  return state;
}
