import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { clearFoldLayer, placeFoldLayer, type PageFold } from '../utils/pageFold';

export type TurnDir = 'next' | 'prev';

/**
 * How the one-page view moves between two neighbouring pages:
 * `glide` pans across an open spread, where no paper moves in a real book;
 * `curl` turns the sheet over to reach a different spread.
 */
export type TurnKind = 'glide' | 'curl';

/** The two pages in motion: `earlier` and the one after it. */
export interface PageTurn {
  earlier: number;
  kind: TurnKind;
}

/**
 * What an element inside the page frame does during a turn, set as `data-turn-layer`:
 * the two pages, the blank back of a curling sheet, and the spine passing by in a glide.
 */
export type TurnLayer = 'earlier' | 'later' | 'paper' | 'spine';

interface TurnRun {
  from: number;
  to: 0 | 1;
  duration: number;
  /** Counted from painted frames, so a slow frame never skips part of the turn */
  elapsed: number;
  lastTime?: number;
  /** Carries on from a finger, so it starts at speed instead of easing in */
  released: boolean;
}

interface LiveTurn extends PageTurn {
  /** 0 shows the earlier page, 1 the later one */
  progress: number;
  /** The turn playing by itself; null while a finger holds the page */
  run: TurnRun | null;
}

const TURN_MS: Record<TurnKind, number> = { glide: 260, curl: 400 };
const MIN_RUN_MS = 130;
const MAX_FRAME_STEP_MS = 34;
/** How high the corner lifts mid-turn, which gives the fold its slant */
const CORNER_LIFT_PX = 72;

function drawTurn(
  frameEl: HTMLElement,
  { kind, progress }: LiveTurn,
  { w, h }: { w: number; h: number }
) {
  // The page on show is the right-hand half of an open book, bound at the left of the frame
  const fold: PageFold = {
    book: { w: w * 2, h },
    side: 'right',
    cornerY: h,
    pointer: { x: w * 2 * (1 - progress), y: h - Math.sin(progress * Math.PI) * CORNER_LIFT_PX },
  };

  for (const el of frameEl.children) {
    if (!(el instanceof HTMLElement)) continue;
    const layer = el.dataset.turnLayer as TurnLayer | undefined;
    if (!layer) continue;
    if (kind === 'glide') {
      const x = layer === 'earlier' ? -progress * w : (1 - progress) * w;
      el.style.transform = `translate3d(${x}px, 0, 0)`;
    } else if (layer === 'later') {
      placeFoldLayer(el, 'revealed', fold, w);
    } else if (layer === 'paper') {
      placeFoldLayer(el, 'flap', fold, w);
    }
  }
}

interface PageTurnOptions {
  page: number;
  pageCount: number;
  /** The page frame, whose children carry `data-leaf-state` and `data-turn-layer` */
  frameRef: RefObject<HTMLElement | null>;
  /** The kind of turn between a page and the one after it */
  getKind: (earlier: number) => TurnKind;
  /** When false, pages change at once */
  animated: boolean;
  /** Called when a turn is complete and `page` should change */
  onLand: (page: number) => void;
}

/** Turns pages in the one-page view, either played through or held by a finger. */
export function usePageTurn(options: PageTurnOptions) {
  const { page, frameRef } = options;
  const latest = useRef(options);
  latest.current = options;

  // The live position stays in the ref; React only renders when a turn starts or ends
  const [turn, setTurn] = useState<PageTurn | null>(null);
  const liveRef = useRef<LiveTurn | null>(null);
  const frameSizeRef = useRef({ w: 0, h: 0 });
  const rafRef = useRef(0);

  const draw = useCallback(() => {
    if (frameRef.current && liveRef.current) {
      drawTurn(frameRef.current, liveRef.current, frameSizeRef.current);
    }
  }, [frameRef]);

  /** Drops the turn where it is, leaving the reader on `page`. */
  const cancel = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    liveRef.current = null;
    setTurn(null);
  }, []);

  const start = useCallback((from: number, to: number) => {
    const earlier = Math.min(from, to);
    const kind = latest.current.getKind(earlier);
    const live: LiveTurn = { earlier, kind, progress: from === earlier ? 0 : 1, run: null };
    liveRef.current = live;
    setTurn({ earlier, kind });
  }, []);

  /** Plays the live turn on to one of its two pages, then lands there. */
  const play = useCallback(
    (to: 0 | 1, released: boolean) => {
      const live = liveRef.current;
      if (!live) return;
      const run: TurnRun = {
        from: live.progress,
        to,
        duration: Math.max(MIN_RUN_MS, TURN_MS[live.kind] * Math.abs(to - live.progress)),
        elapsed: 0,
        released,
      };
      live.run = run;

      const tick = (now: number) => {
        if (liveRef.current !== live || live.run !== run) return;
        run.elapsed += Math.min(MAX_FRAME_STEP_MS, now - (run.lastTime ?? now));
        run.lastTime = now;
        const t = Math.min(1, run.elapsed / run.duration);
        if (t < 1) {
          const eased = released ? 1 - (1 - t) ** 2 : (1 - Math.cos(t * Math.PI)) / 2;
          live.progress = run.from + (to - run.from) * eased;
          draw();
          rafRef.current = requestAnimationFrame(tick);
          return;
        }
        // In this same frame, so the next tap can never see the page before the turn
        flushSync(() => {
          cancel();
          const landed = live.earlier + to;
          if (landed !== latest.current.page) latest.current.onLand(landed);
        });
      };
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(tick);
    },
    [cancel, draw]
  );

  /** Ends a turn at once: one that is playing lands, one held by a finger falls back. */
  const finish = useCallback((): number => {
    const live = liveRef.current;
    const from = latest.current.page;
    if (!live) return from;
    const landed = live.run ? live.earlier + live.run.to : from;
    cancel();
    if (landed !== from) latest.current.onLand(landed);
    return landed;
  }, [cancel]);

  const turnPage = useCallback(
    (dir: TurnDir) => {
      const { page: current, pageCount, animated, onLand } = latest.current;
      const live = liveRef.current;
      const from = live?.run ? live.earlier + live.run.to : current;
      const to = from + (dir === 'next' ? 1 : -1);
      if (to < 0 || to >= pageCount) return;

      if (!animated) {
        cancel();
        onLand(to);
      } else if (live?.run && to === live.earlier + (1 - live.run.to)) {
        // Asked back mid-turn: the same sheet turns around
        play(live.run.to === 1 ? 0 : 1, false);
      } else {
        finish();
        start(from, to);
        play(to > from ? 1 : 0, false);
      }
    },
    [cancel, finish, play, start]
  );

  /** Puts the page in the reader's hand. Follow with `drag`, then `release`. */
  const grab = useCallback(
    (dir: TurnDir) => {
      const from = finish();
      const to = from + (dir === 'next' ? 1 : -1);
      if (!latest.current.animated || to < 0 || to >= latest.current.pageCount) return;
      start(from, to);
    },
    [finish, start]
  );

  /** Moves the held page: 0 leaves it where it was, 1 turns it all the way. */
  const drag = useCallback(
    (amount: number) => {
      const live = liveRef.current;
      if (!live || live.run) return;
      const clamped = Math.max(0, Math.min(1, amount));
      live.progress = live.earlier === latest.current.page ? clamped : 1 - clamped;
      draw();
    },
    [draw]
  );

  /** Lets go of the held page. Returns false if no page was held. */
  const release = useCallback(
    (shouldTurn: boolean): boolean => {
      const live = liveRef.current;
      if (!live || live.run) return false;
      const isForward = live.earlier === latest.current.page;
      play(isForward === shouldTurn ? 1 : 0, true);
      return true;
    },
    [play]
  );

  const isTurning = useCallback(() => liveRef.current !== null, []);

  // Place the pages before paint whenever a render changes which ones are turning
  useLayoutEffect(() => {
    const frameEl = frameRef.current;
    if (!frameEl) return;
    const live = liveRef.current;
    // The reader jumped elsewhere mid-turn, from the contents list or the Back button
    if (live && page !== live.earlier && page !== live.earlier + 1) {
      cancel();
      return;
    }
    frameEl.querySelectorAll<HTMLElement>(':scope > [data-leaf-state]').forEach(clearFoldLayer);
    if (live) {
      frameSizeRef.current = { w: frameEl.clientWidth, h: frameEl.clientHeight };
      draw();
    }
  });

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  return { turn, turnPage, grab, drag, release, finish, cancel, isTurning };
}
