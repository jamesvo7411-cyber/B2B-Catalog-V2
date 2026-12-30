import { useCallback, useEffect, useRef } from 'react';
import type { CatalogueSection } from '../types/catalogue';
import type { AppViewMode } from '../utils/urlSync';

export interface CataloguePlace {
  section: CatalogueSection;
  viewMode: AppViewMode;
  bookPage: number;
}

const URL_SYNC_DELAY_MS = 260;
// Dragging the page slider passes many pages; it should leave one Back step, not dozens
const SCRUB_WINDOW_MS = 600;

function writeHistory(method: 'pushState' | 'replaceState', state: unknown, url: string): void {
  try {
    window.history[method](state, '', url);
  } catch {
    // Safari throws when history is updated too often; the next sync catches up
  }
}

const currentUrl = () =>
  `${window.location.pathname}${window.location.search}${window.location.hash}`;

const isOverlayEntry = () => Boolean(window.history.state?.overlay);

/**
 * Keeps the address bar on the current page and makes browser Back useful.
 * Jumps (another section, edition or distant page) add a Back step; ordinary page
 * turns update the current one. An open pop-up holds its own step, so Back closes it.
 */
export function useCatalogueHistory(opts: {
  place: CataloguePlace;
  url: string;
  overlayOpen: boolean;
  onCloseOverlays: () => void;
  /** Applies the address bar to the app and returns where that leads. */
  onRestore: () => CataloguePlace;
}): { flushUrl: () => void } {
  const { place, url, overlayOpen } = opts;
  const { section, viewMode, bookPage } = place;
  const optsRef = useRef(opts);
  optsRef.current = opts;

  const placeRef = useRef(place);
  const pendingUrlRef = useRef('');
  const timerRef = useRef(0);
  const lastPushRef = useRef(-Infinity);

  const flushUrl = useCallback(() => {
    window.clearTimeout(timerRef.current);
    if (pendingUrlRef.current && pendingUrlRef.current !== currentUrl()) {
      writeHistory('replaceState', window.history.state, pendingUrlRef.current);
    }
  }, []);

  useEffect(() => {
    const prev = placeRef.current;
    placeRef.current = { section, viewMode, bookPage };
    const changedView = prev.section !== section || prev.viewMode !== viewMode;
    const jumpedPage = section === 'flipbook' && Math.abs(prev.bookPage - bookPage) > 1;

    if (changedView || jumpedPage) {
      const scrubbing = !changedView && performance.now() - lastPushRef.current < SCRUB_WINDOW_MS;
      lastPushRef.current = performance.now();
      if (!scrubbing) {
        if (isOverlayEntry()) {
          // Leaving through a pop-up: its step becomes the new page
          window.clearTimeout(timerRef.current);
          writeHistory('replaceState', null, url);
        } else {
          flushUrl();
          writeHistory('pushState', null, url);
        }
        pendingUrlRef.current = url;
        return;
      }
    }

    pendingUrlRef.current = url;
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(flushUrl, URL_SYNC_DELAY_MS);
  }, [section, viewMode, bookPage, url, flushUrl]);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  // Must stay after the place effect, which may already have reused the pop-up's step
  const wasOpenRef = useRef(false);
  useEffect(() => {
    if (overlayOpen && !wasOpenRef.current) {
      flushUrl();
      if (!isOverlayEntry()) writeHistory('pushState', { overlay: true }, currentUrl());
    } else if (!overlayOpen && wasOpenRef.current && isOverlayEntry()) {
      window.history.back();
    }
    wasOpenRef.current = overlayOpen;
  }, [overlayOpen, flushUrl]);

  useEffect(() => {
    const onPopState = () => {
      window.clearTimeout(timerRef.current);
      if (optsRef.current.overlayOpen) optsRef.current.onCloseOverlays();
      placeRef.current = optsRef.current.onRestore();
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  return { flushUrl };
}
