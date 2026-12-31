import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  Grid,
  Layers,
  Maximize,
  Menu,
  Minimize,
  Printer,
  Ruler,
  Share2,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { GarmentItem } from '../types/catalogue';
import {
  getFactoryColorImageKey,
  getPreferredFactoryFabricImage,
} from '../data/factoryFabricColors';
import {
  SECTION_THEME,
  type CatalogueNavigationMap,
  type SectionId,
} from '../utils/catalogueOrder';
import {
  MobileDisplayContext,
  ScreenMediaContext,
  isPhoneWidth,
  phoneCopyUrl,
  tabletCopyUrl,
} from '../utils/mobileMedia';
import { FLAP_SHADE_CLASS, REVEALED_SHADE_CLASS } from '../utils/pageFold';
import { displayBuyerProductTitle } from '../utils/productDisplay';
import { CataloguePhoto } from './CataloguePhoto';
import type { SpreadLeafSide } from './GarmentSpread';
import { PageTurnArrow } from './PageTurnArrow';
import { PageLayoutToggle, type PageLayout } from './PageLayoutToggle';
import { usePageTurn, type TurnDir, type TurnLayer } from '../hooks/usePageTurn';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useWarmPages } from '../hooks/useWarmPages';
import { ZoomPhotosProvider, useZoomPhotos } from '../hooks/useZoomPhotos';
import { useLanguage } from '../i18n/LanguageContext';
import { translateCategory, translateSectionLabel } from '../i18n/catalogueVi';
import { getLocalizedGarmentCopy } from '../i18n/garmentsVi';

const LEAF_W = 595;
const LEAF_H = 842;
/** Bringing a pulled page back this far before letting go means the reader changed their mind */
const PUT_BACK_PX = 24;

interface MobileCatalogueViewProps {
  garments: GarmentItem[];
  navMap?: CatalogueNavigationMap;
  activeSection?: SectionId;
  demoMode?: boolean;
  onToggleDemoMode?: () => void;
  bookPage: number;
  totalSpreads: number;
  productOffset: number;
  mode: 'workbench' | 'buyer' | 'paperback';
  editMode: boolean;
  showSafeZones?: boolean;
  onToggleSafeZones?: () => void;
  customFramingCount?: number;
  fabricColorImages?: Record<string, string>;
  getSpreadLabel: (page: number) => string;
  renderStaticPage: (page: number, side?: SpreadLeafSide) => React.ReactNode;
  /** Page turns asked for from outside the view, by the arrow keys */
  turnRequest: { dir: TurnDir; nonce: number } | null;
  onChangeBookPage: (page: number) => void;
  onToggleEditMode: () => void;
  onOpenCropPresetModal?: () => void;
  onOpenPrintPdf?: () => void;
  printPdfLabel?: string;
  initialSide?: 'verso' | 'recto';
  onSideChange?: (side: 'verso' | 'recto') => void;
  onCopyShareLink?: () => void;
  pageLayout: PageLayout;
  onChangePageLayout: (layout: PageLayout) => void;
  isTouch: boolean;
}

interface MobilePageEntry {
  id: string;
  spreadIndex: number;
  side: 'verso' | 'recto';
  sectionId: SectionId;
  shortTitle: string;
  folioCode: string;
}

interface LeafContentProps {
  page: MobilePageEntry;
  isShown: boolean;
  renderStaticPage: MobileCatalogueViewProps['renderStaticPage'];
}

/** Drawn the same whether or not the page is current, so nothing changes as a turn lands. */
const LeafContent = React.memo(
  ({ page, renderStaticPage }: LeafContentProps) => (
    <>{renderStaticPage(page.spreadIndex, page.side)}</>
  ),
  // Hidden pages catch up on prop changes when they are next shown
  (prev, next) =>
    prev.page.id === next.page.id &&
    (!next.isShown || prev.renderStaticPage === next.renderStaticPage)
);

interface SingleLeafProps {
  page: MobilePageEntry;
  isCurrent: boolean;
  /** Set while this page is part of a turn */
  turnLayer?: TurnLayer;
  isCurling: boolean;
  renderStaticPage: MobileCatalogueViewProps['renderStaticPage'];
}

/**
 * One page of the reader. The pages on either side stay mounted and drawn underneath, so a
 * turn only has to move them; while zoomed in they are not drawn, which spares iOS memory.
 */
const SingleLeaf: React.FC<SingleLeafProps> = ({
  page,
  isCurrent,
  turnLayer,
  isCurling,
  renderStaticPage,
}) => {
  const isResting = isCurrent && !turnLayer;
  const layerClass =
    turnLayer === 'later'
      ? 'z-20'
      : isCurrent || turnLayer
        ? 'z-10'
        : 'z-0 group-data-[zoomed=true]/frame:invisible';

  return (
    <div
      data-leaf-state={isCurrent ? 'current' : turnLayer ? 'turning' : 'hidden'}
      data-turn-layer={turnLayer}
      aria-hidden={isCurrent ? undefined : true}
      inert={!isCurrent}
      className={`absolute inset-0 overflow-hidden ${layerClass} ${
        isResting ? '' : 'book-leaf-moving will-change-transform'
      } ${isCurrent ? '' : 'pointer-events-none'}`}
    >
      <div
        className={`relative isolate h-full w-full overflow-hidden bg-white ${
          isResting ? '' : 'will-change-transform'
        }`}
      >
        <LeafContent
          page={page}
          isShown={isCurrent || Boolean(turnLayer)}
          renderStaticPage={renderStaticPage}
        />
      </div>
      {isCurling && turnLayer === 'later' && <div className={REVEALED_SHADE_CLASS} />}
    </div>
  );
};

export const MobileCatalogueView: React.FC<MobileCatalogueViewProps> = ({
  garments,
  navMap,
  activeSection = 'introduction',
  demoMode = false,
  onToggleDemoMode,
  bookPage,
  totalSpreads,
  productOffset,
  mode,
  editMode,
  showSafeZones = false,
  onToggleSafeZones,
  customFramingCount = 0,
  fabricColorImages = {},
  getSpreadLabel,
  renderStaticPage,
  turnRequest,
  onChangeBookPage,
  onToggleEditMode,
  onOpenCropPresetModal,
  onOpenPrintPdf,
  printPdfLabel = 'Print PDF',
  initialSide,
  onSideChange,
  onCopyShareLink,
  pageLayout,
  onChangePageLayout,
  isTouch,
}) => {
  const { lang } = useLanguage();
  const isVi = lang === 'vi';
  const isMobileWorkbench = mode === 'workbench';
  const isMobilePaperback = mode === 'paperback';

  // Complete sequential 1-page A4 folio stream across all modes
  const mobilePages = useMemo<MobilePageEntry[]>(() => {
    const list: MobilePageEntry[] = [];
    const fabrics = navMap?.orderedFabrics ?? [];

    // 0: Overview & Cover
    list.push({
      id: '0-verso',
      spreadIndex: 0,
      side: 'verso',
      sectionId: 'introduction',
      shortTitle: isVi ? 'Tổng Quan CM / OEM / ODM' : 'CM / OEM / ODM Overview',
      folioCode: 'P.01A',
    });
    list.push({
      id: '0-recto',
      spreadIndex: 0,
      side: 'recto',
      sectionId: 'introduction',
      shortTitle: isVi ? 'Bìa · Dream Tomorrow' : 'Cover · Dream Tomorrow',
      folioCode: 'P.01B',
    });

    // 1: Table of Contents
    list.push({
      id: '1-verso',
      spreadIndex: 1,
      side: 'verso',
      sectionId: 'introduction',
      shortTitle: isVi ? 'Danh Mục · Trang Phục Nam' : "Directory · Men's Line",
      folioCode: 'P.02A',
    });
    list.push({
      id: '1-recto',
      spreadIndex: 1,
      side: 'recto',
      sectionId: 'introduction',
      shortTitle: isVi ? 'Danh Mục · Trang Phục Nữ' : "Directory · Women's Line",
      folioCode: 'P.02B',
    });

    // Products: Two authentic A4 leaves per garment (Hero Verso + Specs/Details Recto)
    garments.forEach((item, idx) => {
      const s = productOffset + idx;
      const pNum = String(s + 1).padStart(2, '0');
      const secId: SectionId = item.gender === 'Women' ? 'women' : 'men';
      const locTitle = getLocalizedGarmentCopy(item, lang).title;
      const title = isMobileWorkbench ? locTitle : displayBuyerProductTitle(locTitle);
      list.push({
        id: `${s}-verso`,
        spreadIndex: s,
        side: 'verso',
        sectionId: secId,
        shortTitle: `${item.sku} · ${title}`,
        folioCode: `P.${pNum}A`,
      });
      list.push({
        id: `${s}-recto`,
        spreadIndex: s,
        side: 'recto',
        sectionId: secId,
        shortTitle: `${item.sku} · ${isVi ? 'Chi Tiết & Bảng Màu' : 'Details & Colorways'}`,
        folioCode: `P.${pNum}B`,
      });
    });

    // Fabric Swatch Library (after Men's & Women's Collections, before Technical Information)
    const fabricOffset = navMap?.fabricOffset ?? productOffset + garments.length;
    for (let i = 0; i < fabrics.length; i++) {
      const s = fabricOffset + i;
      const code = fabrics[i]?.fabricCode ?? `${isVi ? 'Vải' : 'Fabric'} ${i + 1}`;
      const pNum = String(s + 1).padStart(2, '0');
      list.push({
        id: `${s}-verso`,
        spreadIndex: s,
        side: 'verso',
        sectionId: 'fabrics',
        shortTitle: `${isVi ? 'Vải' : 'Fabric'} ${code} · ${isVi ? 'Mẫu Thực Tế' : 'Specimen'}`,
        folioCode: `P.${pNum}A`,
      });
      list.push({
        id: `${s}-recto`,
        spreadIndex: s,
        side: 'recto',
        sectionId: 'fabrics',
        shortTitle: `${isVi ? 'Vải' : 'Fabric'} ${code} · ${isVi ? 'Bảng Màu & Mẫu Áo' : 'Shades & Styles'}`,
        folioCode: `P.${pNum}B`,
      });
    }

    // Penultimate spread: Size Charts
    const sizeSpread = totalSpreads - 2;
    const sizeNum = String(sizeSpread + 1).padStart(2, '0');
    list.push({
      id: `${sizeSpread}-verso`,
      spreadIndex: sizeSpread,
      side: 'verso',
      sectionId: 'technical',
      shortTitle: isVi ? 'Bảng Size Nữ' : "Women's Size Chart",
      folioCode: `P.${sizeNum}A`,
    });
    list.push({
      id: `${sizeSpread}-recto`,
      spreadIndex: sizeSpread,
      side: 'recto',
      sectionId: 'technical',
      shortTitle: isVi ? 'Bảng Size Nam' : "Men's Size Chart",
      folioCode: `P.${sizeNum}B`,
    });

    // Final spread: Colophon / Studio Specs + Closing Folio
    const endSpread = totalSpreads - 1;
    const endNum = String(endSpread + 1).padStart(2, '0');
    list.push({
      id: `${endSpread}-verso`,
      spreadIndex: endSpread,
      side: 'verso',
      sectionId: 'technical',
      shortTitle: isMobileWorkbench
        ? isVi
          ? 'Thông Số Studio & CSV/JSON'
          : 'Studio Pre-Press & CSV/JSON'
        : isVi
          ? 'Dream Tomorrow · Giới Thiệu'
          : 'Dream Tomorrow · Colophon',
      folioCode: `P.${endNum}A`,
    });
    list.push({
      id: `${endSpread}-recto`,
      spreadIndex: endSpread,
      side: 'recto',
      sectionId: 'technical',
      shortTitle: isVi ? 'Trang Kết · Liên Hệ' : 'Closing Folio · Contact',
      folioCode: `P.${endNum}B`,
    });

    return list;
  }, [garments, isMobileWorkbench, isVi, lang, navMap, productOffset, totalSpreads]);

  const [leafSidePref, setLeafSidePref] = useState<'verso' | 'recto'>(initialSide ?? 'verso');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [thumbnailView, setThumbnailView] = useState(false);
  const [scrubPreviewIdx, setScrubPreviewIdx] = useState<number | null>(null);
  const [zoomScale, setZoomScale] = useState(1);
  const isZoomed = zoomScale > 1.02;
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(() => Boolean(document.fullscreenElement));
  const [isPseudoFullscreen, setIsPseudoFullscreen] = useState(false);
  const [slotSize, setSlotSize] = useState<{ w: number; h: number }>({
    w: typeof window !== 'undefined' ? window.innerWidth : 390,
    h: typeof window !== 'undefined' ? window.innerHeight : 680,
  });

  const viewportSlotRef = useRef<HTMLDivElement | null>(null);
  const leafContainerRef = useRef<HTMLDivElement | null>(null);
  const zoomScaleRef = useRef<number>(1);
  zoomScaleRef.current = zoomScale;
  const lastInternalSpreadRef = useRef<number>(bookPage);
  const prevInitialSideRef = useRef<'verso' | 'recto' | undefined>(initialSide);
  const wheelAccumRef = useRef<{ value: number; dir: 'next' | 'prev'; lastTs: number }>({
    value: 0,
    dir: 'next',
    lastTs: 0,
  });
  const wheelCooldownUntilRef = useRef<number>(0);
  const swipeSessionRef = useRef<{
    x: number;
    y: number;
    startTime: number;
    dir: TurnDir;
    lock: 'none' | 'horizontal';
    /** Where the finger was when the page started to follow it */
    grabX: number;
    pageWidth: number;
    /** The furthest the finger has pulled the page, to notice it being put back */
    furthest: number;
  } | null>(null);
  const pinchSessionRef = useRef<{
    startDist: number;
    startZoom: number;
    normX: number;
    normY: number;
  } | null>(null);
  const pinchCooldownUntilRef = useRef<number>(0);
  const lastTapRef = useRef<{ ts: number; x: number; y: number } | null>(null);
  const isScrubbingRef = useRef<boolean>(false);
  const scrubPreviewRef = useRef<number | null>(null);

  const isFullscreen = isNativeFullscreen || isPseudoFullscreen;

  // Sync external navigation jumps (TOC/categories/popstate) without interfering with internal swipes
  useEffect(() => {
    const externalSideChanged = initialSide !== prevInitialSideRef.current;
    if (bookPage !== lastInternalSpreadRef.current) {
      lastInternalSpreadRef.current = bookPage;
      const nextSide = externalSideChanged && initialSide ? initialSide : 'verso';
      prevInitialSideRef.current = nextSide;
      setLeafSidePref(nextSide);
      if (nextSide !== initialSide) {
        onSideChange?.(nextSide);
      }
    } else if (externalSideChanged && initialSide) {
      prevInitialSideRef.current = initialSide;
      setLeafSidePref(initialSide);
    }
  }, [bookPage, initialSide, onSideChange]);

  const activeMobileIndex = useMemo(() => {
    const exact = mobilePages.findIndex(
      (p) => p.spreadIndex === bookPage && p.side === leafSidePref
    );
    if (exact >= 0) return exact;
    const bySpread = mobilePages.findIndex((p) => p.spreadIndex === bookPage);
    return bySpread >= 0 ? bySpread : 0;
  }, [mobilePages, bookPage, leafSidePref]);

  const currentPage = mobilePages[activeMobileIndex] ?? mobilePages[0];
  const secTheme = SECTION_THEME[currentPage?.sectionId ?? activeSection];

  const activeProduct = useMemo(() => {
    const s = currentPage?.spreadIndex ?? bookPage;
    if (s >= productOffset && s < productOffset + garments.length) {
      return garments[s - productOffset];
    }
    return null;
  }, [bookPage, currentPage?.spreadIndex, garments, productOffset]);

  const commitMobileIndex = useCallback(
    (targetIdx: number) => {
      const clamped = Math.max(0, Math.min(mobilePages.length - 1, targetIdx));
      const next = mobilePages[clamped];
      if (!next) return;
      lastInternalSpreadRef.current = next.spreadIndex;
      prevInitialSideRef.current = next.side;
      setLeafSidePref(next.side);
      onSideChange?.(next.side);
      if (next.spreadIndex !== bookPage) {
        onChangeBookPage(next.spreadIndex);
      }
      if (zoomScaleRef.current > 1.02 && viewportSlotRef.current) {
        window.requestAnimationFrame(() => {
          if (viewportSlotRef.current) {
            viewportSlotRef.current.scrollLeft = 0;
            viewportSlotRef.current.scrollTop = 0;
          }
        });
      }
    },
    [bookPage, mobilePages, onChangeBookPage, onSideChange]
  );

  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const {
    turn,
    turnPage,
    grab: grabPage,
    drag: dragPage,
    release: releasePage,
    finish: finishTurn,
    cancel: cancelTurn,
    isTurning,
  } = usePageTurn({
    page: activeMobileIndex,
    pageCount: mobilePages.length,
    frameRef: leafContainerRef,
    getKind: (earlier) =>
      mobilePages[earlier].spreadIndex === mobilePages[earlier + 1].spreadIndex ? 'glide' : 'curl',
    animated: !isZoomed && !prefersReducedMotion,
    onLand: commitMobileIndex,
  });

  // The arrow keys. A request made before this view opened was for the two-page book.
  const lastTurnNonceRef = useRef(turnRequest?.nonce);
  useEffect(() => {
    if (!turnRequest || turnRequest.nonce === lastTurnNonceRef.current) return;
    lastTurnNonceRef.current = turnRequest.nonce;
    turnPage(turnRequest.dir);
  }, [turnRequest, turnPage]);

  /** Opens a page straight away, as when the reader picks one from a list. */
  const jumpToIndex = useCallback(
    (idx: number) => {
      cancelTurn();
      commitMobileIndex(idx);
    },
    [cancelTurn, commitMobileIndex]
  );

  const flushScrubCommit = useCallback(() => {
    isScrubbingRef.current = false;
    const pendingIdx = scrubPreviewRef.current;
    if (pendingIdx !== null) {
      scrubPreviewRef.current = null;
      setScrubPreviewIdx(null);
      jumpToIndex(pendingIdx);
    }
  }, [jumpToIndex]);

  const jumpToSpread = (spreadIdx: number, side: 'verso' | 'recto' = 'verso') => {
    cancelTurn();
    const clampedSpread = Math.max(0, Math.min(totalSpreads - 1, spreadIdx));
    lastInternalSpreadRef.current = clampedSpread;
    prevInitialSideRef.current = side;
    setLeafSidePref(side);
    onSideChange?.(side);
    onChangeBookPage(clampedSpread);
    setDrawerOpen(false);
    setThumbnailView(false);
  };

  // Measure available remaining stage dimensions cleanly without overflowing 100dvh
  useEffect(() => {
    const el = viewportSlotRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 120 && rect.height > 120) {
        setSlotSize((prev) =>
          Math.abs(prev.w - rect.width) < 1 && Math.abs(prev.h - rect.height) < 1
            ? prev
            : { w: rect.width, h: rect.height }
        );
      }
    };
    update();
    const ro = new ResizeObserver(() => update());
    ro.observe(el);
    window.addEventListener('resize', update);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [isFullscreen, mode]);

  const fitScale = useMemo(() => {
    const availW = Math.max(220, slotSize.w);
    const availH = Math.max(120, slotSize.h - 2);
    const raw = Math.min(availW / LEAF_W, availH / LEAF_H, 2);
    return Math.round(Math.max(0.14, raw) * 1000) / 1000;
  }, [slotSize.w, slotSize.h]);

  const effectiveScale = Math.round(fitScale * zoomScale * 1000) / 1000;
  const scaledW = Math.round(LEAF_W * effectiveScale);
  const scaledH = Math.round(LEAF_H * effectiveScale);

  const applyAnchoredZoom = useCallback(
    (nextScaleRaw: number, clientMidX?: number, clientMidY?: number, anchorOverride?: { normX: number; normY: number }) => {
      const clamped = Math.round(Math.max(1, Math.min(2.8, nextScaleRaw)) * 1000) / 1000;
      const slotEl = viewportSlotRef.current;
      const leafEl = leafContainerRef.current;

      if (!slotEl || !leafEl || clientMidX === undefined || clientMidY === undefined) {
        setZoomScale(clamped);
        return;
      }

      const leafRect = leafEl.getBoundingClientRect();
      const slotRect = slotEl.getBoundingClientRect();
      const normX =
        anchorOverride?.normX ??
        Math.max(0, Math.min(1, (clientMidX - leafRect.left) / (leafRect.width || 1)));
      const normY =
        anchorOverride?.normY ??
        Math.max(0, Math.min(1, (clientMidY - leafRect.top) / (leafRect.height || 1)));
      const midInSlotX = clientMidX - slotRect.left;
      const midInSlotY = clientMidY - slotRect.top;

      flushSync(() => {
        setZoomScale(clamped);
      });

      if (clamped > 1.02) {
        const curLeafRect = leafEl.getBoundingClientRect();
        const curSlotRect = slotEl.getBoundingClientRect();
        const leafOffsetX = curLeafRect.left - curSlotRect.left + slotEl.scrollLeft;
        const leafOffsetY = curLeafRect.top - curSlotRect.top + slotEl.scrollTop;
        slotEl.scrollLeft = Math.max(0, leafOffsetX + normX * curLeafRect.width - midInSlotX);
        slotEl.scrollTop = Math.max(0, leafOffsetY + normY * curLeafRect.height - midInSlotY);
      } else {
        slotEl.scrollLeft = 0;
        slotEl.scrollTop = 0;
      }
    },
    []
  );

  const toggleFullscreen = useCallback(async () => {
    if (isNativeFullscreen) {
      try {
        await document.exitFullscreen();
      } catch {
        setIsNativeFullscreen(false);
      }
      setIsPseudoFullscreen(false);
      return;
    }
    if (isPseudoFullscreen) {
      setIsPseudoFullscreen(false);
      return;
    }
    // The whole document, so pop-ups opened from the book stay visible
    const target = document.documentElement;
    if (target && typeof target.requestFullscreen === 'function') {
      try {
        await target.requestFullscreen();
        return;
      } catch {
        // Fallback inside iframes / iOS Safari
      }
    }
    setIsPseudoFullscreen(true);
  }, [isNativeFullscreen, isPseudoFullscreen]);

  useEffect(() => {
    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsNativeFullscreen(active);
      if (!active) setIsPseudoFullscreen(false);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (drawerOpen) {
          setDrawerOpen(false);
          return;
        }
        if (isPseudoFullscreen) {
          setIsPseudoFullscreen(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, isPseudoFullscreen]);

  // Scoped Wheel Zone: wheel inside Catalogue frame flips page; outside scrolls the page normally
  useEffect(() => {
    const leafEl = leafContainerRef.current;
    if (!leafEl) return;

    const handleCatalogueWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) return;
      if (isZoomed || drawerOpen || thumbnailView) return;

      const target = e.target as HTMLElement | null;
      if (target?.closest('select, input, textarea, [data-stop-wheel-turn="true"]')) {
        return;
      }

      const absY = Math.abs(e.deltaY);
      const absX = Math.abs(e.deltaX);
      const dominantDelta = absY >= absX ? e.deltaY : e.deltaX;
      if (Math.abs(dominantDelta) < 2) return;

      const dir: TurnDir = dominantDelta > 0 ? 'next' : 'prev';
      if (dir === 'prev' && activeMobileIndex <= 0) return;
      if (dir === 'next' && activeMobileIndex >= mobilePages.length - 1) return;

      e.preventDefault();
      e.stopPropagation();

      // One flick of the wheel turns one page: the rest of it must not cut the turn short
      const now = performance.now();
      if (now < wheelCooldownUntilRef.current || isTurning()) return;

      const prev = wheelAccumRef.current;
      const gapTooLong = now - prev.lastTs > 180;
      const reversed = prev.dir !== dir;
      const nextValue =
        gapTooLong || reversed
          ? Math.abs(dominantDelta)
          : prev.value + Math.abs(dominantDelta);

      wheelAccumRef.current = { value: nextValue, dir, lastTs: now };

      if (nextValue >= 34) {
        wheelAccumRef.current = { value: 0, dir, lastTs: now };
        wheelCooldownUntilRef.current = now + 260;
        turnPage(dir);
      }
    };

    leafEl.addEventListener('wheel', handleCatalogueWheel, { passive: false });
    return () => leafEl.removeEventListener('wheel', handleCatalogueWheel);
  }, [
    activeMobileIndex,
    drawerOpen,
    isTurning,
    isZoomed,
    mobilePages.length,
    thumbnailView,
    turnPage,
  ]);

  // Touch gesture controller on the fitted stage:
  // - 2-finger pinch & spread smoothly zooms between 1.0x and 2.8x anchored to finger midpoint
  // - Double-tap toggles quick 1.75x reading zoom
  // - 1-finger horizontal swipe carries the page along, with zero React re-renders during drag
  useEffect(() => {
    const slotEl = viewportSlotRef.current;
    if (!slotEl) return;

    const getTouchDistAndMid = (t1: Touch, t2: Touch) => ({
      dist: Math.max(12, Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY)),
      midX: (t1.clientX + t2.clientX) / 2,
      midY: (t1.clientY + t2.clientY) / 2,
    });

    const onTouchStart = (e: TouchEvent) => {
      if (drawerOpen || thumbnailView) return;

      if (e.touches.length === 2) {
        if (e.cancelable) e.preventDefault();
        swipeSessionRef.current = null;
        finishTurn();
        const { dist, midX, midY } = getTouchDistAndMid(e.touches[0], e.touches[1]);
        const leafRect = leafContainerRef.current?.getBoundingClientRect();
        const normX = leafRect
          ? Math.max(0, Math.min(1, (midX - leafRect.left) / (leafRect.width || 1)))
          : 0.5;
        const normY = leafRect
          ? Math.max(0, Math.min(1, (midY - leafRect.top) / (leafRect.height || 1)))
          : 0.5;
        pinchSessionRef.current = {
          startDist: dist,
          startZoom: zoomScaleRef.current,
          normX,
          normY,
        };
        return;
      }

      if (e.touches.length !== 1) return;
      if (performance.now() < pinchCooldownUntilRef.current) return;

      const touch = e.touches[0];
      const target = e.target as HTMLElement | null;

      const isInteractiveTarget = Boolean(
        target?.closest('button, a, select, input, [role="button"], [data-corner-zone="true"]')
      );
      if (!isInteractiveTarget) {
        const now = performance.now();
        const prevTap = lastTapRef.current;
        if (
          prevTap &&
          now - prevTap.ts < 300 &&
          Math.hypot(touch.clientX - prevTap.x, touch.clientY - prevTap.y) < 34
        ) {
          lastTapRef.current = null;
          swipeSessionRef.current = null;
          finishTurn();
          if (e.cancelable) e.preventDefault();
          const targetZoom = zoomScaleRef.current > 1.05 ? 1 : 1.75;
          applyAnchoredZoom(targetZoom, touch.clientX, touch.clientY);
          return;
        }
        lastTapRef.current = { ts: now, x: touch.clientX, y: touch.clientY };
      }

      // Photos are buttons, so a swipe may start on one; only real drag controls opt out
      const ownsGesture = Boolean(
        target?.closest('input, select, textarea, [role="application"], [data-crop-controls]')
      );
      if (zoomScaleRef.current > 1.02 || ownsGesture) {
        swipeSessionRef.current = null;
        return;
      }

      swipeSessionRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        startTime: performance.now(),
        dir: 'next',
        lock: 'none',
        grabX: touch.clientX,
        pageWidth: 1,
        furthest: 0,
      };
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        if (e.cancelable) e.preventDefault();
        swipeSessionRef.current = null;
        finishTurn();

        const { dist, midX, midY } = getTouchDistAndMid(e.touches[0], e.touches[1]);
        if (!pinchSessionRef.current) {
          const leafRect = leafContainerRef.current?.getBoundingClientRect();
          pinchSessionRef.current = {
            startDist: dist,
            startZoom: zoomScaleRef.current,
            normX: leafRect
              ? Math.max(0, Math.min(1, (midX - leafRect.left) / (leafRect.width || 1)))
              : 0.5,
            normY: leafRect
              ? Math.max(0, Math.min(1, (midY - leafRect.top) / (leafRect.height || 1)))
              : 0.5,
          };
          return;
        }

        const pinch = pinchSessionRef.current;
        const nextScale = pinch.startZoom * (dist / pinch.startDist);
        applyAnchoredZoom(nextScale, midX, midY, {
          normX: pinch.normX,
          normY: pinch.normY,
        });
        return;
      }

      if (pinchSessionRef.current) return;

      const sw = swipeSessionRef.current;
      if (!sw || e.touches.length !== 1 || zoomScaleRef.current > 1.02) return;

      const touch = e.touches[0];
      const dx = touch.clientX - sw.x;
      const dy = touch.clientY - sw.y;

      if (sw.lock === 'none') {
        if (Math.hypot(dx, dy) < 10) return;

        // Nothing scrolls vertically here, so a slanted swipe can still become a page turn
        if (Math.abs(dx) <= 10 || Math.abs(dx) <= Math.abs(dy)) return;

        const dir: TurnDir = dx < 0 ? 'next' : 'prev';
        const nextIdx = dir === 'next' ? activeMobileIndex + 1 : activeMobileIndex - 1;
        if (nextIdx < 0 || nextIdx >= mobilePages.length) return;

        sw.lock = 'horizontal';
        sw.dir = dir;
        // Two quick swipes from the same spot are not a double-tap
        lastTapRef.current = null;
        sw.grabX = touch.clientX;
        sw.pageWidth = leafContainerRef.current?.getBoundingClientRect().width || slotEl.clientWidth;
        grabPage(dir);
      }

      if (e.cancelable) e.preventDefault();
      const pulled = (touch.clientX - sw.grabX) * (sw.dir === 'next' ? -1 : 1);
      sw.furthest = Math.max(sw.furthest, pulled);
      dragPage(pulled / sw.pageWidth);
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (pinchSessionRef.current && e.touches.length < 2) {
        pinchSessionRef.current = null;
        pinchCooldownUntilRef.current = performance.now() + 260;
        if (zoomScaleRef.current < 1.06) {
          setZoomScale(1);
        }
      }

      const sw = swipeSessionRef.current;
      swipeSessionRef.current = null;
      if (!sw || sw.lock !== 'horizontal') return;

      const touch = e.changedTouches[0];
      const towardsNext = sw.dir === 'next' ? -1 : 1;
      const travel = touch ? (touch.clientX - sw.x) * towardsNext : 0;
      const pulled = touch ? (touch.clientX - sw.grabX) * towardsNext : 0;
      const elapsedMs = performance.now() - sw.startTime;
      const isPuttingBack = sw.furthest - pulled > PUT_BACK_PX;
      const shouldTurn =
        e.type !== 'touchcancel' &&
        !isPuttingBack &&
        (travel > 42 || (travel > 20 && elapsedMs < 240));

      if (!releasePage(shouldTurn) && shouldTurn) turnPage(sw.dir);
    };

    slotEl.addEventListener('touchstart', onTouchStart, { passive: false });
    slotEl.addEventListener('touchmove', onTouchMove, { passive: false });
    slotEl.addEventListener('touchend', onTouchEnd, { passive: true });
    slotEl.addEventListener('touchcancel', onTouchEnd, { passive: true });
    return () => {
      slotEl.removeEventListener('touchstart', onTouchStart);
      slotEl.removeEventListener('touchmove', onTouchMove);
      slotEl.removeEventListener('touchend', onTouchEnd);
      slotEl.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [
    activeMobileIndex,
    applyAnchoredZoom,
    dragPage,
    drawerOpen,
    finishTurn,
    grabPage,
    mobilePages.length,
    releasePage,
    thumbnailView,
    turnPage,
  ]);

  const warmPages = useWarmPages(activeMobileIndex, mobilePages.length, leafContainerRef);
  const thumbnailUrl = isPhoneWidth() ? phoneCopyUrl : tabletCopyUrl;
  // Phones keep their small copies when zoomed, to spare mobile data
  const zoomPhotos = useZoomPhotos(
    viewportSlotRef,
    isZoomed && !isPhoneWidth() ? zoomScale : null,
    activeMobileIndex
  );
  // Sorted so that a turn never reorders the mounted pages
  const mountedPages = [
    ...new Set([activeMobileIndex, ...(turn ? [turn.earlier, turn.earlier + 1] : []), ...warmPages]),
  ]
    .filter((idx) => idx < mobilePages.length)
    .sort((a, b) => a - b);
  const displayScrubIdx = scrubPreviewIdx ?? activeMobileIndex;
  const scrubPreviewPage =
    scrubPreviewIdx !== null ? mobilePages[scrubPreviewIdx] ?? null : null;
  const scrubTheme = scrubPreviewPage
    ? SECTION_THEME[scrubPreviewPage.sectionId]
    : secTheme;
  const progressPct =
    mobilePages.length > 1 ? (displayScrubIdx / (mobilePages.length - 1)) * 100 : 0;

  // Bottom corners only: the top ones would cover Save style and the page header links
  const cornerHitZones = !isZoomed
    ? [
        {
          side: 'right' as const,
          pos: 'bottom-0 right-0',
          enabled: activeMobileIndex < mobilePages.length - 1,
          label: isVi ? 'Chạm góc dưới phải để sang trang sau' : 'Tap bottom-right corner to turn next page',
        },
        {
          side: 'left' as const,
          pos: 'bottom-0 left-0',
          enabled: activeMobileIndex > 0,
          label: isVi ? 'Chạm góc dưới trái để lật trang trước' : 'Tap bottom-left corner to turn previous page',
        },
      ]
    : [];

  // Touch: finger-sized in the bottom bar. Mouse: top right, where the two-page view has them.
  const controlHeight = isTouch ? 'h-9 min-w-9' : 'h-7 min-w-7';
  const viewControls = (
    <>
      <PageLayoutToggle value={pageLayout} onChange={onChangePageLayout} large={isTouch} />
            <div className="flex shrink-0 items-center border border-[#E5E3DD] bg-white">
              <button
                type="button"
                onClick={() => setZoomScale((z) => (z > 1.02 ? 1 : 1.75))}
                aria-label={isZoomed ? (isVi ? 'Thu vừa trang' : 'Fit page to screen') : isVi ? 'Phóng to để đọc' : 'Zoom in to read'}
                title={isZoomed ? (isVi ? 'Vừa Trang' : 'Fit Page') : isVi ? 'Phóng To' : 'Zoom In'}
                className={`flex ${controlHeight} items-center justify-center gap-1 border-r border-[#EAE8E2] px-1.5 transition-colors ${
                  isZoomed ? 'bg-[#0A0A0A] text-white' : 'text-[#111111] active:bg-[#F3F2EE]'
                }`}
              >
                {isZoomed ? (
                  <ZoomOut className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <ZoomIn className="h-3.5 w-3.5 shrink-0" />
                )}
                {isZoomed && (
                  <span className="font-mono text-[10px] font-medium tabular-nums">
                    {Math.round(zoomScale * 100)}%
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                aria-label={isFullscreen ? (isVi ? 'Thu nhỏ' : 'Exit Fullscreen') : isVi ? 'Toàn màn hình' : 'Enter Fullscreen'}
                title={isFullscreen ? (isVi ? 'Thu Nhỏ' : 'Exit Fullscreen') : isVi ? 'Toàn Màn Hình' : 'Fullscreen'}
                className={`flex ${controlHeight} items-center justify-center transition-colors ${
                  isFullscreen ? 'bg-[#0A0A0A] text-white' : 'text-[#111111] active:bg-[#F3F2EE]'
                }`}
              >
                {isFullscreen ? (
                  <Minimize className="h-3.5 w-3.5" />
                ) : (
                  <Maximize className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
    </>
  );

  return (
    <MobileDisplayContext.Provider value={true}>
    <ScreenMediaContext.Provider value={isTouch ? 'tablet' : 'desktop'}>
    <ZoomPhotosProvider value={zoomPhotos}>
    <section
      aria-label={
        isMobilePaperback
          ? isVi
            ? 'Trình đọc sách lật 1 trang Ấn bản In'
            : 'Print Edition 1-page flipbook reader'
          : isVi
            ? 'Sách lật 1 trang trên di động'
            : 'Mobile 1-page catalogue flipbook'
      }
      className={`relative flex flex-col overflow-hidden ${
        isFullscreen
          ? 'fixed inset-0 z-50 h-dvh w-screen'
          : 'h-full min-h-0 w-full flex-1'
      } ${isMobilePaperback ? 'bg-[#EFECE5]' : 'bg-[#F2F1ED]'}`}
    >
      {/* SINGLE-PAGE FLIPBOOK STAGE (Unobstructed corners; pinch/spread or double-tap enables 2D panning) */}
      <div className="relative flex min-h-0 flex-1">
      <div
        ref={viewportSlotRef}
        style={{
          touchAction: isZoomed ? 'pan-x pan-y' : 'none',
        }}
        className={`relative flex min-h-0 min-w-0 flex-1 overscroll-contain ${
          isZoomed
            ? 'items-start justify-start overflow-auto p-2 pb-4'
            : 'items-center justify-center overflow-hidden'
        }`}
      >
        {/* Scaled Physical A4 Page Wrapper (Only the neighbouring leaves stay mounted, to keep iOS memory low) */}
        <div
          className={isZoomed ? 'mx-auto min-w-fit shrink-0' : 'shrink-0'}
          style={{
            width: `${scaledW}px`,
            height: `${scaledH}px`,
            touchAction: isZoomed ? 'pan-x pan-y' : 'none',
          }}
        >
          <div
            ref={leafContainerRef}
            style={{
              width: `${LEAF_W}px`,
              height: `${LEAF_H}px`,
              transform: `scale(${effectiveScale})`,
              transformOrigin: 'top left',
              boxShadow: '0 6px 18px rgba(0, 0, 0, 0.08)',
            }}
            data-zoomed={isZoomed}
            className="group/frame relative isolate overflow-hidden border border-[#DCDAD2] bg-white"
          >
            {/* Active A4 leaf, with its neighbours lying underneath it (keyed by page ID) */}
            {mountedPages.map((idx) => (
              <SingleLeaf
                key={mobilePages[idx].id}
                page={mobilePages[idx]}
                isCurrent={idx === activeMobileIndex}
                turnLayer={
                  turn?.earlier === idx ? 'earlier' : turn?.earlier === idx - 1 ? 'later' : undefined
                }
                isCurling={turn?.kind === 'curl'}
                renderStaticPage={renderStaticPage}
              />
            ))}

            {/* The blank back of the sheet as it folds over */}
            {turn?.kind === 'curl' && (
              <div
                aria-hidden="true"
                data-turn-layer="paper"
                className="pointer-events-none absolute top-0 z-30 h-full w-full overflow-hidden will-change-transform"
              >
                <div className="h-full w-full bg-[#FCFBF8] shadow-[0_0_18px_rgba(0,0,0,0.22)] will-change-transform" />
                <div className={FLAP_SHADE_CLASS} />
              </div>
            )}

            {/* The spine passing by between the two pages of a spread */}
            {turn?.kind === 'glide' && (
              <div
                aria-hidden="true"
                data-turn-layer="spine"
                className="pointer-events-none absolute inset-y-0 left-0 z-30 will-change-transform"
              >
                <div className="spine-verso-shadow absolute inset-y-0 right-0 w-14" />
                <div className="spine-recto-shadow absolute inset-y-0 left-0 w-14" />
                <div className="book-spine-crease absolute inset-y-0 left-0 w-1.5 -translate-x-1/2" />
              </div>
            )}

            {/* Corner Tap Hot Zones */}
            {cornerHitZones.map((zone, idx) =>
              zone.enabled ? (
                <div
                  key={`${zone.side}-${idx}`}
                  data-corner-zone="true"
                  role="button"
                  tabIndex={0}
                  aria-label={zone.label}
                  onClick={(e) => {
                    e.stopPropagation();
                    turnPage(zone.side === 'right' ? 'next' : 'prev');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      turnPage(zone.side === 'right' ? 'next' : 'prev');
                    }
                  }}
                  className={`absolute ${zone.pos} z-40 h-20 w-20 touch-manipulation`}
                >
                  {zone.pos === 'bottom-0 right-0' && (
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute right-0 bottom-0 h-5 w-5 border-t border-l border-[#D0CEC7] bg-gradient-to-tl from-[#ECEAE3] via-white to-transparent ${
                        turn ? 'opacity-0' : 'opacity-70'
                      }`}
                    />
                  )}
                </div>
              ) : null
            )}
          </div>
        </div>
      </div>

        {!isTouch && (
          <div className="absolute top-1 right-2 z-30 flex items-center gap-1.5 sm:right-3 lg:right-5">
            {viewControls}
          </div>
        )}
        <PageTurnArrow
          dir="prev"
          label={isVi ? 'Trang trước' : 'Previous page'}
          disabled={activeMobileIndex <= 0}
          onTurn={turnPage}
        />
        <PageTurnArrow
          dir="next"
          label={isVi ? 'Trang sau' : 'Next page'}
          disabled={activeMobileIndex >= mobilePages.length - 1}
          onTurn={turnPage}
        />
      </div>

      {/* INTEGRATED BOTTOM FLIPBOOK BAR (ONE ROW: MENU · FOLIO · LIVE SCRUBBER · ZOOM · FULLSCREEN) */}
      <footer
        className={`relative sticky bottom-0 z-40 shrink-0 border-t px-2 pt-0.5 ${
          isMobilePaperback
            ? 'border-[#DCD7CC] bg-[#FAF8F3]/96'
            : 'border-[#E3E1DB] bg-white/96'
        }`}
        style={{ paddingBottom: 'max(0.125rem, env(safe-area-inset-bottom))' }}
      >
        {/* Live Page/Style Preview Pill while Scrubbing (Omotenashi: see destination before releasing thumb) */}
        {scrubPreviewPage && (
          <div className="pointer-events-none absolute right-3 bottom-full left-3 mb-2 flex justify-center">
            <div className="inline-flex max-w-full items-center gap-2 border border-[#111111]/15 bg-[#111111]/92 px-3 py-1.5 text-white shadow-lg">
              <span
                aria-hidden="true"
                className="h-3 w-[3px] shrink-0"
                style={{ backgroundColor: scrubTheme.markerColor }}
              />
              <span className="shrink-0 whitespace-nowrap font-mono text-[clamp(10px,2.5vw,11px)] font-semibold text-white/85 tabular-nums">
                {scrubPreviewPage.folioCode}
              </span>
              <span className="min-w-0 truncate whitespace-nowrap text-[clamp(11px,2.8vw,12px)] font-medium">
                {scrubPreviewPage.shortTitle}
              </span>
            </div>
          </div>
        )}

        <div className="mx-auto max-w-3xl">
          <div className="flex items-center justify-between gap-1">
            {/* Left: Hamburger Menu */}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={isVi ? 'Mở mục lục catalogue' : 'Open catalogue menu'}
              title={isVi ? 'Mục Lục & Các Chương' : 'Catalogue Menu & Chapters'}
              className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#E5E3DD] bg-white text-[#111111] transition-colors active:bg-[#F3F2EE]"
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* Page Counter */}
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label={`${displayScrubIdx + 1} / ${mobilePages.length} – ${
                  isVi ? 'Chuyển đến chương hoặc mẫu' : 'Jump to chapter or style'
                }`}
                className="flex h-9 shrink-0 items-center gap-1 px-1.5 text-center font-mono text-[11px] font-semibold text-[#111111] tabular-nums"
              >
                <span>{displayScrubIdx + 1}</span>
                <span className="text-[#6B6860]">/ {mobilePages.length}</span>
                <span aria-hidden="true" className="hidden text-[#C8C5BE] sm:inline">·</span>
                <span className="hidden font-sans text-[11px] font-medium text-[#55534E] sm:inline">
                  {(scrubPreviewPage ?? currentPage).folioCode}
                </span>
              </button>

          {/* Slim Bottom Progress Scrubber (Smooth thumb preview + commit on release) */}
          <div className="relative mx-2 flex h-9 min-w-0 flex-1 items-center">
            <div className="relative h-[4px] w-full rounded-full bg-[#DFDDD6]">
              <div
                className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-75"
                style={{
                  width: `${progressPct}%`,
                  backgroundColor: scrubTheme.markerColor,
                }}
              />
              <span
                aria-hidden="true"
                className="absolute top-1/2 h-2.5 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#66645F]"
                style={{ left: `${progressPct}%` }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={Math.max(0, mobilePages.length - 1)}
              step={1}
              value={displayScrubIdx}
              aria-label={isVi ? 'Kéo chọn trang catalogue' : 'Scrub catalogue pages'}
              onPointerDown={() => {
                isScrubbingRef.current = true;
                scrubPreviewRef.current = null;
              }}
              onTouchStart={() => {
                isScrubbingRef.current = true;
                scrubPreviewRef.current = null;
              }}
              onChange={(e) => {
                const nextIdx = Number(e.target.value);
                if (isScrubbingRef.current) {
                  scrubPreviewRef.current = nextIdx;
                  setScrubPreviewIdx(nextIdx);
                } else {
                  scrubPreviewRef.current = null;
                  setScrubPreviewIdx(null);
                  jumpToIndex(nextIdx);
                }
              }}
              onPointerUp={flushScrubCommit}
              onPointerCancel={flushScrubCommit}
              onTouchEnd={flushScrubCommit}
              onTouchCancel={flushScrubCommit}
              onBlur={flushScrubCommit}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </div>

            {isTouch && viewControls}
          </div>
        </div>
      </footer>

      {/* MOBILE THUMBNAIL SPREADS GRID OVERLAY */}
      {thumbnailView && !isMobilePaperback && (
        <div className="fixed inset-0 z-50 flex flex-col bg-[#FAF9F6]">
          <div className="flex shrink-0 items-center justify-between border-b border-[#DCDAD3] bg-white px-4 py-3">
            <div>
              <h2 className="font-sans text-sm font-bold text-[#111111]">
                {isVi ? `Toàn Bộ ${totalSpreads} Trang Đôi` : `All ${totalSpreads} Spreads`}
              </h2>
              <p className="text-[11px] text-[#66645F]">
                {isVi
                  ? 'Chạm vào trang bất kỳ để chuyển thẳng tới nội dung đó.'
                  : 'Tap any spread to jump straight to its pages.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setThumbnailView(false)}
              className="border border-[#0A0A0A] bg-[#0A0A0A] px-3 py-1.5 text-xs font-medium text-white"
            >
              {isVi ? 'Đóng' : 'Return'}
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 pb-10">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {Array.from({ length: totalSpreads }, (_, idx) => {
                const isCurrent = idx === bookPage;
                const fabricOffset = navMap?.fabricOffset ?? productOffset + garments.length;
                const fabricCount = navMap?.orderedFabrics.length ?? 0;
                const isProd = idx >= productOffset && idx < productOffset + garments.length;
                const prod = isProd ? garments[idx - productOffset] : null;
                const isSwatch = idx >= fabricOffset && idx < fabricOffset + fabricCount;
                const swatch = isSwatch ? navMap?.orderedFabrics[idx - fabricOffset] : null;
                const swatchHero = swatch
                  ? getPreferredFactoryFabricImage(swatch.fabricCode, fabricColorImages)
                  : undefined;
                const firstCol = swatch?.factoryColors[0];
                const colImg = firstCol
                  ? fabricColorImages[
                      getFactoryColorImageKey(swatch!.fabricCode, firstCol.colorName)
                    ] ?? firstCol.swatchImageUrl
                  : undefined;
                const swatchImg = swatchHero?.imageUrl || colImg;

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => jumpToSpread(idx, 'verso')}
                    className={`cv-auto-card border bg-white p-2 text-left transition-all ${
                      isCurrent ? 'border-[#0A0A0A] ring-1 ring-[#0A0A0A]' : 'border-[#E5E3DD]'
                    }`}
                  >
                    <div className="mb-1.5 flex min-w-0 items-center justify-between gap-1 font-mono text-[clamp(9.5px,2.4vw,10.5px)] text-[#77756F] tabular-nums">
                      <span className="shrink-0 whitespace-nowrap">
                        P.{String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="min-w-0 truncate whitespace-nowrap pl-1 text-right">
                        {idx === 0
                          ? isVi ? 'Mở Đầu' : 'Intro'
                          : idx === 1
                            ? isVi ? 'Mục Lục' : 'TOC'
                            : swatch
                              ? swatch.fabricCode
                              : prod
                                ? prod.sku
                                : idx === totalSpreads - 2
                                  ? 'Size'
                                  : 'Studio'}
                      </span>
                    </div>
                    <div className="aspect-[16/10] w-full overflow-hidden border border-[#ECEAE3] bg-[#F7F6F2]">
                      {prod?.media.hero.url ? (
                        <CataloguePhoto
                          src={thumbnailUrl(prod.media.hero.url)}
                          alt={getLocalizedGarmentCopy(prod, lang).title}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover object-top"
                        />
                      ) : swatchImg ? (
                        <CataloguePhoto
                          src={thumbnailUrl(swatchImg)}
                          alt={swatch?.fabricCode}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      ) : isSwatch ? (
                        <div
                          aria-label={`${swatch?.fabricCode ?? 'Fabric'} weave placeholder`}
                          className="fabric-weave-fallback h-full w-full"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center font-serif text-xs italic text-[#737373]">
                          {idx === 0
                            ? isVi ? 'Giới Thiệu DT' : 'DT Intro'
                            : idx === 1
                              ? isVi ? 'Danh Mục' : 'Directory'
                              : idx === totalSpreads - 2
                                ? isVi ? 'Bảng Size' : 'Size Charts'
                                : isVi ? 'Lời Cảm Ơn' : 'Thank You'}
                        </div>
                      )}
                    </div>
                    <p className="mt-1.5 truncate whitespace-nowrap text-[clamp(11px,2.8vw,12px)] font-medium text-[#111111]">
                      {prod
                        ? (() => {
                            const locTitle = getLocalizedGarmentCopy(prod, lang).title;
                            return isMobileWorkbench ? locTitle : displayBuyerProductTitle(locTitle);
                          })()
                        : swatch
                          ? `${isVi ? 'Vải' : 'Fabric'} ${swatch.fabricCode}`
                          : idx === 0
                            ? isVi ? 'Bìa & Tổng Quan' : 'Cover & Overview'
                            : idx === 1
                              ? isVi ? 'Mục Lục' : 'Table of Contents'
                              : idx === totalSpreads - 2
                                ? isVi ? 'Bảng Size' : 'Size Charts'
                                : isVi ? 'Thông Số & Liên Hệ' : 'Colophon & Contact'}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SLIDE-UP CHAPTER & CONTENTS DRAWER */}
      {drawerOpen && (
        <div
          onClick={() => setDrawerOpen(false)}
          className="fixed inset-0 z-50 flex flex-col justify-end bg-black/45"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[calc(100dvh-0.5rem)] overflow-y-auto overscroll-contain border-t border-[#DCDAD3] bg-white px-4 pt-3 shadow-2xl"
            style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
          >
            <div className="mb-2.5 flex items-center justify-between gap-3 border-b border-[#EAE8E2] pb-2 [@media(max-height:480px)]:mb-1 [@media(max-height:480px)]:pb-0.5">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 shrink-0 text-[#111111]" />
                  <span className="font-sans text-sm font-bold text-[#111111]">
                    {isVi ? 'Mục Lục Catalogue' : 'Catalogue Contents'}
                  </span>
                </div>
                <p className="mt-0.5 truncate whitespace-nowrap [@media(max-height:480px)]:hidden font-mono text-[clamp(10px,2.5vw,11px)] text-[#77756F]">
                  {isVi ? 'Đang xem:' : 'Now viewing:'} {currentPage.folioCode} · {currentPage.shortTitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label={isVi ? 'Đóng mục lục' : 'Close contents drawer'}
                className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#DCDAD3] text-[#111111]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Everything fits without scrolling: two columns on landscape phones */}
            <div className="grid grid-cols-1 gap-x-5 gap-y-3 [@media(max-height:480px)]:grid-cols-2 [@media(max-height:480px)]:gap-y-1.5">
            {/* 5 Chapters */}
            <div className="min-w-0">
              <p className="mb-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#77756F]">
                {isVi ? 'Các Chương' : 'Chapters'}
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {(navMap?.sections ?? []).map((sec) => {
                  const isCurrent = currentPage?.sectionId === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => jumpToSpread(sec.startSpreadPage, 'verso')}
                      className={`flex min-h-10 [@media(max-height:480px)]:min-h-9 w-full min-w-0 items-center justify-between gap-1 border px-2.5 py-1 text-left text-xs last:odd:col-span-2 ${
                        isCurrent
                          ? 'border-[#111111] bg-[#111111] text-white'
                          : 'border-[#E6E4DE] bg-[#FAF9F6] text-[#111111]'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2 font-medium leading-tight">
                        <span
                          aria-hidden="true"
                          className="h-3 w-[3px] shrink-0"
                          style={{ backgroundColor: sec.markerColor }}
                        />
                        <span>{translateSectionLabel(sec.id, lang, sec.label)}</span>
                      </span>
                      <span className="shrink-0 font-mono text-[10px] opacity-75 tabular-nums">
                        P.{String(sec.startSpreadPage + 1).padStart(2, '0')}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Categories Quick Jump */}
            {navMap && !isMobilePaperback && (
              <div className="min-w-0">
                <p className="mb-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#77756F]">
                  {isVi ? 'Danh Mục' : 'Categories'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {navMap.categoryRanges.map((cat) => {
                    const isCatActive = activeProduct?.category === cat.name;
                    return (
                      <button
                        key={cat.name}
                        type="button"
                        onClick={() => jumpToSpread(cat.firstPage, 'verso')}
                        className={`border px-2.5 py-1.5 text-[11px] font-medium ${
                          isCatActive
                            ? 'border-[#111111] bg-[#111111] text-white'
                            : 'border-[#DCDAD3] bg-white text-[#111111]'
                        }`}
                      >
                        {translateCategory(cat.name, lang)} ({cat.count})
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Direct Spread / Style Jump */}
            <div className="min-w-0">
              <label
                htmlFor="mobile-drawer-jump"
                className="mb-1 block font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#77756F]"
              >
                {isVi ? 'Chuyển Nhanh Đến Trang / Mẫu' : 'Jump to Page / Style'}
              </label>
              <select
                id="mobile-drawer-jump"
                value={bookPage}
                onChange={(e) => jumpToSpread(Number(e.target.value), 'verso')}
                className="w-full border border-[#111111] bg-white px-3 py-2 font-mono text-xs text-[#111111]"
              >
                {Array.from({ length: totalSpreads }, (_, index) => (
                  <option key={index} value={index}>
                    {getSpreadLabel(index)}
                  </option>
                ))}
              </select>
            </div>

            {/* View, Export, Demo Order & Studio Tools */}
            {(!isMobilePaperback || Boolean(onOpenPrintPdf) || Boolean(onCopyShareLink) || isMobileWorkbench) && (
              <div className="min-w-0">
                <p className="mb-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#77756F]">
                  {isMobileWorkbench
                    ? isVi ? 'Hiển Thị & Studio' : 'View & Studio Tools'
                    : isVi ? 'Hiển Thị & Đặt Hàng' : 'View & Ordering'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {onCopyShareLink && (
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false);
                        onCopyShareLink();
                      }}
                      className="inline-flex items-center gap-1.5 border border-[#DCDAD3] bg-white px-3 py-2 text-xs font-medium text-[#111111]"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      <span>{isVi ? 'Sao Chép Liên Kết' : 'Copy Page Link'}</span>
                    </button>
                  )}
                  {!isMobilePaperback && (
                    <button
                      type="button"
                      onClick={() => {
                        setThumbnailView((v) => !v);
                        setDrawerOpen(false);
                      }}
                      className={`inline-flex items-center gap-1.5 border px-3 py-2 text-xs font-medium ${
                        thumbnailView
                          ? 'border-[#111111] bg-[#111111] text-white'
                          : 'border-[#DCDAD3] bg-white text-[#111111]'
                      }`}
                    >
                      <Grid className="h-3.5 w-3.5" />
                      <span>
                        {thumbnailView
                          ? isVi ? 'Xem Sách Lật' : 'Flipbook View'
                          : isVi ? 'Tất Cả Trang' : 'All Spreads'}
                      </span>
                    </button>
                  )}
                  {onOpenPrintPdf && (
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false);
                        onOpenPrintPdf();
                      }}
                      className="inline-flex items-center gap-1.5 border border-[#111111] bg-white px-3 py-2 text-xs font-medium text-[#111111]"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      <span>{printPdfLabel}</span>
                    </button>
                  )}
                  {!isMobilePaperback && onToggleDemoMode && (
                    <button
                      type="button"
                      onClick={() => {
                        onToggleDemoMode();
                        setDrawerOpen(false);
                      }}
                      className={`inline-flex items-center gap-1.5 border px-3 py-2 text-xs font-medium ${
                        demoMode
                          ? 'border-[#111111] bg-[#111111] text-white'
                          : 'border-[#DCDAD3] bg-white text-[#111111]'
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>
                        {isVi ? 'Thứ Tự Demo:' : 'Demo Order:'}{' '}
                        {demoMode ? (isVi ? 'Bật' : 'On') : isVi ? 'Tắt' : 'Off'}
                      </span>
                    </button>
                  )}
                  {isMobileWorkbench && onToggleSafeZones && (
                    <button
                      type="button"
                      onClick={() => {
                        onToggleSafeZones();
                        setDrawerOpen(false);
                      }}
                      className={`inline-flex items-center gap-1.5 border px-3 py-2 text-xs font-medium ${
                        showSafeZones
                          ? 'border-[#111111] bg-[#111111] text-white'
                          : 'border-[#DCDAD3] bg-white text-[#111111]'
                      }`}
                    >
                      <Ruler className="h-3.5 w-3.5" />
                      <span>
                        {isVi ? 'Căn Lề:' : 'Guides:'}{' '}
                        {showSafeZones ? (isVi ? 'Bật' : 'On') : isVi ? 'Tắt' : 'Off'}
                      </span>
                    </button>
                  )}
                  {isMobileWorkbench && (
                    <button
                      type="button"
                      onClick={() => {
                        onToggleEditMode();
                        setDrawerOpen(false);
                      }}
                      className={`border px-3 py-2 text-xs font-medium ${
                        editMode
                          ? 'border-[#111111] bg-[#111111] text-white'
                          : 'border-[#DCDAD3] bg-white text-[#111111]'
                      }`}
                    >
                      {isVi ? 'Thay Ảnh:' : 'Replace Mode:'}{' '}
                      {editMode ? (isVi ? 'Bật' : 'On') : isVi ? 'Tắt' : 'Off'}
                    </button>
                  )}
                  {isMobileWorkbench && onOpenCropPresetModal && (
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false);
                        onOpenCropPresetModal();
                      }}
                      className="border border-[#DCDAD3] bg-white px-3 py-2 text-xs font-medium text-[#111111]"
                    >
                      {customFramingCount > 0
                        ? `${isVi ? 'Cắt Khung I/O' : 'Crops I/O'} (${customFramingCount})`
                        : isVi ? 'Cắt Khung I/O' : 'Crops I/O'}
                    </button>
                  )}
                </div>
              </div>
            )}
            </div>
          </div>
        </div>
      )}
    </section>
    </ZoomPhotosProvider>
    </ScreenMediaContext.Provider>
    </MobileDisplayContext.Provider>
  );
};
