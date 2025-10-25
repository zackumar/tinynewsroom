import { useEffect, useState, useRef } from 'react';

export interface SSEMessage<T = any> {
  data: T;
}

export function useSSE<T = any>(
  url: string,
  options?: { event?: string; withCredentials?: boolean }
) {
  const [last, setLast] = useState<T | null>(null);
  const esRef = useRef<EventSource | null>(null);

  useEffect(() => {
    const es = new EventSource(url);
    esRef.current = es;

    const handler = (evt: MessageEvent) => {
      try {
        console.debug('[SSE] message received:', evt.data);
        setLast(JSON.parse(evt.data) as T);
      } catch (err) {
        console.error('[SSE] parse error:', err, evt.data);
      }
    };

    if (options?.event) {
      console.debug('[SSE] listening to event:', options.event);
      es.addEventListener(options.event, handler);
    } else {
      console.debug('[SSE] listening to default message event');
      es.onmessage = handler;
    }

    es.onopen = () => console.debug('[SSE] connected:', url);
    es.onerror = (err) => console.warn('[SSE] error:', err);

    return () => {
      es.close();
      esRef.current = null;
    };
  }, [url]);

  return { last };
}
