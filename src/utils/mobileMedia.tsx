import { createContext, useCallback, useContext } from 'react';
import { publicAssetUrl } from './publicAssetUrl';

export const MobileDisplayContext = createContext<boolean>(false);

/**
 * Which copies the on-screen catalogue uses in place of the full-size originals:
 * tablets, and the Collection and Fabrics pages, get ~1200px copies of everything, desktops only of the decorative illustrations.
 * Print, PDF export and zoomed-in pages use the originals.
 */
export const ScreenMediaContext = createContext<'originals' | 'desktop' | 'tablet'>('originals');

export function useMobileDisplayMode(): boolean {
  return useContext(MobileDisplayContext);
}

/**
 * Resolves lightweight mobile-sized JPEG display assets when rendering inside
 * the mobile 1-page flipbook reader. Desktop spreads, lightbox zoom inspection,
 * and PDF/print export always continue using the original high-resolution files.
 */
export function resolveMobileDisplayUrl(
  originalUrl: string,
  useMobileMedia: boolean
): string {
  if (!useMobileMedia || !originalUrl) return originalUrl;
  // Tablets show the page too large for phone copies; see useDisplayMediaUrl for theirs
  if (window.innerWidth >= 768) return originalUrl;
  return phoneCopyUrl(originalUrl);
}

/** The phone-sized copy of a bundled image, or the original where there is none. */
export function phoneCopyUrl(originalUrl: string): string {
  if (
    originalUrl.startsWith('data:') ||
    originalUrl.startsWith('blob:') ||
    originalUrl.startsWith('http://') ||
    originalUrl.startsWith('https://')
  ) {
    return originalUrl;
  }

  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  let rel = originalUrl;
  if (rel.startsWith(normalizedBase)) {
    rel = rel.slice(normalizedBase.length);
  } else {
    rel = rel.replace(/^\/+/, '');
  }

  if (rel.startsWith('catalogue-media/')) {
    return publicAssetUrl(`mobile-media/${rel}`);
  }
  if (rel.startsWith('assets/fabric-swatches/')) {
    return publicAssetUrl(`mobile-media/fabric-swatches/${rel.slice('assets/fabric-swatches/'.length)}`);
  }
  if (rel.startsWith('assets/product-drapes/')) {
    return publicAssetUrl(`mobile-media/product-drapes/${rel.slice('assets/product-drapes/'.length)}`);
  }
  if (rel.startsWith('src/assets/images/')) {
    return publicAssetUrl(`mobile-media/atelier/${rel.slice('src/assets/images/'.length)}`);
  }
  if (rel.startsWith('assets/aistudio/') && /\.(jpe?g)$/i.test(rel)) {
    return publicAssetUrl(`mobile-media/aistudio/${rel.slice('assets/aistudio/'.length)}`);
  }
  return originalUrl;
}

/** Lighter copies built by scripts/build_tablet_media.py. Drapes are already small. */
function resolveTabletDisplayUrl(originalUrl: string): string {
  const phoneUrl = phoneCopyUrl(originalUrl);
  const hasTabletCopy = /mobile-media\/(catalogue-media|fabric-swatches|atelier|aistudio)\//.test(phoneUrl);
  return hasTabletCopy ? phoneUrl.replace('mobile-media/', 'tablet-media/') : originalUrl;
}

/** Picks the phone, tablet or original file; `small` marks art that is only ever shown small. */
export function useDisplayMediaUrl(): (originalUrl: string, size?: 'small') => string {
  const isPhoneLayout = useContext(MobileDisplayContext);
  const screen = useContext(ScreenMediaContext);
  return useCallback(
    (originalUrl: string, size?: 'small') => {
      // The one-page view shares the phone layout on every screen, but only phones get phone photos
      if (isPhoneLayout && window.innerWidth < 768) {
        return resolveMobileDisplayUrl(originalUrl, true);
      }
      if (screen === 'originals') return originalUrl;
      if (size === 'small') return phoneCopyUrl(originalUrl);
      const isIllustration = originalUrl.includes('src/assets/images/');
      return screen === 'tablet' || isIllustration
        ? resolveTabletDisplayUrl(originalUrl)
        : originalUrl;
    },
    [isPhoneLayout, screen]
  );
}
