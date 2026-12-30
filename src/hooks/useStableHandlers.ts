import { useMemo, useRef } from 'react';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Handler = ((...args: any[]) => any) | undefined;

/**
 * Returns handlers whose identity survives re-renders while always calling the latest
 * version, so memoized pages are not redrawn when only a callback was recreated.
 * Handlers that are undefined stay undefined.
 */
export function useStableHandlers<T extends { [K in keyof T]: Handler }>(handlers: T): T {
  const latest = useRef(handlers);
  latest.current = handlers;
  const defined = (Object.keys(handlers) as (keyof T & string)[])
    .filter((key) => handlers[key])
    .join(',');

  return useMemo(() => {
    const stable: Record<string, Handler> = {};
    for (const key of defined.split(',').filter(Boolean)) {
      stable[key] = (...args) => latest.current[key as keyof T]?.(...args);
    }
    return stable as T;
  }, [defined]);
}
