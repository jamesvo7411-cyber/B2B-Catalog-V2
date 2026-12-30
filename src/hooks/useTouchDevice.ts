import { useEffect, useState } from 'react';

const COARSE_POINTER_QUERY = '(pointer: coarse)';

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia(COARSE_POINTER_QUERY).matches) return true;
  // iPadOS reports a Mac user agent, and a fine pointer when a trackpad keyboard is attached
  return navigator.maxTouchPoints > 1 && /iPad|Macintosh/.test(navigator.userAgent);
}

/** True on phones and tablets, including iPads that request the desktop site. */
export function useTouchDevice(): boolean {
  const [isTouch, setIsTouch] = useState(detectTouchDevice);

  useEffect(() => {
    const mediaQuery = window.matchMedia(COARSE_POINTER_QUERY);
    const update = () => setIsTouch(detectTouchDevice());
    update();
    mediaQuery.addEventListener('change', update);
    return () => mediaQuery.removeEventListener('change', update);
  }, []);

  return isTouch;
}
