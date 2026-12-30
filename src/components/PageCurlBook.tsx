import React, {
  startTransition,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { SpreadLeafSide } from './GarmentSpread';

interface Pt {
  x: number;
  y: number;
}

interface TurnRequest {
  dir: 'next' | 'prev';
  nonce: number;
}

interface PageCurlBookProps {
  bookPage: number;
  totalSpreads: number;
  zoom: number;
  fitScale?: number;
  classicMode: boolean;
  curlEnabled: boolean;
  turnRequest: TurnRequest | null;
  onCommitPage: (nextPage: number) => void;
  onBookSizeChange?: (size: { w: number; h: number }) => void;
  onBookElementChange?: (el: HTMLDivElement | null) => void;
  renderSpread: (
    pageIndex: number,
    side: SpreadLeafSide,
    isPreviewLayer: boolean
  ) => React.ReactNode;
}

interface CurlSession {
  side: 'right' | 'left';
  cornerY: number;
  targetPage: number;
  pointer: Pt;
  target: Pt;
  mode: 'hover' | 'dragging' | 'animating';
  animStart?: Pt;
  animEnd?: Pt;
  /** Counted from painted frames, so a slow frame never skips part of the turn */
  animElapsed?: number;
  animLastTime?: number;
  animDuration?: number;
  commitOnFinish?: boolean;
}

const TURN_MS = 400;
const MAX_FRAME_STEP_MS = 34;
/** Lets the page that just landed paint before its neighbours start mounting */
const NEIGHBOUR_WARMUP_DELAY_MS = 120;

function neighbourhood(page: number, totalSpreads: number): number[] {
  return [page - 1, page, page + 1].filter((p) => p >= 0 && p < totalSpreads);
}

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

type LeafState = 'current' | 'revealed' | 'flap' | 'hidden';

interface BookLeafProps {
  page: number;
  side: SpreadLeafSide;
  state: LeafState;
  renderSpread: PageCurlBookProps['renderSpread'];
}

const LEAF_STATE_CLASS: Record<LeafState, string> = {
  hidden: 'z-0 pointer-events-none will-change-transform',
  current: 'z-10',
  revealed: 'z-20 pointer-events-none will-change-transform',
  flap: 'z-30 pointer-events-none will-change-transform',
};

/**
 * One page of the book. Neighbouring pages stay mounted and drawn underneath the current
 * one, so a turn only moves them: the outer box is the fold's straight edge, and the inner
 * box holds the page still (or mirrors it, for the flap) inside that edge.
 */
const BookLeaf = React.memo(
  ({ page, side, state, renderSpread }: BookLeafProps) => (
    <div
      data-leaf-state={state}
      aria-hidden={state === 'current' ? undefined : true}
      inert={state !== 'current'}
      className={`absolute top-0 h-full w-1/2 overflow-hidden ${
        side === 'verso' ? 'left-0' : 'left-1/2'
      } ${LEAF_STATE_CLASS[state]}`}
    >
      <div
        className={`relative isolate h-full w-full bg-white ${
          state === 'current' ? '' : 'book-leaf-moving will-change-transform'
        } ${state === 'flap' ? 'shadow-[0_0_18px_rgba(0,0,0,0.22)]' : ''}`}
      >
        <div className="h-full w-full overflow-hidden">
          {renderSpread(page, side, state !== 'current')}
        </div>
      </div>
      {state === 'revealed' && (
        <div className="absolute inset-y-0 left-0 w-[68px] bg-[linear-gradient(to_right,rgba(0,0,0,0.24),rgba(0,0,0,0.06)_38%,transparent)] will-change-transform" />
      )}
      {state === 'flap' && (
        <div className="absolute inset-y-0 right-0 w-14 bg-[linear-gradient(to_left,rgba(0,0,0,0.16),rgba(255,255,255,0.48)_16%,rgba(0,0,0,0.04)_55%,transparent)] will-change-transform" />
      )}
    </div>
  ),
  // Hidden pages catch up on prop changes when they are next shown
  (prev, next) =>
    prev.page === next.page &&
    prev.side === next.side &&
    prev.state === next.state &&
    (next.state === 'hidden' || prev.renderSpread === next.renderSpread)
);

function clampToSpine(
  p: Pt,
  W: number,
  H: number,
  side: 'right' | 'left',
  cornerY: number
): Pt {
  const halfW = W / 2;
  let x = p.x;
  let y = p.y;
  const s1 = { x: halfW, y: cornerY };
  const r1 = halfW;
  const s2 = { x: halfW, y: H - cornerY };
  const r2 = Math.hypot(halfW, H);

  for (let i = 0; i < 4; i++) {
    const d1 = Math.hypot(x - s1.x, y - s1.y);
    if (d1 > r1 && d1 > 0.001) {
      x = s1.x + ((x - s1.x) / d1) * r1;
      y = s1.y + ((y - s1.y) / d1) * r1;
    }
    const d2 = Math.hypot(x - s2.x, y - s2.y);
    if (d2 > r2 && d2 > 0.001) {
      x = s2.x + ((x - s2.x) / d2) * r2;
      y = s2.y + ((y - s2.y) / d2) * r2;
    }
  }

  x = Math.max(0, Math.min(W, x));
  if (side === 'right' && x > W - 0.5) x = W - 0.5;
  if (side === 'left' && x < 0.5) x = 0.5;
  return { x, y };
}

/** Moves the turning pages to match the pointer, using transforms only (no repainting). */
function applyFold(
  leavesEl: HTMLElement,
  curl: CurlSession | null,
  { w: W, h: H }: { w: number; h: number }
) {
  const halfW = W / 2;
  const right = curl?.side === 'right';
  const P = curl ? clampToSpine(curl.pointer, W, H, curl.side, curl.cornerY) : null;
  const C: Pt = { x: right ? W : 0, y: curl?.cornerY ?? 0 };
  const dist = P ? Math.hypot(C.x - P.x, C.y - P.y) : 0;

  for (const leaf of leavesEl.children) {
    if (!(leaf instanceof HTMLElement) || !leaf.dataset.leafState) continue;
    const page = leaf.firstElementChild as HTMLElement;
    const state = leaf.dataset.leafState as LeafState;
    if (!P || (state !== 'revealed' && state !== 'flap')) {
      leaf.style.cssText = '';
      page.style.cssText = '';
      continue;
    }
    leaf.style.visibility = dist < 2 ? 'hidden' : '';
    if (dist < 2) continue;

    // The fold passes through M; N points from it towards the lifted corner
    const M: Pt = { x: (C.x + P.x) / 2, y: (C.y + P.y) / 2 };
    const N: Pt = { x: (C.x - P.x) / dist, y: (C.y - P.y) / dist };
    const angle = Math.atan2(N.y, N.x);
    const reach = Math.ceil(Math.hypot(W, H));
    // The revealed page shows on the corner side of the fold, the flap on the other
    const edgeX = state === 'flap' ? reach : 0;

    let pageMatrix = `translate(${right ? halfW : 0}px, 0px)`;
    if (state === 'flap') {
      const a = N.x * N.x - N.y * N.y;
      const b = 2 * N.x * N.y;
      const originX = right ? W : halfW;
      const k = (originX - M.x) * N.x - M.y * N.y;
      pageMatrix = `matrix(${a}, ${b}, ${-b}, ${a}, ${originX - 2 * N.x * k}, ${-2 * N.y * k})`;
    }

    leaf.style.left = '0px';
    leaf.style.width = `${reach}px`;
    leaf.style.height = `${reach * 2}px`;
    leaf.style.transformOrigin = '0 0';
    leaf.style.transform = `translate(${M.x}px, ${M.y}px) rotate(${angle}rad) translate(${-edgeX}px, ${-reach}px)`;
    page.style.width = `${halfW}px`;
    page.style.height = `${H}px`;
    page.style.transformOrigin = '0 0';
    page.style.transform = `translate(${edgeX}px, ${reach}px) rotate(${-angle}rad) translate(${-M.x}px, ${-M.y}px) ${pageMatrix}`;
  }
}

export const PageCurlBook: React.FC<PageCurlBookProps> = ({
  bookPage,
  totalSpreads,
  zoom,
  fitScale = 1,
  classicMode,
  curlEnabled,
  turnRequest,
  onCommitPage,
  onBookSizeChange,
  onBookElementChange,
  renderSpread,
}) => {
  const outerViewportRef = useRef<HTMLDivElement | null>(null);
  const bookRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    onBookElementChange?.(bookRef.current);
    return () => onBookElementChange?.(null);
  }, [onBookElementChange]);

  const [bookSize, setBookSize] = useState<{ w: number; h: number }>({ w: 1190, h: 842 });
  // The live pointer lives in the ref; React only re-renders when the turn starts, ends or changes mode
  const [curl, setCurlState] = useState<Pick<CurlSession, 'side' | 'targetPage' | 'mode'> | null>(
    null
  );
  const curlRef = useRef<CurlSession | null>(null);
  const leavesRef = useRef<HTMLDivElement | null>(null);
  const setCurl = useCallback((next: CurlSession | null) => {
    curlRef.current = next;
    setCurlState((prev) =>
      next &&
      prev?.side === next.side &&
      prev.targetPage === next.targetPage &&
      prev.mode === next.mode
        ? prev
        : next && { side: next.side, targetPage: next.targetPage, mode: next.mode }
    );
  }, []);
  const pointerDownStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const isFileDraggingRef = useRef(false);
  const lastTurnNonceRef = useRef<number | null>(turnRequest?.nonce ?? null);

  const [warmPages, setWarmPages] = useState<number[]>([]);

  // Mount the pages on either side of the current one ahead of the next turn
  useEffect(() => {
    const timer = window.setTimeout(() => {
      startTransition(() => setWarmPages(neighbourhood(bookPage, totalSpreads)));
    }, NEIGHBOUR_WARMUP_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [bookPage, totalSpreads]);

  useEffect(() => {
    bookRef.current?.querySelectorAll('img').forEach(primeImage);
  }, [warmPages]);

  useEffect(() => {
    if (!curlEnabled) setCurl(null);
  }, [curlEnabled, setCurl]);

  // Measure live unscaled book width & height
  useEffect(() => {
    const el = bookRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const cr = entry.contentRect;
        if (cr.width > 100 && cr.height > 100) {
          const next = { w: cr.width, h: cr.height };
          setBookSize(next);
          onBookSizeChange?.(next);
        }
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [bookPage, zoom, onBookSizeChange]);

  // Stage gutters reduce a 768px viewport to roughly 720px of book width.
  const isDesktopSpread = bookSize.w >= 680;

  // Trigger programmatic diagonal page curl when Next / Prev / keyboard arrows fire
  useEffect(() => {
    if (!turnRequest || turnRequest.nonce === lastTurnNonceRef.current) return;
    lastTurnNonceRef.current = turnRequest.nonce;

    // A turn requested mid-turn lands the one in progress first, so quick swipes all count
    const inFlight = curlRef.current;
    const landing =
      inFlight?.mode === 'animating' && inFlight.commitOnFinish ? inFlight.targetPage : null;
    const fromPage = landing ?? bookPage;
    const atEnd = turnRequest.dir === 'next' ? fromPage >= totalSpreads - 1 : fromPage <= 0;
    if (landing !== null && atEnd) return;

    const targetPage =
      turnRequest.dir === 'next'
        ? atEnd
          ? 0
          : fromPage + 1
        : atEnd
          ? totalSpreads - 1
          : fromPage - 1;

    if (!curlEnabled) return;

    if (!isDesktopSpread) {
      onCommitPage(targetPage);
      return;
    }
    if (landing !== null) onCommitPage(landing);

    const { w, h } = bookSize;
    const side = turnRequest.dir === 'next' ? 'right' : 'left';
    const cornerY = h;
    const startPt: Pt =
      side === 'right' ? { x: w - 18, y: h - 18 } : { x: 18, y: h - 18 };
    const endPt: Pt = side === 'right' ? { x: 0, y: h } : { x: w, y: h };

    setCurl({
      side,
      cornerY,
      targetPage,
      pointer: startPt,
      target: endPt,
      mode: 'animating',
      animStart: startPt,
      animEnd: endPt,
      animDuration: TURN_MS,
      commitOnFinish: true,
    });
  }, [turnRequest, bookPage, totalSpreads, isDesktopSpread, bookSize, curlEnabled, onCommitPage]);

  // 60fps animation & spring smoothing loop
  useEffect(() => {
    if (!curl) return;
    let rafId = 0;
    const moveTo = (next: CurlSession) => {
      curlRef.current = next;
      if (leavesRef.current) applyFold(leavesRef.current, next, bookSize);
    };

    const tick = (now: number) => {
      const current = curlRef.current;
      if (!current) return;

      if (current.mode === 'animating') {
        const dur = current.animDuration ?? TURN_MS;
        const step = Math.min(MAX_FRAME_STEP_MS, now - (current.animLastTime ?? now));
        const elapsed = (current.animElapsed ?? 0) + step;
        const rawT = Math.min(1, elapsed / dur);
        // Ease in-out: spreads the travel evenly enough that no single frame jumps
        const t = (1 - Math.cos(rawT * Math.PI)) / 2;
        const s = current.animStart ?? current.pointer;
        const e = current.animEnd ?? current.target;

        // Natural mid-turn paper lift arc along Y
        const isBottom = current.cornerY > bookSize.h / 2;
        const liftDir = isBottom ? -1 : 1;
        const arcBump = Math.sin(rawT * Math.PI) * Math.min(72, bookSize.h * 0.11) * liftDir;

        const nextPt = {
          x: s.x + (e.x - s.x) * t,
          y: s.y + (e.y - s.y) * t + arcBump,
        };

        if (rawT >= 1) {
          const commitPage = current.commitOnFinish ? current.targetPage : null;
          setCurl(null);
          if (commitPage !== null) {
            onCommitPage(commitPage);
          }
          return;
        }

        moveTo({ ...current, pointer: nextPt, animElapsed: elapsed, animLastTime: now });
        rafId = requestAnimationFrame(tick);
        return;
      }

      // Hover or dragging smoothing
      const dx = current.target.x - current.pointer.x;
      const dy = current.target.y - current.pointer.y;
      if (Math.hypot(dx, dy) > 0.35) {
        const factor = current.mode === 'dragging' ? 0.38 : 0.24;
        moveTo({
          ...current,
          pointer: {
            x: current.pointer.x + dx * factor,
            y: current.pointer.y + dy * factor,
          },
        });
      } else if (
        current.mode === 'hover' &&
        Math.hypot(
          current.target.x - (current.side === 'right' ? bookSize.w : 0),
          current.target.y - current.cornerY
        ) < 2
      ) {
        setCurl(null);
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [Boolean(curl), bookSize, onCommitPage, setCurl]);

  const toBookCoords = useCallback(
    (clientX: number, clientY: number): Pt => {
      const el = bookRef.current;
      if (!el) return { x: 0, y: 0 };
      const rect = el.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / (rect.width || 1)) * bookSize.w,
        y: ((clientY - rect.top) / (rect.height || 1)) * bookSize.h,
      };
    },
    [bookSize.w, bookSize.h]
  );

  // Global pointer listeners during active corner drag
  useEffect(() => {
    if (!curl || curl.mode !== 'dragging') return;

    const handleMove = (e: PointerEvent) => {
      const pt = toBookCoords(e.clientX, e.clientY);
      const current = curlRef.current;
      if (current?.mode === 'dragging') curlRef.current = { ...current, target: pt };
    };

    const handleUp = (e: PointerEvent) => {
      const current = curlRef.current;
      if (!current || current.mode !== 'dragging') return;

      const endPt = toBookCoords(e.clientX, e.clientY);
      const downInfo = pointerDownStartRef.current;
      const distMoved = downInfo
        ? Math.hypot(e.clientX - downInfo.x, e.clientY - downInfo.y)
        : 999;

      const isQuickClick = distMoved < 10;
      const pastCenter =
        current.side === 'right'
          ? endPt.x < bookSize.w * 0.56
          : endPt.x > bookSize.w * 0.44;
      // A short flick from the corner is enough on touch screens
      const dragX = downInfo ? e.clientX - downInfo.x : 0;
      const isTouchFlick =
        e.pointerType === 'touch' && (current.side === 'right' ? dragX < -40 : dragX > 40);
      const shouldCommit =
        e.type !== 'pointercancel' && (isQuickClick || pastCenter || isTouchFlick);

      const destCorner: Pt = shouldCommit
        ? { x: current.side === 'right' ? 0 : bookSize.w, y: current.cornerY }
        : { x: current.side === 'right' ? bookSize.w : 0, y: current.cornerY };

      setCurl({
        ...current,
        mode: 'animating',
        animStart: current.pointer,
        animEnd: destCorner,
        animDuration: shouldCommit ? 260 : 220,
        commitOnFinish: shouldCommit,
      });
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [curl?.mode, bookSize.w, toBookCoords, setCurl]);

  const startHoverCorner = (side: 'right' | 'left', cornerY: number) => {
    if (!isDesktopSpread || isFileDraggingRef.current) return;
    if (curl && (curl.mode === 'dragging' || curl.mode === 'animating')) return;

    const targetPage =
      side === 'right'
        ? bookPage >= totalSpreads - 1
          ? 0
          : bookPage + 1
        : bookPage <= 0
          ? totalSpreads - 1
          : bookPage - 1;

    const basePt = { x: side === 'right' ? bookSize.w : 0, y: cornerY };
    const peekPt = {
      x: side === 'right' ? bookSize.w - 46 : 46,
      y: cornerY === 0 ? 36 : cornerY - 36,
    };

    const prev = curlRef.current;
    setCurl(
      prev && prev.side === side && prev.cornerY === cornerY
        ? { ...prev, target: peekPt, mode: 'hover' }
        : {
            side,
            cornerY,
            targetPage,
            pointer: basePt,
            target: peekPt,
            mode: 'hover',
          }
    );
  };

  const clearHoverCorner = (side: 'right' | 'left', cornerY: number) => {
    const prev = curlRef.current;
    if (!prev || prev.mode !== 'hover' || prev.side !== side || prev.cornerY !== cornerY) return;
    curlRef.current = {
      ...prev,
      target: { x: side === 'right' ? bookSize.w : 0, y: cornerY },
    };
  };

  const startDragCorner = (
    e: React.PointerEvent,
    side: 'right' | 'left',
    cornerY: number
  ) => {
    if (!isDesktopSpread || e.button !== 0 || isFileDraggingRef.current) return;
    e.preventDefault();
    e.stopPropagation();

    const targetPage =
      side === 'right'
        ? bookPage >= totalSpreads - 1
          ? 0
          : bookPage + 1
        : bookPage <= 0
          ? totalSpreads - 1
          : bookPage - 1;

    pointerDownStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      time: performance.now(),
    };
    const pt = toBookCoords(e.clientX, e.clientY);
    const startPeek = {
      x: side === 'right' ? Math.min(pt.x, bookSize.w - 18) : Math.max(pt.x, 18),
      y: pt.y,
    };

    setCurl({
      side,
      cornerY,
      targetPage,
      pointer: curlRef.current?.mode === 'hover' ? curlRef.current.pointer : startPeek,
      target: startPeek,
      mode: 'dragging',
    });
  };

  // Place the pages before paint whenever a render changes which ones are turning
  useLayoutEffect(() => {
    if (leavesRef.current) applyFold(leavesRef.current, curlRef.current, bookSize);
  });

  // Sorted so that a turn never reorders the mounted pages
  const mountedPages = [
    ...new Set([bookPage, ...(curl ? [curl.targetPage] : []), ...warmPages]),
  ]
    .filter((page) => page < totalSpreads)
    .sort((a, b) => a - b);

  const leafState = (page: number, side: 'verso' | 'recto'): LeafState => {
    if (page === bookPage) return 'current';
    if (!curl || !isDesktopSpread || page !== curl.targetPage) return 'hidden';
    return (side === 'recto') === (curl.side === 'right') ? 'revealed' : 'flap';
  };

  const cornerHitZones = isDesktopSpread && curlEnabled
    ? [
        { side: 'right' as const, cornerY: bookSize.h, pos: 'bottom-0 right-0', label: 'Drag or click bottom-right corner to turn forward' },
        { side: 'right' as const, cornerY: 0, pos: 'top-0 right-0', label: 'Drag or click top-right corner to turn forward' },
        { side: 'left' as const, cornerY: bookSize.h, pos: 'bottom-0 left-0', label: 'Drag or click bottom-left corner to turn back' },
        { side: 'left' as const, cornerY: 0, pos: 'top-0 left-0', label: 'Drag or click top-left corner to turn back' },
      ]
    : [];

  return (
    <div
      ref={outerViewportRef}
      onDragEnter={(e) => {
        if (e.dataTransfer?.types?.includes('Files')) {
          isFileDraggingRef.current = true;
        }
      }}
      onDragOver={(e) => {
        if (e.dataTransfer?.types?.includes('Files')) {
          isFileDraggingRef.current = true;
        }
      }}
      onDrop={() => {
        isFileDraggingRef.current = false;
      }}
      onDragEnd={() => {
        isFileDraggingRef.current = false;
      }}
      className={`relative w-full ${
        zoom > 1 ? 'overflow-auto pb-4' : 'overflow-visible'
      }`}
    >
      {/* Scaled Container for Unified ISO A4 Spread Proportions (1190 x 842 / 595 x 842 per leaf) */}
      {(() => {
        const effectiveScale = zoom === 1 ? fitScale : zoom;
        const useTransformScale = effectiveScale !== 1;
        return (
          <div
            className="mx-auto transition-[width,height] duration-150 ease-out"
            style={
              useTransformScale
                ? {
                    width: `${Math.round(1190 * effectiveScale)}px`,
                    height: `${Math.round(842 * effectiveScale)}px`,
                  }
                : {
                    width: '100%',
                    maxWidth: '1190px',
                    height: '842px',
                  }
            }
          >
            {/* Physical Open-Book Frame (Strict Unified 1190 x 842 ISO A4 Spread) */}
            <div
              ref={bookRef}
              style={
                useTransformScale
                  ? {
                      width: '1190px',
                      height: '842px',
                      transform: `scale(${effectiveScale})`,
                      transformOrigin: 'top left',
                    }
                  : {
                      height: '842px',
                    }
              }
              className={`relative border border-[#DEDEDE] bg-white shadow-[0_12px_36px_rgba(0,0,0,0.06)] ${
                curlEnabled && curl?.mode === 'dragging' ? 'cursor-grabbing select-none' : ''
              }`}
            >
          {/* Architectural outer frame corner registration ticks */}
          {curlEnabled && !classicMode && (
            <>
              <span aria-hidden="true" className="pointer-events-none absolute -top-1.5 -left-1.5 z-40 h-3 w-3 border-t border-l metallic-frame-tick" />
              <span aria-hidden="true" className="pointer-events-none absolute -top-1.5 -right-1.5 z-40 h-3 w-3 border-t border-r metallic-frame-tick" />
              <span aria-hidden="true" className="pointer-events-none absolute -bottom-1.5 -left-1.5 z-40 h-3 w-3 border-b border-l metallic-frame-tick" />
              <span aria-hidden="true" className="pointer-events-none absolute -bottom-1.5 -right-1.5 z-40 h-3 w-3 border-b border-r metallic-frame-tick" />
            </>
          )}

          {/* ================================================================
              PERSISTENT TWO-PAGE SPREAD (NEIGHBOURING PAGES STAY MOUNTED)
              Left Page (Verso) | Center Spine | Right Page (Recto)
              ================================================================ */}
          <div ref={leavesRef} className="absolute inset-0 isolate overflow-hidden bg-white">
            {mountedPages.flatMap((page) =>
              (['verso', 'recto'] as const).map((side) => (
                <BookLeaf
                  key={`${page}-${side}`}
                  page={page}
                  side={side}
                  state={leafState(page, side)}
                  renderSpread={renderSpread}
                />
              ))
            )}

            {/* Persistent Center Binding Spine Crease */}
            <div
              aria-hidden="true"
              className="book-spine-crease pointer-events-none absolute inset-y-0 left-1/2 z-20 hidden w-1.5 -translate-x-1/2 md:block"
            />
          </div>

          {/* ================================================================
              CORNER-PEEL INTERACTIVE HOT ZONES (MOUSE DRAG & CLICK TO FLIP)
              ================================================================ */}
          {cornerHitZones.map((zone) => {
            const isTop = zone.cornerY === 0;
            const isRight = zone.side === 'right';
            return (
              <div
                key={`${zone.side}-${zone.cornerY}`}
                role="button"
                data-corner-zone="true"
                tabIndex={0}
                aria-label={zone.label}
                onPointerEnter={() => startHoverCorner(zone.side, zone.cornerY)}
                onPointerLeave={() => clearHoverCorner(zone.side, zone.cornerY)}
                onPointerDown={(e) => startDragCorner(e, zone.side, zone.cornerY)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    const target =
                      isRight
                        ? bookPage >= totalSpreads - 1
                          ? 0
                          : bookPage + 1
                        : bookPage <= 0
                          ? totalSpreads - 1
                          : bookPage - 1;
                    onCommitPage(target);
                  }
                }}
                className={`group/corner absolute ${zone.pos} z-40 h-20 w-20 touch-none cursor-grab active:cursor-grabbing`}
              >
                {/* Whisper-subtle diagonal corner curl affordance indicator */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute h-5 w-5 border-[#CCCCCC] opacity-55 transition-opacity group-hover/corner:opacity-100 ${
                    isTop && isRight
                      ? 'top-0 right-0 bg-gradient-to-bl from-[#EFEFEF] via-white to-transparent border-b border-l'
                      : !isTop && isRight
                        ? 'bottom-0 right-0 bg-gradient-to-tl from-[#EFEFEF] via-white to-transparent border-t border-l'
                        : isTop && !isRight
                          ? 'top-0 left-0 bg-gradient-to-br from-[#EFEFEF] via-white to-transparent border-b border-r'
                          : 'bottom-0 left-0 bg-gradient-to-tr from-[#EFEFEF] via-white to-transparent border-t border-r'
                  }`}
                />
              </div>
            );
          })}
            </div>
          </div>
        );
      })()}
    </div>
  );
};

