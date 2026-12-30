import { useEffect, useRef, type RefObject } from 'react';

const MIN_SWIPE_PX = 40;
// Page corners and the crop editor run their own drag gestures
const OWN_GESTURE_SELECTOR =
  'input, select, textarea, [data-corner-zone="true"], [role="application"], [data-crop-controls]';

/** Turns pages on a one-finger horizontal swipe, including swipes that begin on photos and links. */
export function useSwipeTurn(
  ref: RefObject<HTMLElement | null>,
  enabled: boolean,
  onSwipe: (dir: 'next' | 'prev') => void
): void {
  const onSwipeRef = useRef(onSwipe);
  onSwipeRef.current = onSwipe;

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    let start: { x: number; y: number } | null = null;

    const onStart = (e: TouchEvent) => {
      start = null;
      if (e.touches.length !== 1 || (window.visualViewport?.scale ?? 1) > 1.01) return;
      if (e.target instanceof Element && e.target.closest(OWN_GESTURE_SELECTOR)) return;
      start = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const onEnd = (e: TouchEvent) => {
      const from = start;
      start = null;
      const touch = e.changedTouches[0];
      if (!from || !touch) return;
      const dx = touch.clientX - from.x;
      const dy = touch.clientY - from.y;
      if (Math.abs(dx) < MIN_SWIPE_PX || Math.abs(dx) <= Math.abs(dy)) return;
      onSwipeRef.current(dx < 0 ? 'next' : 'prev');
    };
    const onCancel = () => {
      start = null;
    };

    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchend', onEnd, { passive: true });
    el.addEventListener('touchcancel', onCancel, { passive: true });
    return () => {
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchend', onEnd);
      el.removeEventListener('touchcancel', onCancel);
    };
  }, [ref, enabled]);
}
