import { useCallback, useEffect, useRef, useState } from 'react';
import type React from 'react';

const INTRO_SEEN_KEY = 'dt-catalogue-bar-intro-seen';
const INTRO_MS = 5000;
const HIDE_DELAY_MS = 250;

function readIntroSeen(): boolean {
  try {
    return localStorage.getItem(INTRO_SEEN_KEY) === '1';
  } catch {
    return true;
  }
}

function saveIntroSeen() {
  try {
    localStorage.setItem(INTRO_SEEN_KEY, '1');
  } catch {
    // Storage blocked: the intro simply isn't remembered
  }
}

/**
 * Open state for a bar that rests as a thin line and slides up on hover or keyboard focus.
 * On the first visit it opens by itself for a few seconds, so readers learn it is there.
 */
export function useAutoHideBar(enabled: boolean, isDragging: boolean) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [introducing, setIntroducing] = useState(() => !readIntroSeen());
  const hideTimerRef = useRef<number | null>(null);

  const cancelHide = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  useEffect(() => cancelHide, [cancelHide]);

  useEffect(() => {
    if (enabled) return;
    cancelHide();
    setHovered(false);
    setFocused(false);
  }, [cancelHide, enabled]);

  useEffect(() => {
    if (!enabled || !introducing) return;
    const timer = window.setTimeout(() => {
      setIntroducing(false);
      saveIntroSeen();
    }, INTRO_MS);
    return () => window.clearTimeout(timer);
  }, [enabled, introducing]);

  const handlers = {
    onMouseEnter: () => {
      cancelHide();
      setHovered(true);
    },
    onMouseLeave: () => {
      cancelHide();
      hideTimerRef.current = window.setTimeout(() => {
        setHovered(false);
        hideTimerRef.current = null;
      }, HIDE_DELAY_MS);
    },
    // Only keyboard focus holds the bar open: a mouse click leaves focus behind on the slider
    onFocusCapture: (e: React.FocusEvent) => {
      setFocused((e.target as HTMLElement).matches(':focus-visible'));
    },
    onBlurCapture: (e: React.FocusEvent) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
    },
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      cancelHide();
      setHovered(false);
      setFocused(false);
    },
  };

  return { isOpen: enabled && (hovered || focused || introducing || isDragging), handlers };
}
