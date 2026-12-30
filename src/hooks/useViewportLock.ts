import { useEffect } from 'react';

const LOCK_CLASS = 'viewport-locked';

function canScroll(target: Element | null): boolean {
  for (let el = target; el && el !== document.body; el = el.parentElement) {
    const { overflowX, overflowY } = window.getComputedStyle(el);
    if (/auto|scroll/.test(overflowY) && el.scrollHeight > el.clientHeight + 1) return true;
    if (/auto|scroll/.test(overflowX) && el.scrollWidth > el.clientWidth + 1) return true;
  }
  return false;
}

/**
 * Holds the page still so touch drags never scroll or rubber-band it.
 * iOS Safari bounces the page even with overflow hidden, so drags are cancelled
 * unless they start inside a panel that has its own overflowing content.
 */
export function useViewportLock(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    const root = document.documentElement;
    window.scrollTo({ top: 0, behavior: 'instant' });
    root.classList.add(LOCK_CLASS);

    const onTouchMove = (e: TouchEvent) => {
      if (!e.cancelable || e.touches.length !== 1) return;
      // Allow panning around after a native pinch-zoom
      if ((window.visualViewport?.scale ?? 1) > 1.01) return;
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest('input, select, textarea') || canScroll(target)) return;
      e.preventDefault();
    };

    document.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => {
      document.removeEventListener('touchmove', onTouchMove);
      root.classList.remove(LOCK_CLASS);
    };
  }, [active]);
}
