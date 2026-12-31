import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react';

/** Waits for the fingers to settle, so a pinch does not load photos it only passes over */
const SETTLE_MS = 250;
/** A photo showing less than this at the edge of the screen is not what the reader is looking at */
const MIN_VISIBLE_PX = 40;

type ShowOriginal = (show: boolean) => void;

interface ZoomPhotos {
  /** Watches a photo until the returned function is called. */
  add: (img: HTMLImageElement, showOriginal: ShowOriginal) => () => void;
}

const ZoomPhotosContext = createContext<ZoomPhotos | null>(null);
export const ZoomPhotosProvider = ZoomPhotosContext.Provider;

interface Area {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** The part of the reader on screen. A browser pinch shows only a piece of the page. */
function visibleArea(viewportEl: HTMLElement | null): Area {
  const vv = window.visualViewport;
  const left = vv?.offsetLeft ?? 0;
  const top = vv?.offsetTop ?? 0;
  const right = left + (vv?.width ?? window.innerWidth);
  const bottom = top + (vv?.height ?? window.innerHeight);
  const box = viewportEl?.getBoundingClientRect();
  if (!box) return { left, top, right, bottom };
  return {
    left: Math.max(left, box.left),
    top: Math.max(top, box.top),
    right: Math.min(right, box.right),
    bottom: Math.min(bottom, box.bottom),
  };
}

function isOnScreen(img: HTMLImageElement, area: Area, pinchScale: number): boolean {
  // The frame, because a cropped photo reaches past the part that shows
  const frame = (img.parentElement ?? img).getBoundingClientRect();
  const shownW = Math.min(frame.right, area.right) - Math.max(frame.left, area.left);
  const shownH = Math.min(frame.bottom, area.bottom) - Math.max(frame.top, area.top);
  const min = MIN_VISIBLE_PX / pinchScale;
  return (
    shownW > 0 && shownH > 0 && shownW >= Math.min(min, frame.width) && shownH >= Math.min(min, frame.height)
  );
}

/** True when the screen has more pixels for this photo than the loaded copy can fill. */
function isStretched(img: HTMLImageElement, pinchScale: number): boolean {
  const { width, height } = img.getBoundingClientRect();
  const screenPixels = window.devicePixelRatio * pinchScale;
  return Math.max(width / img.naturalWidth, height / img.naturalHeight) * screenPixels > 1;
}

/**
 * While the reader is zoomed in, shows the full-size original of each photo that is on screen
 * and too large there for its light copy. Every other photo keeps the light copy, and all of
 * them return to it on zooming out or turning the page.
 *
 * `zoomLevel` is the reader's own zoom, or null while pages are fitted to the screen.
 * The browser's pinch-zoom is picked up here as well.
 */
export function useZoomPhotos(
  viewportRef: RefObject<HTMLElement | null>,
  zoomLevel: number | null,
  page: number
): ZoomPhotos {
  const photosRef = useRef(new Map<HTMLImageElement, ShowOriginal>());
  const timerRef = useRef(0);
  const zoomLevelRef = useRef(zoomLevel);
  zoomLevelRef.current = zoomLevel;

  const scheduleCheck = useCallback(() => {
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      const pinchScale = window.visualViewport?.scale ?? 1;
      const isZoomed = zoomLevelRef.current !== null || pinchScale > 1.05;
      const area = visibleArea(viewportRef.current);
      photosRef.current.forEach((showOriginal, img) => {
        const isHiddenPage = img.closest('[data-leaf-state]:not([data-leaf-state="current"])');
        if (!isZoomed || isHiddenPage) {
          showOriginal(false);
        } else if (isOnScreen(img, area, pinchScale) && isStretched(img, pinchScale)) {
          showOriginal(true);
        }
      });
    }, SETTLE_MS);
  }, [viewportRef]);

  useEffect(scheduleCheck, [scheduleCheck, zoomLevel, page]);

  useEffect(() => {
    const vv = window.visualViewport;
    // Capture, because scrolling inside the reader does not bubble up to the window
    window.addEventListener('scroll', scheduleCheck, { capture: true, passive: true });
    window.addEventListener('resize', scheduleCheck);
    vv?.addEventListener('scroll', scheduleCheck);
    vv?.addEventListener('resize', scheduleCheck);
    return () => {
      window.clearTimeout(timerRef.current);
      window.removeEventListener('scroll', scheduleCheck, { capture: true });
      window.removeEventListener('resize', scheduleCheck);
      vv?.removeEventListener('scroll', scheduleCheck);
      vv?.removeEventListener('resize', scheduleCheck);
    };
  }, [scheduleCheck]);

  return useMemo(
    () => ({
      add: (img, showOriginal) => {
        photosRef.current.set(img, showOriginal);
        scheduleCheck();
        return () => photosRef.current.delete(img);
      },
    }),
    [scheduleCheck]
  );
}

/** The file a photo should show now: `src`, or `fullSrc` once that has loaded for a zoomed-in reader. */
export function useZoomedSrc(
  imgRef: RefObject<HTMLImageElement | null>,
  src: string | undefined,
  fullSrc: string | undefined
): string | undefined {
  const zoomPhotos = useContext(ZoomPhotosContext);
  const [loadedSrc, setLoadedSrc] = useState<string>();

  useEffect(() => {
    const img = imgRef.current;
    if (!zoomPhotos || !img || !fullSrc || fullSrc === src) return;
    let loader: HTMLImageElement | null = null;

    const reset = () => {
      // Also stops a download that is no longer wanted
      if (loader) loader.src = '';
      loader = null;
      setLoadedSrc(undefined);
    };

    const stopWatching = zoomPhotos.add(img, (show) => {
      if (!show) {
        reset();
        return;
      }
      if (loader) return;
      const original = new Image();
      loader = original;
      original.src = fullSrc;
      // The light copy stays up until the original is ready, and for good if it fails to load
      original.decode().then(
        () => {
          if (loader === original) setLoadedSrc(fullSrc);
        },
        () => {}
      );
    });

    return () => {
      stopWatching();
      reset();
    };
  }, [zoomPhotos, imgRef, src, fullSrc]);

  return loadedSrc ?? src;
}
