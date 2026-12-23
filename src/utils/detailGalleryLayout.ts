import type { GarmentCategory } from '../types/catalogue';

export type DetailGalleryVariant =
  | 'single-portrait-spec'
  | 'single-square-spec'
  | 'duo-tall-pillars'
  | 'duo-wide-accent'
  | 'duo-accent-wide'
  | 'trio-standing-left'
  | 'trio-top-banner'
  | 'trio-big-left-squares'
  | 'trio-squares-left-big-right';

export function resolveDetailGalleryVariant(
  category: GarmentCategory,
  studioDetailCount: number
): DetailGalleryVariant {
  if (studioDetailCount <= 1) {
    return category === 'Trousers' || category === 'Skirts'
      ? 'single-portrait-spec'
      : 'single-square-spec';
  }

  if (studioDetailCount === 2) {
    if (category === 'Trousers' || category === 'Skirts') {
      return 'duo-tall-pillars';
    }
    if (category === 'Shorts') {
      return 'duo-wide-accent';
    }
    return 'duo-accent-wide';
  }

  if (category === 'Trousers' || category === 'Skirts') {
    return 'trio-standing-left';
  }
  if (category === 'Shorts') {
    return 'trio-top-banner';
  }
  if (category === 'Polos') {
    return 'trio-big-left-squares';
  }
  return 'trio-squares-left-big-right';
}

export function getDenseColorwayColumns(count: number): 2 | 3 | 4 {
  if (count <= 2 || count === 4) return 2;
  if (count <= 7 || count === 9) return 3;
  return 4;
}

export function shouldUseFullWidthColorways(count: number): boolean {
  return count >= 7;
}
