import { startTransition, useEffect, useState, type RefObject } from 'react';

/** Lets the page that just landed paint before its neighbours start mounting */
const NEIGHBOUR_WARMUP_DELAY_MS = 120;

/** Loads and decodes an image early, then has it paint in the same frame as its page. */
function primeImage(img: HTMLImageElement) {
  img.loading = 'eager';
  img
    .decode()
    .then(() => {
      img.decoding = 'sync';
    })
    .catch(() => {
      // Broken or replaced image: the plate handles its own error state
    });
}

/**
 * Pages to keep mounted around the current one, so their images are loaded and decoded
 * before the reader turns to them. The caller mounts them, hidden, inside `containerRef`.
 */
export function useWarmPages(
  page: number,
  totalPages: number,
  containerRef: RefObject<HTMLElement | null>
): number[] {
  const [warmPages, setWarmPages] = useState<number[]>([]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const nearby = [page - 1, page, page + 1].filter((p) => p >= 0 && p < totalPages);
      startTransition(() => setWarmPages(nearby));
    }, NEIGHBOUR_WARMUP_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [page, totalPages]);

  useEffect(() => {
    containerRef.current?.querySelectorAll('img').forEach(primeImage);
  }, [containerRef, warmPages]);

  return warmPages;
}
