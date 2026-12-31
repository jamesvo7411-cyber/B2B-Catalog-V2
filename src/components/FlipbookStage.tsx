import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  Crop,
  Grid,
  LayoutGrid,
  Link2,
  Maximize,
  Maximize2,
  Minimize,
  Pin,
  PinOff,
  Printer,
  Replace,
  Ruler,
  Scan,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  CatalogueMetadata,
  FabricSwatchProgram,
  GarmentItem,
  ImageCrop,
  MediaSlot,
  MediaSlotKey,
  MetallicTheme,
} from '../types/catalogue';
import { BRAND_LOGO_PATH, CLOSING_ATELIER_ILLUSTRATION } from '../data/garments';
import { getFactoryColorImageKey, getPreferredFactoryFabricImage } from '../data/factoryFabricColors';
import {
  buildCatalogueNavigationMap,
  getActiveSectionForSpread,
  type CatalogueNavigationMap,
} from '../utils/catalogueOrder';
import { displayBuyerProductTitle } from '../utils/productDisplay';
import {
  BookThumbIndexRail,
  CatalogueProgressSlider,
  SectionWayfinderBar,
} from './CatalogueNavigation';
import { CataloguePhoto } from './CataloguePhoto';
import { PageTurnArrow } from './PageTurnArrow';
import { PageLayoutToggle, type PageLayout } from './PageLayoutToggle';
import { PageCurlBook } from './PageCurlBook';
import { SpreadPages } from './SpreadPages';
import { MobileCatalogueView } from './MobileCatalogueView';
import { ProductShowcasePage } from './ProductShowcasePage';
import type { SpreadLeafSide } from './GarmentSpread';
import { phoneCopyUrl, ScreenMediaContext } from '../utils/mobileMedia';
import { useStableHandlers } from '../hooks/useStableHandlers';
import { useSwipeTurn } from '../hooks/useSwipeTurn';
import { ZoomPhotosProvider, useZoomPhotos } from '../hooks/useZoomPhotos';
import { useLanguage } from '../i18n/LanguageContext';
import { getLocalizedGarmentCopy } from '../i18n/garmentsVi';

export type FlipbookStageMode = 'workbench' | 'buyer' | 'paperback';

interface FlipbookStageProps {
  garments: GarmentItem[];
  navMap?: CatalogueNavigationMap;
  demoMode?: boolean;
  onToggleDemoMode?: () => void;
  /** One-page view, on any device */
  isMobile: boolean;
  pageLayout: PageLayout;
  onChangePageLayout: (layout: PageLayout) => void;
  /** Touch tablet or phone: the stage fills the locked viewport and turns on swipe */
  isTouch?: boolean;
  mode: FlipbookStageMode;
  buyerViewStyle?: 'book' | 'card';
  onChangeBuyerViewStyle?: (style: 'book' | 'card') => void;
  meta: CatalogueMetadata;
  metallicTheme: MetallicTheme;
  bookPage: number;
  editMode: boolean;
  shortlist: string[];
  coverCustomImage: string;
  showSafeZones: boolean;
  turnRequest: { dir: 'next' | 'prev'; nonce: number } | null;
  onRequestTurn: (dir: 'next' | 'prev') => void;
  onChangeBookPage: (page: number) => void;
  onToggleEditMode: () => void;
  onChangeMetallicTheme: (theme: MetallicTheme) => void;
  onToggleSafeZones: () => void;
  onDropCoverImage: (dataUrl: string) => void;
  onReplaceFile: (garmentId: string, slotKey: MediaSlotKey, dataUrl: string) => void;
  onUpdateCrop: (garmentId: string, slotKey: MediaSlotKey, crop: ImageCrop) => void;
  fabricColorImages: Record<string, string>;
  onReplaceFabricColorImage?: (imageKey: string, dataUrl: string) => void;
  onImageUploadError?: (message: string) => void;
  onToggleShortlist: (id: string) => void;
  onInspectMedia: (slot: MediaSlot, titleLabel: string, garmentTitle: string) => void;
  onInspectFabric?: (program: FabricSwatchProgram, colorName?: string) => void;
  onOpenEditor: (garmentIndex: number, focusSlot?: MediaSlotKey) => void;
  onOpenVideo: (garment: GarmentItem) => void;
  onExportCurrentPdf: (garmentIndex: number) => void;
  onSelectFabricCode: (fabricCode: string) => void;
  onSelectGarmentIndex?: (garmentIndex: number) => void;
  onOpenFullPrintModal: () => void;
  onExportCsv: () => void;
  onExportJson: () => void;
  onTriggerImportCsv: () => void;
  onTriggerImportJson: () => void;
  customFramingCount?: number;
  onOpenFabricColorPicker?: (garment: GarmentItem) => void;
  onOpenCropPresetModal?: () => void;
  mobileSide?: 'verso' | 'recto';
  onMobileSideChange?: (side: 'verso' | 'recto') => void;
  onCopyShareLink?: () => void;
}

const ZOOM_STEPS = [0.75, 1, 1.25, 1.5] as const;

/** Height the full bottom bar takes from the book when it sits below it, padding included */
const DOCKED_BAR_HEIGHT = 67;
/** Narrowest side margin that fits the page counter under the next arrow */
const PAGE_COUNTER_MIN_MARGIN = 56;

export const FlipbookStage: React.FC<FlipbookStageProps> = ({
  garments,
  navMap,
  demoMode = false,
  onToggleDemoMode,
  isMobile,
  pageLayout,
  onChangePageLayout,
  isTouch = false,
  mode,
  buyerViewStyle = 'book',
  onChangeBuyerViewStyle,
  meta,
  metallicTheme,
  bookPage,
  editMode,
  shortlist,
  coverCustomImage,
  showSafeZones,
  turnRequest,
  onRequestTurn,
  onChangeBookPage,
  onToggleEditMode,
  onChangeMetallicTheme,
  onToggleSafeZones,
  onDropCoverImage,
  onReplaceFile,
  onUpdateCrop,
  fabricColorImages,
  onReplaceFabricColorImage,
  onImageUploadError,
  onToggleShortlist,
  onInspectMedia,
  onInspectFabric,
  onOpenEditor,
  onOpenVideo,
  onExportCurrentPdf,
  onSelectFabricCode,
  onSelectGarmentIndex,
  onOpenFullPrintModal,
  onExportCsv,
  onExportJson,
  onTriggerImportCsv,
  onTriggerImportJson,
  customFramingCount = 0,
  onOpenFabricColorPicker,
  onOpenCropPresetModal,
  mobileSide,
  onMobileSideChange,
  onCopyShareLink,
}) => {
  const { lang } = useLanguage();
  const isVi = lang === 'vi';
  const isWorkbench = mode === 'workbench';
  const isBuyer = mode === 'buyer';
  const isPaperback = mode === 'paperback';

  const effectiveNavMap =
    navMap ?? buildCatalogueNavigationMap(garments, demoMode, fabricColorImages);
  const orderedGarments = effectiveNavMap.orderedGarments;
  const swatchPrograms = effectiveNavMap.orderedFabrics;
  const swatchSpreadCount = swatchPrograms.length;
  const productOffset = effectiveNavMap.productOffset;
  const totalSpreads = effectiveNavMap.totalSpreads;

  const [zoom, setZoom] = useState<number>(1);
  const [fitToScreen, setFitToScreen] = useState<boolean>(true);
  const [thumbnailView, setThumbnailView] = useState<boolean>(false);
  const [topControlsHovered, setTopControlsHovered] = useState<boolean>(false);
  const [topControlsFocused, setTopControlsFocused] = useState<boolean>(false);
  const [topControlsPinned, setTopControlsPinned] = useState<boolean>(false);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState<boolean>(() => Boolean(document.fullscreenElement));
  const [isPseudoFullscreen, setIsPseudoFullscreen] = useState<boolean>(false);
  const [slotSize, setSlotSize] = useState<{ w: number; h: number }>({ w: 1320, h: 720 });
  /** Room for the book and the bottom bar together: stays the same whether the bar is docked or tucked away */
  const [bookAndBarHeight, setBookAndBarHeight] = useState<number>(720);
  const [naturalBookSize, setNaturalBookSize] = useState<{ w: number; h: number }>({
    w: 1190,
    h: 842,
  });
  const [bookElement, setBookElement] = useState<HTMLDivElement | null>(null);
  const [linkCopied, setLinkCopied] = useState<boolean>(false);

  const fullscreenContainerRef = useRef<HTMLDivElement | null>(null);
  const bookViewportRef = useRef<HTMLDivElement | null>(null);
  const hideTopTimerRef = useRef<number | null>(null);
  const wheelAccumRef = useRef<{ value: number; dir: 'next' | 'prev'; lastTs: number }>({
    value: 0,
    dir: 'next',
    lastTs: 0,
  });
  const wheelCooldownUntilRef = useRef<number>(0);

  const isFullscreen = isNativeFullscreen || isPseudoFullscreen;
  const showBuyerFocusCard = isBuyer && buyerViewStyle === 'card';
  const isToolbarDocked = showBuyerFocusCard || thumbnailView;
  const topControlsVisible =
    isToolbarDocked ||
    (isWorkbench && topControlsPinned) ||
    topControlsHovered ||
    topControlsFocused;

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
        // Fallback for sandboxed iframes blocking requestFullscreen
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

  const cancelHideTopControls = useCallback(() => {
    if (hideTopTimerRef.current !== null) {
      window.clearTimeout(hideTopTimerRef.current);
      hideTopTimerRef.current = null;
    }
  }, []);

  const revealTopControls = useCallback(() => {
    cancelHideTopControls();
    setTopControlsHovered(true);
  }, [cancelHideTopControls]);

  const scheduleHideTopControls = useCallback(
    (delayMs = 220) => {
      cancelHideTopControls();
      hideTopTimerRef.current = window.setTimeout(() => {
        setTopControlsHovered(false);
        hideTopTimerRef.current = null;
      }, delayMs);
    },
    [cancelHideTopControls]
  );

  useEffect(() => () => cancelHideTopControls(), [cancelHideTopControls]);

  useEffect(() => {
    if (isPaperback) {
      setZoom(1);
      setFitToScreen(true);
      setThumbnailView(false);
      setTopControlsPinned(false);
    }
  }, [isPaperback]);

  useEffect(() => {
    if (isMobile) {
      setThumbnailView(false);
      setIsPseudoFullscreen(false);
    }
  }, [isMobile]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const inInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (e.key === 'Escape') {
        if (isPseudoFullscreen) {
          setIsPseudoFullscreen(false);
        }
        if (topControlsHovered && !topControlsPinned) {
          cancelHideTopControls();
          setTopControlsHovered(false);
          setTopControlsFocused(false);
        }
      } else if (!inInput && !isMobile && (e.key === 'f' || e.key === 'F') && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        void toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cancelHideTopControls, isMobile, isPseudoFullscreen, toggleFullscreen, topControlsHovered, topControlsPinned]);

  // Measure the available book viewport slot for clean zero-scroll Fit-to-Screen scaling
  useEffect(() => {
    const el = bookViewportRef.current;
    if (!el || isMobile || isToolbarDocked) return;

    const measureBookAndBar = () => {
      const stage = fullscreenContainerRef.current;
      if (!stage) return;
      setBookAndBarHeight(
        Math.round(stage.getBoundingClientRect().bottom - el.getBoundingClientRect().top)
      );
    };
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 120 && rect.height > 120) {
        setSlotSize({ w: rect.width, h: rect.height });
        measureBookAndBar();
      }
    };
    update();

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const cr = entry.contentRect;
        if (cr.width > 120 && cr.height > 120) {
          setSlotSize({ w: cr.width, h: cr.height });
          measureBookAndBar();
        }
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [isMobile, isToolbarDocked, isFullscreen, topControlsPinned, mode]);

  const hasThumbRail = !isPaperback && slotSize.w >= 1220;
  const thumbRailAllowance = hasThumbRail ? 80 : 0;
  const availW = Math.max(isTouch ? 200 : 360, slotSize.w - 4 - thumbRailAllowance);

  const computedFitScale = useMemo(() => {
    if (!fitToScreen || zoom !== 1) return 1;
    const availH = Math.max(isTouch ? 120 : 260, slotSize.h - (isFullscreen ? 2 : 4));
    const scaleW = availW / Math.max(640, naturalBookSize.w);
    const scaleH = availH / Math.max(360, naturalBookSize.h);
    const raw = Math.max(isTouch ? 0.15 : 0.4, Math.min(2, scaleW, scaleH));
    return Math.round(raw * 1000) / 1000;
  }, [fitToScreen, zoom, availW, slotSize.h, naturalBookSize.w, naturalBookSize.h, isFullscreen, isTouch]);

  // The bottom bar only tucks away when it costs the book size. In a narrow window the width
  // is the limit, so the full bar fits in space the book can't use.
  const widestBookHeight =
    naturalBookSize.h * Math.min(2, availW / Math.max(640, naturalBookSize.w));
  const autoHideBottomBar =
    !isTouch &&
    fitToScreen &&
    zoom === 1 &&
    widestBookHeight > bookAndBarHeight - DOCKED_BAR_HEIGHT;
  const bookSideMargin =
    (slotSize.w - thumbRailAllowance - naturalBookSize.w * computedFitScale) / 2;
  const showPageCounter = autoHideBottomBar && bookSideMargin >= PAGE_COUNTER_MIN_MARGIN;

  // Desktop mouse-wheel & trackpad scroll-to-turn-page (scoped strictly to the physical catalogue spread)
  useEffect(() => {
    if (!bookElement || isMobile || thumbnailView || showBuyerFocusCard) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target?.closest(
          'select, input, textarea, [role="dialog"], [data-stop-wheel-turn="true"]'
        )
      ) {
        return;
      }

      // If user zoomed into 100%/125%/150% and content overflows vertically, let natural scrolling read details
      const viewportEl = bookViewportRef.current;
      const hasVerticalOverflow =
        (viewportEl ? viewportEl.scrollHeight > viewportEl.clientHeight + 6 : false) ||
        document.documentElement.scrollHeight > window.innerHeight + 8;
      if (hasVerticalOverflow || zoom !== 1 || !fitToScreen) {
        return;
      }

      const absY = Math.abs(e.deltaY);
      const absX = Math.abs(e.deltaX);
      const dominantDelta = absY >= absX ? e.deltaY : e.deltaX;
      if (Math.abs(dominantDelta) < 2) return;

      const dir: 'next' | 'prev' = dominantDelta > 0 ? 'next' : 'prev';

      if (dir === 'prev' && bookPage <= 0) return;
      if (dir === 'next' && bookPage >= totalSpreads - 1) return;

      e.preventDefault();
      e.stopPropagation();

      const now = performance.now();
      if (now < wheelCooldownUntilRef.current) return;

      const prev = wheelAccumRef.current;
      const gapTooLong = now - prev.lastTs > 180;
      const reversed = prev.dir !== dir;
      const nextValue =
        gapTooLong || reversed
          ? Math.abs(dominantDelta)
          : prev.value + Math.abs(dominantDelta);

      wheelAccumRef.current = { value: nextValue, dir, lastTs: now };

      if (nextValue >= 40) {
        wheelAccumRef.current = { value: 0, dir, lastTs: now };
        wheelCooldownUntilRef.current = now + 520;
        onRequestTurn(dir);
      }
    };

    bookElement.addEventListener('wheel', handleWheel, { passive: false });
    return () => bookElement.removeEventListener('wheel', handleWheel);
  }, [bookElement, bookPage, fitToScreen, isMobile, onRequestTurn, showBuyerFocusCard, thumbnailView, totalSpreads, zoom]);

  // Tablet swipe: turns the book, or steps between products in Focus Card view
  const swipeEnabled =
    isTouch && !isMobile && !thumbnailView && (showBuyerFocusCard || (fitToScreen && zoom === 1));
  useSwipeTurn(fullscreenContainerRef, swipeEnabled, (dir) => {
    const step = dir === 'next' ? 1 : -1;
    const firstPage = showBuyerFocusCard ? productOffset : 0;
    const lastPage = showBuyerFocusCard
      ? productOffset + orderedGarments.length - 1
      : totalSpreads - 1;
    const nextPage = bookPage + step;
    if (nextPage < firstPage || nextPage > lastPage) return;
    if (showBuyerFocusCard) onChangeBookPage(nextPage);
    else onRequestTurn(dir);
  });

  const closeTopControls = useCallback(() => {
    cancelHideTopControls();
    setTopControlsHovered(false);
    setTopControlsFocused(false);
  }, [cancelHideTopControls]);

  // Touch has no mouse-leave: don't reopen the floating menu after the grid or Focus Card closes
  useEffect(() => {
    if (isTouch && isToolbarDocked) closeTopControls();
  }, [closeTopControls, isToolbarDocked, isTouch]);

  const fabricOffset = effectiveNavMap.fabricOffset;

  const getSpreadLabel = (page: number): string => {
    if (page === 0) {
      return isVi
        ? 'P.01 · Bìa & Tổng Quan CM / OEM / ODM'
        : 'P.01 · Cover & CM / OEM / ODM Overview';
    }
    if (page === 1) {
      return isVi ? 'P.02 · Mục Lục & Danh Mục Thiết Kế' : 'P.02 · Table of Contents & Directory';
    }
    if (page >= productOffset && page < productOffset + orderedGarments.length) {
      const item = orderedGarments[page - productOffset];
      const locTitle = getLocalizedGarmentCopy(item, lang).title;
      const title = isWorkbench ? locTitle : displayBuyerProductTitle(locTitle);
      return `P.${String(page + 1).padStart(2, '0')} · ${item.sku} — ${title}`;
    }
    if (page >= fabricOffset && page < fabricOffset + swatchSpreadCount) {
      const program = swatchPrograms[page - fabricOffset];
      return `P.${String(page + 1).padStart(2, '0')} · ${isVi ? 'Vải' : 'Fabric'} ${program?.fabricCode ?? ''} (${page - fabricOffset + 1}/${swatchSpreadCount})`;
    }
    if (page === totalSpreads - 2) {
      return isVi
        ? `P.${String(totalSpreads - 1).padStart(2, '0')} · Bảng Size Nữ & Nam`
        : `P.${String(totalSpreads - 1).padStart(2, '0')} · Women's & Men's Size Charts`;
    }
    return isWorkbench
      ? isVi
        ? `P.${String(totalSpreads).padStart(2, '0')} · Thông Số Studio & Lời Cảm Ơn`
        : `P.${String(totalSpreads).padStart(2, '0')} · Studio Specs & Thank You`
      : isVi
        ? `P.${String(totalSpreads).padStart(2, '0')} · Lời Cảm Ơn & Liên Hệ`
        : `P.${String(totalSpreads).padStart(2, '0')} · Thank You & Contact Us`;
  };

  const activeProduct =
    bookPage >= productOffset && bookPage < productOffset + orderedGarments.length
      ? orderedGarments[bookPage - productOffset]
      : null;
  const activeSection = getActiveSectionForSpread(bookPage, effectiveNavMap);

  const zoomPhotos = useZoomPhotos(bookViewportRef, !fitToScreen && zoom >= 1 ? zoom : null, bookPage);

  const stepZoom = (delta: number) => {
    setFitToScreen(false);
    const idx = ZOOM_STEPS.indexOf(zoom as (typeof ZOOM_STEPS)[number]);
    const currentIdx = idx === -1 ? 1 : idx;
    const nextIdx = Math.max(0, Math.min(ZOOM_STEPS.length - 1, currentIdx + delta));
    setZoom(ZOOM_STEPS[nextIdx]);
  };

  const toggleFitMode = () => {
    if (fitToScreen && zoom === 1) {
      setFitToScreen(false);
      setZoom(1);
    } else {
      setZoom(1);
      setFitToScreen(true);
    }
  };

  const pageHandlers = useStableHandlers({
    onGoToPage: onChangeBookPage,
    onChangeMetallicTheme,
    onDropCoverImage,
    onReplaceFile,
    onUpdateCrop,
    onReplaceFabricColorImage,
    onImageUploadError,
    onToggleShortlist,
    onInspectMedia,
    onInspectFabric,
    onOpenEditor,
    onOpenVideo,
    onExportCurrentPdf,
    onSelectFabricCode,
    onExportCsv,
    onExportJson,
    onTriggerImportCsv,
    onTriggerImportJson,
    onOpenFabricColorPicker,
  });

  const renderSpread = useCallback(
    (pageIndex: number, side: SpreadLeafSide, isPreviewLayer: boolean) => (
      <SpreadPages
        pageIndex={pageIndex}
        totalSpreads={totalSpreads}
        garments={orderedGarments}
        navMap={effectiveNavMap}
        demoMode={demoMode}
        meta={meta}
        metallicTheme={metallicTheme}
        editMode={editMode && isWorkbench}
        isWorkbench={isWorkbench}
        paperbackMode={isPaperback}
        shortlist={shortlist}
        coverCustomImage={coverCustomImage}
        showSafeZones={isWorkbench ? showSafeZones : false}
        side={side}
        isPreviewLayer={isPreviewLayer}
        fabricColorImages={fabricColorImages}
        {...pageHandlers}
      />
    ),
    [
      totalSpreads,
      orderedGarments,
      effectiveNavMap,
      demoMode,
      isWorkbench,
      isPaperback,
      meta,
      metallicTheme,
      editMode,
      shortlist,
      coverCustomImage,
      showSafeZones,
      fabricColorImages,
      pageHandlers,
    ]
  );

  const renderMobileStaticPage = useCallback(
    (page: number, leafSide?: SpreadLeafSide, isPreviewLayer?: boolean) =>
      renderSpread(page, leafSide ?? 'full', Boolean(isPreviewLayer)),
    [renderSpread]
  );

  if (isMobile) {
    return (
      <MobileCatalogueView
        garments={orderedGarments}
        navMap={effectiveNavMap}
        activeSection={activeSection}
        demoMode={demoMode}
        onToggleDemoMode={!isPaperback ? onToggleDemoMode : undefined}
        bookPage={bookPage}
        totalSpreads={totalSpreads}
        productOffset={productOffset}
        mode={mode}
        editMode={editMode && isWorkbench}
        showSafeZones={isWorkbench ? showSafeZones : false}
        onToggleSafeZones={isWorkbench ? onToggleSafeZones : undefined}
        customFramingCount={customFramingCount}
        fabricColorImages={fabricColorImages}
        getSpreadLabel={getSpreadLabel}
        renderStaticPage={renderMobileStaticPage}
        onChangeBookPage={onChangeBookPage}
        onToggleEditMode={onToggleEditMode}
        onOpenCropPresetModal={onOpenCropPresetModal}
        onOpenPrintPdf={() =>
          activeProduct ? onExportCurrentPdf(activeProduct.index) : onOpenFullPrintModal()
        }
        printPdfLabel={
          activeProduct
            ? isVi
              ? `In ${activeProduct.sku}`
              : `Print ${activeProduct.sku}`
            : isVi
              ? 'In PDF'
              : 'Print PDF'
        }
        initialSide={mobileSide}
        onSideChange={onMobileSideChange}
        onCopyShareLink={onCopyShareLink}
        pageLayout={pageLayout}
        onChangePageLayout={onChangePageLayout}
        isTouch={isTouch}
      />
    );
  }

  const desktopTopControls = isPaperback ? (
    <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#4A4740]">
      <button
        type="button"
        onClick={() => onRequestTurn('prev')}
        className="inline-flex items-center gap-1.5 border border-[#D4CFC3] bg-[#FAF8F3] px-3 py-1.5 font-medium text-[#22201C] transition-colors hover:border-[#22201C] whitespace-nowrap cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>{isVi ? 'Trang Trước' : 'Previous Page'}</span>
      </button>

      <div className="min-w-0 flex-1 text-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#6B675E] tabular-nums">
          {isVi ? 'Trang' : 'Folio'} {String(bookPage + 1).padStart(2, '0')} / {String(totalSpreads).padStart(2, '0')}
        </p>
        <p className="mt-0.5 truncate font-serif text-sm italic text-[#2D2B27]">
          {getSpreadLabel(bookPage)}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggleFitMode}
          className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
            fitToScreen && zoom === 1
              ? 'border-[#22201C] bg-[#22201C] text-white'
              : 'border-[#D4CFC3] bg-[#FAF8F3] text-[#22201C] hover:border-[#22201C]'
          }`}
        >
          <Scan className="h-3 w-3" />
          <span>{fitToScreen && zoom === 1 ? (isVi ? 'Vừa Khung' : 'Fit') : '100%'}</span>
        </button>

        <button
          type="button"
          onClick={() => void toggleFullscreen()}
          className="inline-flex items-center gap-1.5 border border-[#D4CFC3] bg-[#FAF8F3] px-2.5 py-1.5 text-[11px] font-medium text-[#22201C] transition-colors hover:border-[#22201C] whitespace-nowrap cursor-pointer"
        >
          {isFullscreen ? <Minimize className="h-3.5 w-3.5" /> : <Maximize className="h-3.5 w-3.5" />}
          <span>{isFullscreen ? (isVi ? 'Thu Nhỏ' : 'Exit Full') : isVi ? 'Toàn Màn Hình' : 'Fullscreen'}</span>
        </button>

        <button
          type="button"
          onClick={() => onRequestTurn('next')}
          className="inline-flex items-center gap-1.5 border border-[#D4CFC3] bg-[#FAF8F3] px-3 py-1.5 font-medium text-[#22201C] transition-colors hover:border-[#22201C] whitespace-nowrap cursor-pointer"
        >
          <span>{isVi ? 'Trang Sau' : 'Next Page'}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  ) : (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E5E5] pb-2.5 text-xs [@media(max-height:480px)]:gap-1.5 [@media(max-height:480px)]:pb-1.5">
        <div className="flex flex-wrap items-center gap-2.5">
          {!showBuyerFocusCard && (
            <>
              <button
                type="button"
                onClick={() => {
                  setThumbnailView(false);
                  onRequestTurn('prev');
                }}
                className="inline-flex items-center gap-1.5 border border-[#E5E5E5] bg-white px-3 py-1.5 font-medium text-[#0A0A0A] transition-colors hover:border-[#0A0A0A] whitespace-nowrap cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>{isVi ? 'Trước' : 'Prev'}</span>
              </button>

              <label className="flex items-center gap-2 font-mono text-xs text-[#0A0A0A]">
                <BookOpen className="h-3.5 w-3.5 text-[var(--metallic-strong)]" />
                <span className="sr-only">{isVi ? 'Chuyển đến trang đôi' : 'Jump to catalogue spread'}</span>
                <select
                  value={bookPage}
                  onChange={(e) => {
                    setThumbnailView(false);
                    onChangeBookPage(Number(e.target.value));
                  }}
                  className="max-w-[230px] sm:max-w-[330px] border border-[#E5E5E5] bg-white px-2.5 py-1.5 font-mono text-xs text-[#0A0A0A] focus:border-[#0A0A0A] focus:outline-none cursor-pointer"
                >
                  {Array.from({ length: totalSpreads }, (_, i) => (
                    <option key={i} value={i}>
                      {getSpreadLabel(i)}
                    </option>
                  ))}
                </select>
                <span className="text-[#737373] tabular-nums whitespace-nowrap">
                  / {String(totalSpreads).padStart(2, '0')}
                </span>
              </label>

              <button
                type="button"
                onClick={() => {
                  setThumbnailView(false);
                  onRequestTurn('next');
                }}
                className="inline-flex items-center gap-1.5 border border-[#E5E5E5] bg-white px-3 py-1.5 font-medium text-[#0A0A0A] transition-colors hover:border-[#0A0A0A] whitespace-nowrap cursor-pointer"
              >
                <span>{isVi ? 'Sau' : 'Next'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          {isBuyer && onChangeBuyerViewStyle && (
            <div
              role="group"
              aria-label={isVi ? 'Bố cục Ấn bản Web' : 'Web Edition view layout'}
              className="inline-flex items-center border border-[#DCDAD3] bg-white p-0.5"
            >
              <button
                type="button"
                onClick={() => onChangeBuyerViewStyle('book')}
                aria-pressed={buyerViewStyle === 'book'}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  buyerViewStyle === 'book'
                    ? 'bg-[#0A0A0A] text-white'
                    : 'text-[#55534E] hover:text-[#0A0A0A]'
                }`}
              >
                <BookOpen className="h-3 w-3" />
                <span>{isVi ? 'Sách 2 Trang' : '2-Page Book'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setThumbnailView(false);
                  if (
                    bookPage < productOffset ||
                    bookPage >= productOffset + orderedGarments.length
                  ) {
                    onChangeBookPage(productOffset);
                  }
                  onChangeBuyerViewStyle('card');
                }}
                aria-pressed={buyerViewStyle === 'card'}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  buyerViewStyle === 'card'
                    ? 'bg-[#0A0A0A] text-white'
                    : 'text-[#55534E] hover:text-[#0A0A0A]'
                }`}
              >
                <LayoutGrid className="h-3 w-3" />
                <span>{isVi ? 'Thẻ Chi Tiết' : 'Focus Card'}</span>
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!showBuyerFocusCard && (
            <button
              type="button"
              onClick={() => setThumbnailView((v) => !v)}
              className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                thumbnailView
                  ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white'
                  : 'border-[#E5E5E5] bg-white text-[#404040] hover:border-[#0A0A0A]'
              }`}
            >
              <Grid className="h-3 w-3" />
              <span>
                {thumbnailView
                  ? isVi
                    ? 'Đóng Lưới'
                    : 'Close Grid'
                  : isVi
                    ? 'Lưới Trang'
                    : 'Thumbnails'}
              </span>
            </button>
          )}

          {isWorkbench && (
            <>
              <button
                type="button"
                onClick={onToggleSafeZones}
                title={
                  isVi
                    ? 'Bật/tắt đường căn lề in và gáy sách'
                    : 'Toggle print safe-zone and inner binding gutter guides'
                }
                className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  showSafeZones
                    ? 'border-[#0A0A0A] bg-[#FAFAFA] text-[#0A0A0A]'
                    : 'border-[#E5E5E5] bg-white text-[#525252] hover:border-[#0A0A0A]'
                }`}
              >
                <Ruler className="h-3 w-3" />
                <span>{isVi ? 'Đường Căn Lề' : 'Gutter Guides'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleEditMode}
                title={
                  isVi
                    ? 'Nhấn vào khung ảnh để thay ảnh thay vì phóng to'
                    : 'Click plates to replace images instead of inspecting'
                }
                className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  editMode
                    ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white'
                    : 'border-[#E5E5E5] bg-white text-[#525252] hover:border-[#0A0A0A]'
                }`}
              >
                <Replace className="h-3 w-3" />
                <span>
                  {editMode
                    ? isVi
                      ? 'Thay Ảnh: Bật'
                      : 'Replace: On'
                    : isVi
                      ? 'Thay Ảnh'
                      : 'Replace'}
                </span>
              </button>

              {onOpenCropPresetModal && (
                <button
                  type="button"
                  onClick={onOpenCropPresetModal}
                  title={
                    isVi
                      ? 'Nhập hoặc xuất thông số cắt, dịch chuyển và thu phóng ảnh'
                      : 'Import or export crop, pan, and zoom values'
                  }
                  className="inline-flex items-center gap-1.5 border border-[#E5E5E5] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#404040] transition-colors hover:border-[#0A0A0A] hover:text-[#0A0A0A] whitespace-nowrap cursor-pointer"
                >
                  <Crop className="h-3 w-3" />
                  <span className="tabular-nums">
                    {customFramingCount > 0
                      ? `${isVi ? 'Cắt Khung I/O' : 'Crops I/O'} (${customFramingCount})`
                      : isVi
                        ? 'Cắt Khung I/O'
                        : 'Crops I/O'}
                  </span>
                </button>
              )}
            </>
          )}

          {!showBuyerFocusCard && (
            <div className="flex items-center border border-[#E5E5E5] bg-white">
              <button
                type="button"
                onClick={toggleFitMode}
                title={
                  fitToScreen && zoom === 1
                    ? isVi
                      ? 'Chuyển sang tỷ lệ đọc 100% có thể cuộn'
                      : 'Switch to full 100% scrollable reading scale'
                    : isVi
                      ? 'Tự động thu vừa trang đôi trong màn hình'
                      : 'Auto-fit spread inside screen'
                }
                className={`border-r border-[#EFEFEF] px-2 py-1 text-[10.5px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  fitToScreen && zoom === 1
                    ? 'bg-[#0A0A0A] text-white'
                    : 'text-[#404040] hover:bg-[#FAFAFA] hover:text-[#0A0A0A]'
                }`}
              >
                {isVi ? 'Vừa Khung' : 'Fit'}
              </button>
              <button
                type="button"
                onClick={() => stepZoom(-1)}
                disabled={!fitToScreen && zoom <= ZOOM_STEPS[0]}
                aria-label={isVi ? 'Thu nhỏ' : 'Zoom out'}
                className="p-1.5 text-[#404040] hover:text-[#0A0A0A] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setFitToScreen(false);
                  setZoom(1);
                }}
                title={
                  isVi
                    ? 'Xem ở tỷ lệ 100% sắc nét (cuộn dọc để đọc chi tiết)'
                    : 'View at native 100% crisp scale (scroll vertically to read details)'
                }
                className={`border-x border-[#EFEFEF] px-2 py-1 font-mono text-[11px] tabular-nums cursor-pointer ${
                  !fitToScreen && zoom === 1
                    ? 'bg-[#F5F4F0] font-semibold text-[#0A0A0A]'
                    : 'text-[#0A0A0A] hover:bg-[#FAFAFA]'
                }`}
              >
                {fitToScreen && zoom === 1
                  ? `${Math.round(computedFitScale * 100)}%`
                  : `${Math.round(zoom * 100)}%`}
              </button>
              <button
                type="button"
                onClick={() => stepZoom(1)}
                disabled={zoom >= ZOOM_STEPS[ZOOM_STEPS.length - 1]}
                aria-label={isVi ? 'Phóng to' : 'Zoom in'}
                className="p-1.5 text-[#404040] hover:text-[#0A0A0A] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              {(!fitToScreen || zoom !== 1) && (
                <button
                  type="button"
                  onClick={() => {
                    setZoom(1);
                    setFitToScreen(true);
                  }}
                  title={isVi ? 'Đặt lại vừa màn hình' : 'Reset to Fit Screen'}
                  aria-label={isVi ? 'Đặt lại thu phóng vừa màn hình' : 'Reset zoom to Fit Screen'}
                  className="border-l border-[#EFEFEF] p-1.5 text-[#525252] hover:text-[#0A0A0A] cursor-pointer"
                >
                  <Maximize2 className="h-3 w-3" />
                </button>
              )}
            </div>
          )}

          {!showBuyerFocusCard && (
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              title={
                isFullscreen
                  ? isVi
                    ? 'Thoát toàn màn hình (Esc / F)'
                    : 'Exit Fullscreen (Esc / F)'
                  : isVi
                    ? 'Xem toàn màn hình (F)'
                    : 'Enter Fullscreen view (F)'
              }
              className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                isFullscreen
                  ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white'
                  : 'border-[#E5E5E5] bg-white text-[#404040] hover:border-[#0A0A0A] hover:text-[#0A0A0A]'
              }`}
            >
              {isFullscreen ? <Minimize className="h-3 w-3" /> : <Maximize className="h-3 w-3" />}
              <span>
                {isFullscreen
                  ? isVi
                    ? 'Thu Nhỏ'
                    : 'Exit Full'
                  : isVi
                    ? 'Toàn Màn Hình'
                    : 'Fullscreen'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              activeProduct ? onExportCurrentPdf(activeProduct.index) : onOpenFullPrintModal()
            }
            className="inline-flex items-center gap-1.5 border border-[#0A0A0A] bg-white px-3 py-1.5 text-[11px] font-medium text-[#0A0A0A] transition-colors hover:bg-[#0A0A0A] hover:text-white whitespace-nowrap cursor-pointer"
          >
            <Printer className="h-3 w-3" />
            <span>
              {activeProduct
                ? isVi
                  ? `In ${activeProduct.sku}`
                  : `Print ${activeProduct.sku}`
                : isVi
                  ? 'In PDF'
                  : 'Print PDF'}
            </span>
          </button>

          {isWorkbench && !isToolbarDocked && (
            <button
              type="button"
              onClick={() => setTopControlsPinned((v) => !v)}
              aria-pressed={topControlsPinned}
              title={
                topControlsPinned
                  ? isVi
                    ? 'Bỏ ghim thanh công cụ (tự ẩn)'
                    : 'Unpin toolbar (auto-fade)'
                  : isVi
                    ? 'Ghim thanh công cụ luôn hiển thị'
                    : 'Pin toolbar visible'
              }
              className={`inline-flex items-center gap-1 border px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                topControlsPinned
                  ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white'
                  : 'border-[#E5E5E5] bg-white text-[#525252] hover:border-[#0A0A0A] hover:text-[#0A0A0A]'
              }`}
            >
              {topControlsPinned ? <PinOff className="h-3 w-3" /> : <Pin className="h-3 w-3" />}
              <span className="hidden xl:inline">
                {topControlsPinned ? (isVi ? 'Bỏ Ghim' : 'Unpin') : isVi ? 'Ghim' : 'Pin'}
              </span>
            </button>
          )}
        </div>
      </div>

      {!showBuyerFocusCard && (
        <div className="pt-2">
          <SectionWayfinderBar
            activeSection={activeSection}
            activeCategory={activeProduct?.category ?? null}
            navMap={effectiveNavMap}
            demoMode={demoMode}
            showSections={isTouch}
            onToggleDemoMode={!isPaperback ? onToggleDemoMode : undefined}
            onSelectSpread={(page) => {
              setThumbnailView(false);
              onChangeBookPage(page);
            }}
          />
        </div>
      )}
    </>
  );

  const handleCopyLinkClick = () => {
    onCopyShareLink?.();
    setLinkCopied(true);
    window.setTimeout(() => setLinkCopied(false), 1800);
  };

  const stageBg = isPaperback ? 'bg-[#EFECE5]' : isBuyer ? 'bg-[#F7F6F2]' : 'bg-white';
  const stageViewportClasses =
    isTouch && (!isFullscreen || isToolbarDocked)
      ? `min-h-0 flex-1 ${stageBg} ${
          isToolbarDocked
            ? 'overflow-y-auto overscroll-contain pb-5 pt-2'
            : 'flex flex-col overflow-hidden'
        }`
    : isToolbarDocked
    ? isPaperback
      ? 'min-h-[calc(100vh-3.25rem)] bg-[#EFECE5] pb-5 pt-2'
      : isBuyer
        ? 'min-h-[calc(100vh-3.25rem)] bg-[#F7F6F2] pb-5 pt-2'
        : 'pb-5 pt-2'
    : isFullscreen
      ? `fixed inset-0 z-50 flex h-dvh w-screen flex-col ${isTouch ? 'overflow-hidden' : 'overflow-clip'} ${
          isPaperback ? 'bg-[#EFECE5]' : 'bg-[#F7F6F2]'
        }`
      : `flex flex-col ${
          fitToScreen && zoom === 1
            ? `overflow-clip ${isWorkbench ? 'h-[calc(100dvh-5.25rem)]' : 'h-[calc(100dvh-3.25rem)]'}`
            : `min-h-[calc(100dvh-3.25rem)]`
        } ${stageBg}`;

  // overflow-clip, not hidden: focusing a chapter in the tucked-away bottom bar must not scroll the stage
  return (
    <div ref={fullscreenContainerRef} className={stageViewportClasses}>
      <section
        aria-label={
          isPaperback
            ? isVi
              ? 'Xem trước Ấn bản In'
              : 'Print Edition catalogue preview'
            : isBuyer
              ? isVi
                ? 'Catalogue điện tử Ấn bản Web'
                : 'Web Edition digital catalogue'
              : isVi
                ? 'Sách lật Studio'
                : 'Studio page-curl catalogue'
        }
        className={`relative mx-auto flex w-full flex-1 min-h-0 flex-col justify-between ${
          isFullscreen ? 'max-w-[1840px] px-1.5 sm:px-2.5 lg:px-3' : `${isToolbarDocked ? 'max-w-[1620px]' : 'max-w-[2200px]'} px-2 sm:px-3 lg:px-5`
        } ${
          isToolbarDocked
            ? 'py-3 lg:py-4'
            : isTouch
              ? ''
              : `${isFullscreen ? 'pt-0.5' : 'pt-1'} ${
                  autoHideBottomBar ? 'pb-0' : isFullscreen ? 'pb-0.5' : 'pb-1.5'
                }`
        }`}
      >
        {/* ====================================================================
            TOP CONTROL BAR — DOCKED IN FOCUS/GRID VIEW, AUTO-FADE OVERLAY IN BOOK VIEW
            ==================================================================== */}
        {isToolbarDocked ? (
          <div className="mb-4 border-b border-[#E5E5E5] pb-1">{desktopTopControls}</div>
        ) : (
          <>
            {/* Dedicated Center-Top Arrow-Down Trigger Zone + Top-Right Quick Controls */}
            {!topControlsVisible && !isTouch && (
              <div
                onMouseEnter={revealTopControls}
                onMouseLeave={() => scheduleHideTopControls(220)}
                className="pointer-events-auto absolute top-0 left-1/2 z-30 -translate-x-1/2 px-4 pt-1 pb-2"
              >
                <button
                  type="button"
                  onClick={revealTopControls}
                  title={isVi ? 'Di chuột hoặc nhấn để mở thanh điều khiển' : 'Hover or click to open menu'}
                  aria-label={isVi ? 'Mở menu điều khiển phía trên' : 'Open top catalogue menu'}
                  className={`flex items-center justify-center rounded-full border backdrop-blur-sm transition-all duration-200 shadow-sm cursor-pointer h-6 w-6 ${
                    isPaperback
                      ? 'border-[#D4CFC3] bg-[#FAF8F3]/90 text-[#4A4740] hover:border-[#22201C] hover:text-[#22201C]'
                      : 'border-[#DCDAD3] bg-white/90 text-[#55534E] hover:border-[#0A0A0A] hover:text-[#0A0A0A]'
                  }`}
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {!topControlsVisible && !isTouch && (
              <div className="pointer-events-none absolute inset-x-0 top-1 z-30 mx-auto flex max-w-[1620px] justify-end gap-1.5 px-2 sm:px-3 lg:px-5">
                {!isPaperback && onCopyShareLink && (
                  <button
                    type="button"
                    onClick={handleCopyLinkClick}
                    title={
                      isVi
                        ? 'Sao chép liên kết trực tiếp đến trang này'
                        : 'Copy direct share link to this exact style / spread'
                    }
                    aria-label={isVi ? 'Sao chép liên kết chia sẻ' : 'Copy share link'}
                    className={`pointer-events-auto inline-flex h-7 w-7 items-center justify-center border backdrop-blur-sm transition-all duration-200 cursor-pointer ${
                      linkCopied
                        ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white'
                        : 'border-[#DCDAD3] bg-white/85 text-[#55534E] hover:border-[#0A0A0A] hover:text-[#0A0A0A] hover:opacity-100'
                    }`}
                  >
                    {linkCopied ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
                  </button>
                )}

                <div className="pointer-events-auto">
                  <PageLayoutToggle value={pageLayout} onChange={onChangePageLayout} />
                </div>

                <button
                  type="button"
                  onClick={toggleFitMode}
                  aria-label={
                    fitToScreen && zoom === 1
                      ? isVi ? 'Xem 100%' : 'View at 100%'
                      : isVi ? 'Vừa màn hình' : 'Fit to screen'
                  }
                  title={
                    fitToScreen && zoom === 1
                      ? isVi
                        ? 'Đang thu vừa màn hình — nhấn để xem tỷ lệ 100% nguyên bản'
                        : 'Fitted to screen — click to inspect at 100% native scale'
                      : isVi
                        ? 'Nhấn để tự động thu vừa trang đôi vào màn hình'
                        : 'Click to auto-fit spread inside screen'
                  }
                  className={`pointer-events-auto inline-flex h-7 w-7 items-center justify-center border backdrop-blur-sm transition-all duration-200 cursor-pointer ${
                    fitToScreen && zoom === 1
                      ? isPaperback
                        ? 'border-[#D4CFC3] bg-[#FAF8F3]/85 text-[#4A4740] hover:border-[#22201C] hover:opacity-100'
                        : 'border-[#DCDAD3] bg-white/85 text-[#55534E] hover:border-[#0A0A0A] hover:opacity-100'
                      : 'border-[#0A0A0A] bg-[#0A0A0A] text-white'
                  }`}
                >
                  {fitToScreen && zoom === 1 ? <ZoomIn className="h-3.5 w-3.5" /> : <ZoomOut className="h-3.5 w-3.5" />}
                </button>

                <button
                  type="button"
                  onClick={() => void toggleFullscreen()}
                  title={
                    isFullscreen
                      ? isVi
                        ? 'Thu nhỏ (Esc)'
                        : 'Exit Fullscreen (Esc)'
                      : isVi
                        ? 'Toàn Màn Hình (F)'
                        : 'Fullscreen View (F)'
                  }
                  aria-label={
                    isFullscreen
                      ? isVi
                        ? 'Thoát toàn màn hình'
                        : 'Exit Fullscreen'
                      : isVi
                        ? 'Vào chế độ toàn màn hình'
                        : 'Enter Fullscreen'
                  }
                  className={`pointer-events-auto inline-flex h-7 w-7 items-center justify-center border backdrop-blur-sm transition-all duration-200 cursor-pointer ${
                    isFullscreen
                      ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white'
                      : isPaperback
                        ? 'border-[#D4CFC3] bg-[#FAF8F3]/85 text-[#4A4740] hover:border-[#22201C] hover:text-[#22201C] hover:opacity-100'
                        : 'border-[#DCDAD3] bg-white/85 text-[#55534E] hover:border-[#0A0A0A] hover:text-[#0A0A0A] hover:opacity-100'
                  }`}
                >
                  {isFullscreen ? <Minimize className="h-3.5 w-3.5" /> : <Maximize className="h-3.5 w-3.5" />}
                </button>
              </div>
            )}

            {/* Touch: a tap outside only closes the menu, without opening the photo beneath */}
            {isTouch && topControlsVisible && !topControlsPinned && (
              <div aria-hidden="true" onClick={closeTopControls} className="fixed inset-0 z-[39]" />
            )}

            {/* Auto-Fading Floating Controls Overlay (Opens from center-top indicator; hides promptly on mouse leave) */}
            <div
              onMouseEnter={revealTopControls}
              onMouseLeave={() => scheduleHideTopControls(220)}
              onFocusCapture={() => {
                cancelHideTopControls();
                setTopControlsFocused(true);
              }}
              onBlurCapture={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setTopControlsFocused(false);
                }
              }}
              className={`${
                isWorkbench && topControlsPinned
                  ? 'relative mb-2 shrink-0'
                  : 'absolute inset-x-2 top-2 z-40 max-h-[calc(100%-3.5rem)] overflow-y-auto overscroll-contain sm:inset-x-6 lg:inset-x-10'
              } border backdrop-blur-md transition-all duration-150 ${
                isPaperback
                  ? 'border-[#D4CFC3] bg-[#FAF8F3]/95 px-4 py-2.5 shadow-[0_12px_30px_rgba(28,25,20,0.09)]'
                  : 'border-[#DCDAD3] bg-white/95 px-4 pt-3 pb-0.5 [@media(max-height:480px)]:pt-1.5 shadow-[0_14px_34px_rgba(0,0,0,0.08)]'
              } ${
                topControlsVisible
                  ? 'translate-y-0 opacity-100 pointer-events-auto'
                  : '-translate-y-2 opacity-0 pointer-events-none'
              }`}
            >
              {desktopTopControls}
            </div>
          </>
        )}

        {/* ====================================================================
            STAGE CONTENT: FOCUS CARD | THUMBNAIL GRID | 3D PAGE-CURL BOOK
            ==================================================================== */}
        {showBuyerFocusCard ? (
          <ProductShowcasePage
            garment={activeProduct ?? orderedGarments[0]}
            garments={orderedGarments}
            navMap={effectiveNavMap}
            demoMode={demoMode}
            shortlist={shortlist}
            onToggleShortlist={onToggleShortlist}
            onSelectSpread={(page) => {
              if (page < productOffset || page >= productOffset + orderedGarments.length) {
                onChangeBuyerViewStyle?.('book');
              }
              onChangeBookPage(page);
            }}
            onSelectGarment={(index) => {
              if (onSelectGarmentIndex) {
                onSelectGarmentIndex(index);
              } else {
                const match = orderedGarments.find((g) => g.index === index);
                onChangeBookPage(
                  match ? effectiveNavMap.garmentPageById.get(match.id) ?? productOffset : productOffset
                );
              }
            }}
            onSelectFabricCode={(fabricCode) => {
              onChangeBuyerViewStyle?.('book');
              onSelectFabricCode(fabricCode);
            }}
            onInspectMedia={onInspectMedia}
          />
        ) : !isPaperback && thumbnailView ? (
          <div className="border border-[#E5E5E5] bg-[#FAFAFA] p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E5E5] pb-3">
              <div>
                <h2 className="font-sans text-lg font-semibold tracking-tight text-[#0A0A0A]">
                  {isVi
                    ? `Toàn Bộ ${totalSpreads} Trang Đôi Khổ Ngang`
                    : `All ${totalSpreads} Two-Page Landscape Spreads`}
                </h2>
                <p className="text-xs text-[#525252]">
                  {isVi
                    ? 'Chọn bất kỳ trang thu nhỏ nào (Trái | Gáy | Phải) để mở trực tiếp trong sách lật.'
                    : 'Select any spread thumbnail (Verso | Spine | Recto) to jump directly in the flipbook.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setThumbnailView(false)}
                className="border border-[#0A0A0A] bg-[#0A0A0A] px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
              >
                {isVi ? 'Quay Lại Sách Lật' : 'Return to Flipbook'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {Array.from({ length: totalSpreads }, (_, i) => {
                const isCurrent = i === bookPage;
                const isProduct = i >= productOffset && i < productOffset + orderedGarments.length;
                const product = isProduct ? orderedGarments[i - productOffset] : null;
                const isSwatch = i >= fabricOffset && i < fabricOffset + swatchSpreadCount;
                const swatchProgram = isSwatch ? swatchPrograms[i - fabricOffset] : null;
                const swatchHero = swatchProgram
                  ? getPreferredFactoryFabricImage(swatchProgram.fabricCode, fabricColorImages)
                  : undefined;
                const firstColor = swatchProgram?.factoryColors[0];
                const colorImage = firstColor
                  ? fabricColorImages[getFactoryColorImageKey(swatchProgram.fabricCode, firstColor.colorName)] ??
                    firstColor.swatchImageUrl
                  : undefined;

                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      onChangeBookPage(i);
                      setThumbnailView(false);
                    }}
                    className={`group flex flex-col border bg-white p-2 text-left transition-colors cursor-pointer ${
                      isCurrent
                        ? 'border-[#0A0A0A] ring-1 ring-[#0A0A0A]'
                        : 'border-[#E2E2E2] hover:border-[#0A0A0A]'
                    }`}
                  >
                    <div className="relative grid aspect-[16/10] w-full grid-cols-2 border border-[#EBEBEB] bg-white overflow-hidden">
                      <div className="relative flex items-center justify-center border-r border-[#E0E0E0] bg-[#FCFCFC] p-1.5">
                        <div className="spine-verso-shadow pointer-events-none absolute inset-y-0 right-0 w-2" />
                        {i === 0 ? (
                          <span className="font-sans text-[9px] font-semibold text-[#0A0A0A] text-center">
                            DREAM TOMORROW
                          </span>
                        ) : i === 1 ? (
                          <span className="font-mono text-[8px] text-[#525252]">
                            {isVi ? 'MỤC LỤC · NAM' : 'TOC · MEN'}
                          </span>
                        ) : isSwatch ? (
                          swatchHero ? (
                            <CataloguePhoto
                              src={phoneCopyUrl(swatchHero.imageUrl)}
                              alt={`${swatchProgram?.fabricCode ?? 'Fabric'} swatch`}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="font-mono text-[8px] text-[#525252]">
                              {swatchProgram?.fabricCode ?? (isVi ? 'VẢI' : 'FABRIC')}
                            </span>
                          )
                        ) : product ? (
                          product.media.hero.url ? (
                            <CataloguePhoto
                              src={phoneCopyUrl(product.media.hero.url)}
                              alt={product.sku}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="font-mono text-[8px] font-medium text-[#525252]">
                              {product.sku}
                            </span>
                          )
                        ) : i === totalSpreads - 2 ? (
                          <span className="font-mono text-[8px] text-[#525252]">
                            {isVi ? 'SIZE NỮ' : 'WOMEN SIZE'}
                          </span>
                        ) : (
                          <CataloguePhoto
                            src={phoneCopyUrl(CLOSING_ATELIER_ILLUSTRATION)}
                            alt={isVi ? 'Trang kết Atelier' : 'Closing Atelier Colophon'}
                            loading="lazy"
                            className="h-full w-full scale-[1.12] object-cover"
                          />
                        )}
                      </div>

                      <div className="relative flex flex-col items-center justify-center bg-white p-1.5">
                        <div className="spine-recto-shadow pointer-events-none absolute inset-y-0 left-0 w-2" />
                        {i === 0 ? (
                          coverCustomImage ? (
                            <CataloguePhoto
                              src={coverCustomImage}
                              alt="Cover"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <img
                              src={BRAND_LOGO_PATH}
                              alt="DT"
                              className="h-5 w-auto object-contain"
                            />
                          )
                        ) : i === 1 ? (
                          <span className="font-mono text-[8px] text-[#525252]">
                            {isVi ? 'DANH MỤC · NỮ' : 'INDEX · WOMEN'}
                          </span>
                        ) : isSwatch ? (
                          colorImage ? (
                            <CataloguePhoto
                              src={phoneCopyUrl(colorImage)}
                              alt={`${swatchProgram?.fabricCode ?? 'Fabric'} colorway`}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="font-mono text-[8px] text-[#737373]">
                              {swatchProgram?.factoryColors.length ?? 0} {isVi ? 'MÀU' : 'COLORWAYS'}
                            </span>
                          )
                        ) : product ? (
                          <div className="w-full space-y-1 px-1">
                            <div className="grid grid-cols-2 gap-1">
                              <div className="aspect-[4/3] border border-[#EAEAEA] bg-[#FAFAFA]" />
                              <div className="aspect-[4/3] border border-[#EAEAEA] bg-[#FAFAFA]" />
                            </div>
                            <div className="h-1 w-3/4 bg-[#E5E5E5]" />
                            <div className="h-1 w-1/2 bg-[#EFEFEF]" />
                          </div>
                        ) : i === totalSpreads - 2 ? (
                          <span className="font-mono text-[8px] text-[#525252]">
                            {isVi ? 'SIZE NAM' : 'MEN SIZE'}
                          </span>
                        ) : (
                          <span className="font-mono text-[8px] text-[#525252]">
                            {isVi ? 'CẢM ƠN' : 'THANK YOU'}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-2 flex items-baseline justify-between gap-1">
                      <span className="font-mono text-[10px] font-semibold text-[#0A0A0A] tabular-nums">
                        {isVi ? 'Tr.' : 'Sp.'} {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="truncate font-mono text-[9.5px] text-[#737373]">
                        {product
                          ? product.sku
                          : i === 0
                            ? isVi
                              ? 'BÌA'
                              : 'COVER'
                            : i === 1
                              ? isVi
                                ? 'MỤC LỤC'
                                : 'TOC'
                              : isSwatch
                                ? swatchProgram?.fabricCode ?? (isVi ? 'VẢI' : 'FABRIC')
                                : i === totalSpreads - 2
                                  ? 'SIZE'
                                  : isVi
                                    ? 'CUỐI'
                                    : 'END'}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[10.5px] text-[#404040]">
                      {product
                        ? (() => {
                            const locTitle = getLocalizedGarmentCopy(product, lang).title;
                            return isWorkbench ? locTitle : displayBuyerProductTitle(locTitle);
                          })()
                        : i === 0
                          ? isVi
                            ? 'Thương Hiệu & CM/OEM/ODM'
                            : 'Brand & CM/OEM/ODM'
                          : i === 1
                            ? isVi
                              ? 'Danh Mục Thiết Kế'
                              : 'Style Directory'
                            : isSwatch
                              ? isVi
                                ? `${swatchProgram?.factoryColors.length ?? 0} màu sắc · 1 dòng vải`
                                : `${swatchProgram?.factoryColors.length ?? 0} colorways · 1 fabric family`
                              : i === totalSpreads - 2
                                ? isVi
                                  ? 'Bảng Size Nữ & Nam'
                                  : "Women's & Men's Size Charts"
                                : isWorkbench
                                  ? isVi
                                    ? 'Thông Số Studio & Lời Cảm Ơn'
                                    : 'Studio Specs & Thank You'
                                  : isVi
                                    ? 'Lời Cảm Ơn & Liên Hệ'
                                    : 'Thank You & Contact Us'}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="relative flex min-h-0 flex-1">
          <div
            ref={bookViewportRef}
            className={`relative flex min-h-0 min-w-0 flex-1 items-center ${
              fitToScreen && zoom === 1
                ? 'justify-center overflow-hidden'
                : isTouch
                  ? 'items-start overflow-auto overscroll-contain'
                  : 'items-start justify-center overflow-visible pt-6 pb-4'
            }`}
          >

            {/* Zoomed on touch: keep full size and start at the left edge, so every part can be panned to */}
            <div
              className={`flex items-start justify-center ${
                isTouch && !(fitToScreen && zoom === 1) ? 'mx-auto shrink-0' : 'min-w-0'
              }`}
            >
              <div className={isTouch && !(fitToScreen && zoom === 1) ? 'shrink-0' : 'min-w-0'}>
                <ScreenMediaContext.Provider value={isTouch ? 'tablet' : 'desktop'}>
                  <ZoomPhotosProvider value={zoomPhotos}>
                    <PageCurlBook
                      bookPage={bookPage}
                      totalSpreads={totalSpreads}
                      zoom={zoom}
                      fitScale={computedFitScale}
                      classicMode={isPaperback}
                      curlEnabled
                      turnRequest={turnRequest}
                      onCommitPage={onChangeBookPage}
                      onBookSizeChange={setNaturalBookSize}
                      onBookElementChange={setBookElement}
                      renderSpread={renderSpread}
                    />
                  </ZoomPhotosProvider>
                </ScreenMediaContext.Provider>
              </div>
              {!isPaperback && (
                <BookThumbIndexRail
                  activeSection={activeSection}
                  navMap={effectiveNavMap}
                  onSelectSpread={(page) => {
                    setThumbnailView(false);
                    onChangeBookPage(page);
                  }}
                />
              )}
            </div>

          </div>
            <PageTurnArrow
              dir="prev"
              label={isVi ? 'Trang đôi trước' : 'Previous spread'}
              disabled={bookPage <= 0}
              onTurn={onRequestTurn}
            />
            <PageTurnArrow
              dir="next"
              label={isVi ? 'Trang đôi tiếp theo' : 'Next spread'}
              disabled={bookPage >= totalSpreads - 1}
              onTurn={onRequestTurn}
            />
            {showPageCounter && (
              <span className="pointer-events-none absolute top-1/2 right-0.5 mt-9 whitespace-nowrap font-mono text-[10px] font-semibold text-[#171715] tabular-nums">
                {String(bookPage + 1).padStart(2, '0')} / {String(totalSpreads).padStart(2, '0')}
              </span>
            )}
          </div>
        )}

        {/* ====================================================================
            BOTTOM PROGRESS BAR SLIDER & SYNCHRONIZED CHAPTER INDICATOR
            ==================================================================== */}
        {!showBuyerFocusCard && !thumbnailView && (
          <div className="shrink-0">
            <CatalogueProgressSlider
              bookPage={bookPage}
              totalSpreads={totalSpreads}
              activeSection={activeSection}
              navMap={effectiveNavMap}
              spreadLabel={getSpreadLabel(bookPage)}
              paperback={isPaperback}
              demoMode={demoMode}
              compact={isFullscreen || isTouch}
              autoHide={autoHideBottomBar}
              viewControls={
                isTouch ? (
                  <>
                    <PageLayoutToggle value={pageLayout} onChange={onChangePageLayout} large />
                    <button
                      type="button"
                      onClick={toggleFitMode}
                      aria-label={
                        fitToScreen && zoom === 1
                          ? isVi ? 'Xem 100%' : 'View at 100%'
                          : isVi ? 'Vừa màn hình' : 'Fit to screen'
                      }
                      className={`flex h-9 w-9 shrink-0 items-center justify-center border ${
                        fitToScreen && zoom === 1
                          ? 'border-[#DCDAD3] bg-white text-[#111111] active:bg-[#F3F2EE]'
                          : 'border-[#0A0A0A] bg-[#0A0A0A] text-white'
                      }`}
                    >
                      {fitToScreen && zoom === 1 ? <ZoomIn className="h-4 w-4" /> : <ZoomOut className="h-4 w-4" />}
                    </button>
                  </>
                ) : undefined
              }
              onOpenMenu={isTouch ? revealTopControls : undefined}
              isFullscreen={isFullscreen}
              onToggleFullscreen={isTouch ? () => void toggleFullscreen() : undefined}
              onToggleDemoMode={!isPaperback ? onToggleDemoMode : undefined}
              onSelectSpread={(page) => {
                setThumbnailView(false);
                onChangeBookPage(page);
              }}
              getSpreadLabel={getSpreadLabel}
            />
          </div>
        )}
      </section>
    </div>
  );
};
