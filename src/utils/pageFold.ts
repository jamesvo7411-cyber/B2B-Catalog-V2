export interface Pt {
  x: number;
  y: number;
}

/** A sheet of an open book being turned by one of its outer corners. */
export interface PageFold {
  /** Size of the open book, two pages wide */
  book: { w: number; h: number };
  side: 'right' | 'left';
  cornerY: number;
  /** Where the lifted corner has been carried to */
  pointer: Pt;
}

/** The page coming into view beyond the fold, or the back of the sheet folded over it. */
export type FoldLayer = 'revealed' | 'flap';

/** Shading along the fold, placed at the straight edge of each layer's outer box */
export const REVEALED_SHADE_CLASS =
  'absolute inset-y-0 left-0 w-[68px] bg-[linear-gradient(to_right,rgba(0,0,0,0.24),rgba(0,0,0,0.06)_38%,transparent)] will-change-transform';
export const FLAP_SHADE_CLASS =
  'absolute inset-y-0 right-0 w-14 bg-[linear-gradient(to_left,rgba(0,0,0,0.16),rgba(255,255,255,0.48)_16%,rgba(0,0,0,0.04)_55%,transparent)] will-change-transform';

/** Keeps the lifted corner within reach of the spine, as if the sheet were bound there. */
function clampToSpine({ pointer, book: { w: W, h: H }, side, cornerY }: PageFold): Pt {
  const halfW = W / 2;
  let { x, y } = pointer;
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

/**
 * Places one layer of a turning sheet, using transforms only (no repainting). `leaf` becomes
 * the fold's straight edge, and its first child holds the page still (or mirrors it, for the
 * flap) inside that edge. `viewLeft` is the book position shown at the left of the frame.
 */
export function placeFoldLayer(
  leaf: HTMLElement,
  layer: FoldLayer,
  fold: PageFold,
  viewLeft = 0
): void {
  const { w: W, h: H } = fold.book;
  const halfW = W / 2;
  const right = fold.side === 'right';
  const page = leaf.firstElementChild as HTMLElement;
  const P = clampToSpine(fold);
  const C: Pt = { x: right ? W : 0, y: fold.cornerY };
  const dist = Math.hypot(C.x - P.x, C.y - P.y);

  leaf.style.visibility = dist < 2 ? 'hidden' : '';
  if (dist < 2) return;

  // The fold passes through M; N points from it towards the lifted corner
  const M: Pt = { x: (C.x + P.x) / 2, y: (C.y + P.y) / 2 };
  const N: Pt = { x: (C.x - P.x) / dist, y: (C.y - P.y) / dist };
  const angle = Math.atan2(N.y, N.x);
  const reach = Math.ceil(Math.hypot(W, H));
  // The revealed page shows on the corner side of the fold, the flap on the other
  const edgeX = layer === 'flap' ? reach : 0;

  let pageMatrix = `translate(${right ? halfW : 0}px, 0px)`;
  if (layer === 'flap') {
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
  leaf.style.transform = `translate(${M.x - viewLeft}px, ${M.y}px) rotate(${angle}rad) translate(${-edgeX}px, ${-reach}px)`;
  page.style.width = `${halfW}px`;
  page.style.height = `${H}px`;
  page.style.transformOrigin = '0 0';
  page.style.transform = `translate(${edgeX}px, ${reach}px) rotate(${-angle}rad) translate(${-M.x}px, ${-M.y}px) ${pageMatrix}`;
}

/** Puts a leaf back to lying flat in its own place. */
export function clearFoldLayer(leaf: HTMLElement): void {
  leaf.style.cssText = '';
  (leaf.firstElementChild as HTMLElement).style.cssText = '';
}
