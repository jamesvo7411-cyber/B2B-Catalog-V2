/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  ChevronDown,
  Crop,
  Download,
  Loader2,
  Printer,
  RotateCcw,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type {
  CatalogueSection,
  FactoryFabricColor,
  GarmentCategory,
  GarmentItem,
  ImageCrop,
  MediaSlot,
  MediaSlotKey,
  MetallicTheme,
  PrintConfig,
} from './types/catalogue';
import {
  BRAND_LOGO_PATH,
  DEFAULT_CATALOGUE_META,
  METALLIC_THEMES,
  buildDefaultDescriptionBullets,
  buildDefaultKeyFeatures,
  createInitialGarments,
  RETIRED_HERO_CROPS,
} from './data/garments';
import {
  getFactoryFabricHeroImageKey,
  getPreferredFactoryFabricImage,
} from './data/factoryFabricColors';
import { buildCatalogueNavigationMap } from './utils/catalogueOrder';
import { exportGarmentsToCsv, importGarmentsFromCsv } from './utils/dataTransfer';
import { countCustomFramingEdits, applyFramingBundle, type CatalogueFramingBundle } from './utils/cropPresetIo';
import { ScreenMediaContext } from './utils/mobileMedia';
import { publicAssetUrl } from './utils/publicAssetUrl';
import {
  buildCatalogueShareUrl,
  parseCatalogueUrl,
  parseDemoFlagFromLocation,
  type AppViewMode,
} from './utils/urlSync';
import type { PdfExportProgress } from './utils/pdfExport';
import { lazyNamed } from './utils/lazyNamed';
import { BilingualLabel } from './components/BilingualLabel';
import { FlipbookStage } from './components/FlipbookStage';
import { useCatalogueHistory, type CataloguePlace } from './hooks/useCatalogueHistory';
import { useMediaQuery } from './hooks/useMediaQuery';
import { useTouchDevice } from './hooks/useTouchDevice';
import type { PageLayout } from './components/PageLayoutToggle';
import { useViewportLock } from './hooks/useViewportLock';
import type { FabricInspectTarget } from './components/FabricInspectModal';
import { useLanguage } from './i18n/LanguageContext';
import { CATALOGUE_META_VI, translateMetallicThemeLabel } from './i18n/catalogueVi';
import { getLocalizedGarmentCopy } from './i18n/garmentsVi';

// Everything the first page does not need downloads after it has loaded
const FabricSwatchBoard = lazyNamed(() =>
  import('./components/FabricSwatchBoard').then((m) => m.FabricSwatchBoard)
);
const CatalogueIndex = lazyNamed(() =>
  import('./components/CatalogueIndex').then((m) => m.CatalogueIndex)
);
const PrintSheetPreview = lazyNamed(() =>
  import('./components/PrintSheetPreview').then((m) => m.PrintSheetPreview)
);
const SlotEditorDrawer = lazyNamed(() =>
  import('./components/SlotEditorDrawer').then((m) => m.SlotEditorDrawer)
);
const FabricColorPickerModal = lazyNamed(() =>
  import('./components/FabricColorPickerModal').then((m) => m.FabricColorPickerModal)
);
const CropPresetModal = lazyNamed(() =>
  import('./components/CropPresetModal').then((m) => m.CropPresetModal)
);
const ExportPdfModal = lazyNamed(() =>
  import('./components/MediaModals').then((m) => m.ExportPdfModal)
);
const MacroLightboxModal = lazyNamed(() =>
  import('./components/MediaModals').then((m) => m.MacroLightboxModal)
);
const VideoStudyModal = lazyNamed(() =>
  import('./components/MediaModals').then((m) => m.VideoStudyModal)
);
const FabricInspectModal = lazyNamed(() =>
  import('./components/FabricInspectModal').then((m) => m.FabricInspectModal)
);

const PRELOAD_AFTER_FIRST_PAGE = [
  MacroLightboxModal,
  FabricInspectModal,
  FabricSwatchBoard,
  CatalogueIndex,
  PrintSheetPreview,
  ExportPdfModal,
];

const STORAGE_KEY = 'dream-tomorrow-catalogue-v3';
const FACTORY_DATA_VERSION = 6;
type CatalogueViewMode = AppViewMode;

interface SavedState {
  garments: GarmentItem[];
  catalogueDataVersion?: number;
  metallicTheme: MetallicTheme;
  shortlist: string[];
  coverCustomImage?: string;
  fabricColorImages?: Record<string, string>;
  demoMode?: boolean;
  demoModePreferenceSet?: boolean;
}

function hydrateGarments(
  savedGarments: GarmentItem[],
  factoryDataIsCurrent: boolean
): GarmentItem[] {
  const savedById = new Map(savedGarments.map((garment) => [garment.id, garment]));
  return createInitialGarments().map((defaults) => {
    const saved = savedById.get(defaults.id);
    if (!saved) return defaults;
    const savedCustom = saved.media?.custom;
    const savedSpecs = saved.specs ?? defaults.specs;
    const isStaleWpoloMd2Copy =
      defaults.sku === 'WPOLO-MD2' &&
      /5[- ]button/i.test(
        [
          saved.summary ?? '',
          ...(Array.isArray(saved.keyFeatures) ? saved.keyFeatures : []),
          ...(Array.isArray(saved.descriptionBullets) ? saved.descriptionBullets : []),
          savedSpecs.pocketConstruction ?? '',
        ].join(' ')
      );
    const useSavedFactoryCopy = factoryDataIsCurrent && !isStaleWpoloMd2Copy;
    const isLegacyCustomPlaceholder =
      savedCustom &&
      !savedCustom.url &&
      savedCustom.caption ===
        `Fig. ${String(defaults.index).padStart(2, '0')}.E — Custom Fit / Label / Trim Note` &&
      savedCustom.note === 'Optional B2B care label, hardware, or fit-session photo';

    return {
      ...defaults,
      ...saved,
      sku: defaults.sku,
      title: defaults.title,
      gender: defaults.gender,
      genderCode: defaults.genderCode,
      productGroupVi: defaults.productGroupVi,
      category: defaults.category,
      chapterNumeral: defaults.chapterNumeral,
      productUrl: defaults.productUrl,
      detailHints: defaults.detailHints,
      summary: useSavedFactoryCopy ? saved.summary : defaults.summary,
      colorCount: factoryDataIsCurrent ? saved.colorCount : defaults.colorCount,
      colorways:
        factoryDataIsCurrent && Array.isArray(saved.colorways)
          ? saved.colorways
          : [...defaults.colorways],
      dataFlags: factoryDataIsCurrent ? saved.dataFlags ?? defaults.dataFlags : defaults.dataFlags,
      descriptionBullets:
        useSavedFactoryCopy &&
        Array.isArray(saved.descriptionBullets) &&
        saved.descriptionBullets.length > 0
          ? saved.descriptionBullets
          : defaults.descriptionBullets.length > 0
            ? defaults.descriptionBullets
            : buildDefaultDescriptionBullets(defaults.specs),
      keyFeatures:
        useSavedFactoryCopy && Array.isArray(saved.keyFeatures) && saved.keyFeatures.length > 0
          ? saved.keyFeatures
          : defaults.keyFeatures.length > 0
            ? defaults.keyFeatures
            : buildDefaultKeyFeatures(defaults.specs),
      specs: {
        ...defaults.specs,
        ...savedSpecs,
        ...(useSavedFactoryCopy
          ? {}
          : {
              fabricRollRef: defaults.specs.fabricRollRef,
              composition: defaults.specs.composition,
              weightGsm: defaults.specs.weightGsm,
              fabricWidth: defaults.specs.fabricWidth,
              stretchFeelNote: defaults.specs.stretchFeelNote,
              stitchDensity: defaults.specs.stitchDensity,
              seamFinish: defaults.specs.seamFinish,
              pocketConstruction: defaults.specs.pocketConstruction,
              sizeRun: defaults.specs.sizeRun,
              moq: defaults.specs.moq,
              leadTime: defaults.specs.leadTime,
            }),
      },
      media: {
        ...defaults.media,
        ...saved.media,
        hero: resolveSavedMediaSlot(
          saved.media?.hero,
          defaults.media.hero,
          RETIRED_HERO_CROPS[defaults.sku]
        ),
        pocket: resolveSavedMediaSlot(saved.media?.pocket, defaults.media.pocket),
        seam: resolveSavedMediaSlot(saved.media?.seam, defaults.media.seam),
        swatch: factoryDataIsCurrent
          ? resolveSavedMediaSlot(saved.media?.swatch, defaults.media.swatch)
          : saved.media?.swatch?.isSessionDrop
            ? saved.media.swatch
            : defaults.media.swatch,
        custom: isLegacyCustomPlaceholder
          ? defaults.media.custom
          : resolveSavedMediaSlot(savedCustom, defaults.media.custom),
      },
    };
  });
}

function isNeutralCrop(crop?: ImageCrop): boolean {
  if (!crop) return true;
  const scale = typeof crop.scale === 'number' && Number.isFinite(crop.scale) ? crop.scale : 1;
  const x = typeof crop.x === 'number' && Number.isFinite(crop.x) ? crop.x : 0;
  const y = typeof crop.y === 'number' && Number.isFinite(crop.y) ? crop.y : 0;
  const posX = typeof crop.posX === 'number' && Number.isFinite(crop.posX) ? crop.posX : 50;
  const posY = typeof crop.posY === 'number' && Number.isFinite(crop.posY) ? crop.posY : 50;
  return (
    Math.abs(scale - 1) < 0.005 &&
    Math.abs(x) < 0.05 &&
    Math.abs(y) < 0.05 &&
    Math.abs(posX - 50) < 0.5 &&
    Math.abs(posY - 50) < 0.5
  );
}

function isSameCrop(a: ImageCrop, b: ImageCrop): boolean {
  return (['scale', 'x', 'y', 'posX', 'posY'] as const).every(
    (key) => Math.abs((a[key] ?? 0) - (b[key] ?? 0)) < 0.01
  );
}

function resolveSavedMediaSlot(
  savedSlot: MediaSlot | undefined,
  defaultSlot: MediaSlot,
  retiredCrop?: ImageCrop
): MediaSlot {
  if (!savedSlot?.url) return defaultSlot;
  const isBundledCatalogueAsset =
    (savedSlot.url.startsWith(publicAssetUrl('/catalogue-media/')) ||
      savedSlot.url.startsWith(publicAssetUrl('/assets/product-drapes/'))) &&
    !savedSlot.isSessionDrop;
  return isBundledCatalogueAsset
    ? {
        ...defaultSlot,
        ...(savedSlot.crop &&
        !isNeutralCrop(savedSlot.crop) &&
        !(retiredCrop && isSameCrop(savedSlot.crop, retiredCrop))
          ? { crop: savedSlot.crop }
          : {}),
      }
    : savedSlot;
}

function normalizeFabricColorImages(value: unknown): Record<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const images: Record<string, string> = {};
  for (const [key, url] of Object.entries(value as Record<string, unknown>)) {
    if (typeof url === 'string') images[key] = url;
  }
  return images;
}

function loadSavedState(): SavedState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedState>;
    if (!Array.isArray(parsed.garments) || parsed.garments.length === 0) {
      return null;
    }
    const factoryDataIsCurrent = parsed.catalogueDataVersion === FACTORY_DATA_VERSION;
    return {
      garments: hydrateGarments(parsed.garments, factoryDataIsCurrent),
      catalogueDataVersion: FACTORY_DATA_VERSION,
      metallicTheme: parsed.metallicTheme ?? 'platinum',
      shortlist: Array.isArray(parsed.shortlist) ? parsed.shortlist : [],
      coverCustomImage: parsed.coverCustomImage ?? '',
      fabricColorImages: normalizeFabricColorImages(parsed.fabricColorImages),
      demoMode:
        parsed.demoModePreferenceSet === true ? Boolean(parsed.demoMode) : true,
    };
  } catch {
    return null;
  }
}

const PAGE_LAYOUT_KEY = 'dt-catalogue-page-layout';

const SIDEWAYS_PAGE_LAYOUT_KEY = 'dt-catalogue-page-layout-sideways';

function readPageLayoutChoice(key: string): PageLayout | null {
  try {
    const saved = localStorage.getItem(key);
    return saved === 'single' || saved === 'double' ? saved : null;
  } catch {
    return null;
  }
}

export default function App() {
  const initialSaved = useMemo(() => loadSavedState(), []);
  const isTouch = useTouchDevice();
  const isUprightPhone = useMediaQuery(
    '(max-width: 699px) and (orientation: portrait), (max-width: 699px) and (min-height: 481px)'
  );
  const isSidewaysPhone = useMediaQuery('(orientation: landscape) and (max-height: 480px)');
  const [uprightLayoutChoice, setUprightLayoutChoice] = useState<PageLayout | null>(() =>
    readPageLayoutChoice(PAGE_LAYOUT_KEY)
  );
  const [sidewaysLayoutChoice, setSidewaysLayoutChoice] = useState<PageLayout | null>(() =>
    readPageLayoutChoice(SIDEWAYS_PAGE_LAYOUT_KEY)
  );
  // Two pages by default; upright phones start on one page because two are too small to read.
  // A sideways phone remembers its own choice, so turning the phone brings up the two-page spread.
  const pageLayout: PageLayout = isSidewaysPhone
    ? sidewaysLayoutChoice ?? 'double'
    : uprightLayoutChoice ?? (isUprightPhone ? 'single' : 'double');
  const isMobile = pageLayout === 'single';
  const { lang, setLang } = useLanguage();
  const isVi = lang === 'vi';
  const activeMeta = isVi ? CATALOGUE_META_VI : DEFAULT_CATALOGUE_META;

  const [garments, setGarments] = useState<GarmentItem[]>(
    () => initialSaved?.garments ?? createInitialGarments()
  );
  const [metallicTheme, setMetallicTheme] = useState<MetallicTheme>(
    () => initialSaved?.metallicTheme ?? 'platinum'
  );
  const [shortlist, setShortlist] = useState<string[]>(
    () => initialSaved?.shortlist ?? []
  );
  const [coverCustomImage, setCoverCustomImage] = useState<string>(
    () => initialSaved?.coverCustomImage ?? ''
  );
  const [fabricColorImages, setFabricColorImages] = useState<Record<string, string>>(
    () => initialSaved?.fabricColorImages ?? {}
  );
  const [demoMode, setDemoMode] = useState<boolean>(
    () => parseDemoFlagFromLocation() ?? initialSaved?.demoMode ?? true
  );
  const presentationGarments = useMemo(
    () =>
      garments.map((garment) => {
        const fabricCode = garment.specs.fabricRollRef;
        const familyImage = getPreferredFactoryFabricImage(fabricCode, fabricColorImages);
        const hasVerifiedProductFabricImage =
          garment.media.swatch.isFactoryFabricImage && Boolean(garment.media.swatch.url);
        const imageUrl = hasVerifiedProductFabricImage
          ? garment.media.swatch.url
          : familyImage?.imageUrl ?? '';
        const isLocalImage = imageUrl.startsWith('data:');
        const stage: GarmentItem['media']['swatch']['stage'] = imageUrl
          ? isLocalImage
            ? 'ai-concept'
            : 'studio-final'
          : 'blank';
        return {
          ...garment,
          media: {
            ...garment.media,
            swatch: {
              ...garment.media.swatch,
              url: imageUrl,
              stage,
              caption:
                hasVerifiedProductFabricImage && garment.media.swatch.caption
                  ? garment.media.swatch.caption
                  : `${fabricCode} fabric image`,
              aspectLabel: '1:1 fabric texture',
              note: hasVerifiedProductFabricImage
                ? garment.media.swatch.note || `Selected fabric swatch for ${garment.sku} (${fabricCode}).`
                : imageUrl
                  ? `Auto-linked from the ${fabricCode} fabric library.`
                  : `${fabricCode} swatch pending.`,
              isSessionDrop: isLocalImage,
              isFactoryFabricImage: Boolean(imageUrl),
              crop: garment.media.swatch.crop,
            },
          },
        };
      }),
    [garments, fabricColorImages]
  );

  const navMap = useMemo(
    () => buildCatalogueNavigationMap(presentationGarments, demoMode, fabricColorImages),
    [presentationGarments, demoMode, fabricColorImages]
  );
  const orderedGarments = navMap.orderedGarments;
  const productSpreadOffset = navMap.productOffset;
  const totalBookPages = navMap.totalSpreads;

  const framingStats = useMemo(
    () => countCustomFramingEdits(presentationGarments),
    [presentationGarments]
  );

  const initialUrlState = useMemo(
    () => parseCatalogueUrl(orderedGarments, navMap),
    // Resolve deep link once on initial mount so shared URLs open straight to target SKU/page
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [section, setSection] = useState<CatalogueSection>(() =>
    initialUrlState.section === 'print' ? 'flipbook' : initialUrlState.section ?? 'flipbook'
  );
  const [studioRevealed, setStudioRevealed] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<CatalogueViewMode>(() =>
    initialUrlState.viewMode && initialUrlState.viewMode !== 'workbench'
      ? initialUrlState.viewMode
      : 'buyer'
  );
  const [buyerViewStyle, setBuyerViewStyle] = useState<'book' | 'card'>(
    () => initialUrlState.buyerViewStyle ?? 'book'
  );
  const [bookPage, setBookPage] = useState<number>(
    () => initialUrlState.bookPage ?? 0
  );
  const [mobileSide, setMobileSide] = useState<'verso' | 'recto'>(
    () => initialUrlState.mobileSide ?? 'verso'
  );
  const [turnRequest, setTurnRequest] = useState<{ dir: 'next' | 'prev'; nonce: number } | null>(null);
  const [activeCategory, setActiveCategory] = useState<GarmentCategory | 'All'>('All');
  const [editMode, setEditMode] = useState<boolean>(false);

  const [editorState, setEditorState] = useState<{
    garmentIndex: number;
    focusSlot?: MediaSlotKey;
  } | null>(null);
  const [lightboxItem, setLightboxItem] = useState<{
    slot: MediaSlot;
    titleLabel: string;
    garmentTitle: string;
  } | null>(null);
  const [fabricInspectTarget, setFabricInspectTarget] = useState<FabricInspectTarget | null>(null);
  const [videoGarmentId, setVideoGarmentId] = useState<string | null>(null);
  const [fabricPickerGarmentId, setFabricPickerGarmentId] = useState<string | null>(null);
  const [cropPresetModalOpen, setCropPresetModalOpen] = useState<boolean>(false);
  const [exportModalOpen, setExportModalOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [pdfExportJob, setPdfExportJob] = useState<{
    fileName: string;
    orientation: PrintConfig['orientation'];
  } | null>(null);
  const [pdfProgress, setPdfProgress] = useState<PdfExportProgress | null>(null);
  const [printPortalArmed, setPrintPortalArmed] = useState<boolean>(false);

  const [printConfig, setPrintConfig] = useState<PrintConfig>({
    scope: 'all',
    orientation: 'landscape',
    showCropMarks: true,
    // Adds internal data notes and empty photo frames; Studio's print preview can turn it on
    showBlankGuides: false,
    showSafeZones: false,
    includeCover: true,
    includeIndex: true,
    includeFabrics: true,
  });

  const jsonInputRef = useRef<HTMLInputElement | null>(null);
  const csvInputRef = useRef<HTMLInputElement | null>(null);
  const pdfCaptureRef = useRef<HTMLDivElement | null>(null);
  const pdfCancelRef = useRef<boolean>(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 3600);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
    document.documentElement.setAttribute('data-metallic', metallicTheme);
  }, [metallicTheme]);

  // Strictly enforce Demo Mode gate: Studio is never accessible when Demo Mode is on or unrevealed
  useEffect(() => {
    if (demoMode) {
      setStudioRevealed(false);
      if (viewMode === 'workbench') {
        setViewMode('buyer');
        setSection((prev) => (prev === 'print' ? 'flipbook' : prev));
        setEditMode(false);
        setEditorState(null);
        setVideoGarmentId(null);
        setFabricPickerGarmentId(null);
        setCropPresetModalOpen(false);
        setExportModalOpen(false);
        setLightboxItem(null);
      }
    }
  }, [demoMode, viewMode]);

  useEffect(() => {
    try {
      const payload: SavedState = {
        garments,
        catalogueDataVersion: FACTORY_DATA_VERSION,
        metallicTheme,
        shortlist,
        coverCustomImage,
        fabricColorImages,
        demoMode,
        demoModePreferenceSet: true,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (error) {
      const message =
        error instanceof DOMException && error.name === 'QuotaExceededError'
          ? 'Browser storage is full. Export the catalogue JSON to back up the images.'
          : `Could not save catalogue changes: ${
              error instanceof Error ? error.message : 'unknown storage error'
            }`;
      setToastMessage(message);
    }
  }, [garments, metallicTheme, shortlist, coverCustomImage, fabricColorImages, demoMode]);

  useEffect(() => {
    if (section === 'flipbook') {
      if (
        bookPage >= productSpreadOffset &&
        bookPage < productSpreadOffset + orderedGarments.length
      ) {
        const g = orderedGarments[bookPage - productSpreadOffset];
        if (g) {
          const localizedTitle = getLocalizedGarmentCopy(g, lang).title;
          document.title = `${g.sku} — ${localizedTitle} | Dream Tomorrow`;
          return;
        }
      }
      if (
        bookPage >= navMap.fabricOffset &&
        bookPage < navMap.fabricOffset + navMap.orderedFabrics.length
      ) {
        const f = navMap.orderedFabrics[bookPage - navMap.fabricOffset];
        if (f) {
          document.title = `${isVi ? 'Chất Liệu' : 'Fabric'} ${f.fabricCode} | Dream Tomorrow`;
          return;
        }
      }
    }
    document.title = isVi
      ? 'Dream Tomorrow — Catalogue Thời Trang & Chất Liệu B2B'
      : 'Dream Tomorrow — B2B Apparel & Textile Portfolio';
  }, [bookPage, isVi, lang, navMap, orderedGarments, productSpreadOffset, section]);

  // Mount hidden print portal only on native print dialog so mobile memory stays clean while browsing
  useEffect(() => {
    const onBeforePrint = () => {
      flushSync(() => setPrintPortalArmed(true));
    };
    const onAfterPrint = () => {
      setPrintPortalArmed(false);
    };
    window.addEventListener('beforeprint', onBeforePrint);
    window.addEventListener('afterprint', onAfterPrint);
    return () => {
      window.removeEventListener('beforeprint', onBeforePrint);
      window.removeEventListener('afterprint', onAfterPrint);
    };
  }, []);

  const closeOverlays = () => {
    setEditorState(null);
    setLightboxItem(null);
    setFabricInspectTarget(null);
    setVideoGarmentId(null);
    setFabricPickerGarmentId(null);
    setCropPresetModalOpen(false);
    setExportModalOpen(false);
  };

  const restoreFromUrl = (): CataloguePlace => {
    const parsed = parseCatalogueUrl(orderedGarments, navMap);
    const effectiveDemo = parsed.demoMode ?? demoMode;
    const studioLocked = effectiveDemo || !studioRevealed;
    if (parsed.demoMode !== undefined) {
      setDemoMode(parsed.demoMode);
      if (parsed.demoMode) setStudioRevealed(false);
    }
    // Shared links leave out default values, so a missing one means the default
    const nextMode = parsed.viewMode ?? 'buyer';
    const nextSection = parsed.section ?? 'flipbook';
    const place: CataloguePlace = {
      viewMode: nextMode === 'workbench' && studioLocked ? 'buyer' : nextMode,
      section: nextSection === 'print' && studioLocked ? 'flipbook' : nextSection,
      bookPage: parsed.bookPage ?? bookPage,
    };
    // A page turn that already played must not replay on the restored page
    setTurnRequest(null);
    setViewMode(place.viewMode);
    setSection(place.section);
    setBookPage(place.bookPage);
    if (place.section === 'flipbook') {
      setBuyerViewStyle(parsed.buyerViewStyle ?? 'book');
      setMobileSide(parsed.mobileSide ?? 'verso');
    }
    return place;
  };

  const { flushUrl } = useCatalogueHistory({
    place: { section, viewMode, bookPage },
    url: buildCatalogueShareUrl({
      section,
      viewMode,
      buyerViewStyle,
      bookPage,
      navMap,
      mobileSide,
      isMobile,
      lang,
    }),
    overlayOpen: Boolean(
      editorState ||
        lightboxItem ||
        fabricInspectTarget ||
        videoGarmentId ||
        fabricPickerGarmentId ||
        cropPresetModalOpen ||
        exportModalOpen
    ),
    onCloseOverlays: closeOverlays,
    onRestore: restoreFromUrl,
  });

  const handleChangePageLayout = (layout: PageLayout) => {
    if (layout === 'single') setMobileSide('verso');
    // A page turn already played in the other view must not replay in this one
    setTurnRequest(null);
    if (isSidewaysPhone) setSidewaysLayoutChoice(layout);
    else setUprightLayoutChoice(layout);
    try {
      localStorage.setItem(isSidewaysPhone ? SIDEWAYS_PAGE_LAYOUT_KEY : PAGE_LAYOUT_KEY, layout);
    } catch {
      // Private browsing: the choice lasts for this visit only
    }
  };

  const triggerTurn = (dir: 'next' | 'prev') => {
    setTurnRequest((prev) => ({ dir, nonce: (prev?.nonce ?? 0) + 1 }));
  };

  // Keyboard navigation in Diagonal Page-Curl Flipbook mode
  useEffect(() => {
    if (
      section !== 'flipbook' ||
      editorState ||
      lightboxItem ||
      fabricInspectTarget ||
      videoGarmentId ||
      fabricPickerGarmentId ||
      cropPresetModalOpen ||
      exportModalOpen
    ) {
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (viewMode === 'buyer' && buyerViewStyle === 'card' && !isMobile && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        e.preventDefault();
        const firstProductPage = productSpreadOffset;
        const lastProductPage = firstProductPage + orderedGarments.length - 1;
        setBookPage((page) =>
          e.key === 'ArrowRight'
            ? page >= lastProductPage ? firstProductPage : page + 1
            : page <= firstProductPage ? lastProductPage : page - 1
        );
      } else if (e.key === 'ArrowRight') {
        if (isMobile) {
          e.preventDefault();
          if (mobileSide === 'verso') {
            setMobileSide('recto');
          } else if (bookPage < totalBookPages - 1) {
            setMobileSide('verso');
            setBookPage(bookPage + 1);
          }
        } else {
          triggerTurn('next');
        }
      } else if (e.key === 'ArrowLeft') {
        if (isMobile) {
          e.preventDefault();
          if (mobileSide === 'recto') {
            setMobileSide('verso');
          } else if (bookPage > 0) {
            setMobileSide('recto');
            setBookPage(bookPage - 1);
          }
        } else {
          triggerTurn('prev');
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [section, viewMode, buyerViewStyle, isMobile, mobileSide, bookPage, orderedGarments.length, productSpreadOffset, totalBookPages, editorState, lightboxItem, fabricInspectTarget, videoGarmentId, fabricPickerGarmentId, cropPresetModalOpen, exportModalOpen]);

  const currentGarment =
    bookPage >= productSpreadOffset && bookPage < productSpreadOffset + orderedGarments.length
      ? orderedGarments[bookPage - productSpreadOffset]
      : orderedGarments[0];
  const editorGarment = editorState
    ? presentationGarments.find((g) => g.index === editorState.garmentIndex) ?? null
    : null;
  const videoGarment = videoGarmentId
    ? garments.find((g) => g.id === videoGarmentId) ?? null
    : null;
  const fabricPickerGarment = fabricPickerGarmentId
    ? presentationGarments.find((g) => g.id === fabricPickerGarmentId) ?? null
    : null;

  const categoryGarments = useMemo(
    () =>
      activeCategory === 'All'
        ? orderedGarments
        : orderedGarments.filter((g) => g.category === activeCategory),
    [orderedGarments, activeCategory]
  );

  const printGarments = useMemo(() => {
    if (printConfig.scope === 'current') return [currentGarment];
    if (printConfig.scope === 'shortlist') {
      const list = orderedGarments.filter((g) => shortlist.includes(g.id));
      return list.length > 0 ? list : [currentGarment];
    }
    if (printConfig.scope === 'category') return categoryGarments;
    return orderedGarments;
  }, [printConfig.scope, orderedGarments, categoryGarments, shortlist, currentGarment]);

  const handleUpdateGarment = (updated: GarmentItem) => {
    setGarments((prev) =>
      prev.map((garment) =>
        garment.id === updated.id
          ? {
              ...updated,
              media: { ...updated.media, swatch: garment.media.swatch },
            }
          : garment
      )
    );
  };

  const handleReplaceFile = (garmentId: string, slotKey: MediaSlotKey, dataUrl: string) => {
    if (slotKey === 'swatch') {
      showToast('Fabric images are auto-linked. Manage them in the Fabric Library.');
      return;
    }
    setGarments((prev) =>
      prev.map((g) => {
        if (g.id !== garmentId) return g;
        const currentStage = g.media[slotKey].stage;
        return {
          ...g,
          media: {
            ...g.media,
            [slotKey]: {
              ...g.media[slotKey],
              url: dataUrl,
              crop: undefined,
              isSessionDrop: true,
              stage: currentStage === 'blank' ? 'ai-concept' : currentStage,
            },
          },
        };
      })
    );
    showToast('Image saved in this browser and included in PDF export. Export JSON to back it up.');
  };

  const handleUpdateCrop = (garmentId: string, slotKey: MediaSlotKey, crop: ImageCrop) => {
    setGarments((prev) =>
      prev.map((garment) =>
        garment.id === garmentId
          ? {
              ...garment,
              media: {
                ...garment.media,
                [slotKey]: { ...garment.media[slotKey], crop },
              },
            }
          : garment
      )
    );
  };

  const handleSelectProductFabricColor = (
    garmentId: string,
    color: FactoryFabricColor,
    imageUrl: string
  ) => {
    let updatedSku = '';
    let fabricCode = '';
    setGarments((prev) =>
      prev.map((garment) => {
        if (garment.id !== garmentId) return garment;
        updatedSku = garment.sku;
        fabricCode = garment.specs.fabricRollRef;
        return {
          ...garment,
          media: {
            ...garment.media,
            swatch: {
              ...garment.media.swatch,
              url: imageUrl,
              stage: imageUrl.startsWith('data:') ? 'ai-concept' : 'studio-final',
              caption: `${fabricCode} · ${color.colorName} fabric image`,
              note: `Selected ${color.colorName}${color.shadeCode ? ` (${color.shadeCode})` : ''} swatch for ${garment.sku} (${fabricCode}).`,
              isFactoryFabricImage: true,
              isSessionDrop: imageUrl.startsWith('data:'),
            },
          },
        };
      })
    );
    showToast(
      `Switched ${updatedSku || 'style'} fabric swatch to ${color.colorName}${fabricCode ? ` (${fabricCode})` : ''}.`
    );
  };

  const handleResetProductFabricColor = (garmentId: string) => {
    let targetSku = '';
    const defaultGarment = createInitialGarments().find((g) => g.id === garmentId);
    setGarments((prev) =>
      prev.map((garment) => {
        if (garment.id !== garmentId) return garment;
        targetSku = garment.sku;
        return {
          ...garment,
          media: {
            ...garment.media,
            swatch: defaultGarment
              ? { ...defaultGarment.media.swatch }
              : {
                  ...garment.media.swatch,
                  url: '',
                  isFactoryFabricImage: false,
                  isSessionDrop: false,
                },
          },
        };
      })
    );
    showToast(`Reset fabric image to the default ${targetSku || 'style'} conditioned drape.`);
  };

  const handleUploadProductCustomSwatch = (garmentId: string, dataUrl: string) => {
    setGarments((prev) =>
      prev.map((garment) => {
        if (garment.id !== garmentId) return garment;
        const fabricCode = garment.specs.fabricRollRef;
        return {
          ...garment,
          media: {
            ...garment.media,
            swatch: {
              ...garment.media.swatch,
              url: dataUrl,
              stage: 'ai-concept',
              caption: `${fabricCode} · Custom swatch for ${garment.sku}`,
              note: `Custom session fabric swatch for ${garment.sku} (${fabricCode}).`,
              isFactoryFabricImage: true,
              isSessionDrop: true,
            },
          },
        };
      })
    );
    showToast('Custom fabric swatch saved for this style.');
  };

  const handleApplyFramingBundle = (bundle: CatalogueFramingBundle, mode: 'merge' | 'replace') => {
    const result = applyFramingBundle(garments, bundle, mode, fabricColorImages);
    setGarments(result.garments);
    const swatchNote =
      result.appliedSwatches > 0 ? ` and ${result.appliedSwatches} swatch selections` : '';
    showToast(`Applied ${result.appliedCrops} crop/zoom edits${swatchNote}.`);
  };

  const handleResetAllCrops = () => {
    setGarments((prev) =>
      prev.map((garment) => ({
        ...garment,
        media: {
          hero: { ...garment.media.hero, crop: undefined },
          pocket: { ...garment.media.pocket, crop: undefined },
          seam: { ...garment.media.seam, crop: undefined },
          swatch: { ...garment.media.swatch, crop: undefined },
          custom: { ...garment.media.custom, crop: undefined },
        },
      }))
    );
    showToast('Reset all framing crops and zoom levels across 43 styles.');
  };

  const handleReplaceFabricSwatch = (fabricCode: string, dataUrl: string) => {
    setFabricColorImages((previous) => ({
      ...previous,
      [getFactoryFabricHeroImageKey(fabricCode)]: dataUrl,
    }));
    showToast(`Fabric hero for ${fabricCode} saved in the Fabric Library.`);
  };

  const handleReplaceFabricColorImage = (imageKey: string, dataUrl: string) => {
    setFabricColorImages((previous) => ({ ...previous, [imageKey]: dataUrl }));
    showToast('Color-specific fabric image saved in this browser.');
  };

  const handleSaveVideo = (garmentId: string, videoUrl: string, videoTitle: string) => {
    setGarments((prev) =>
      prev.map((g) => (g.id === garmentId ? { ...g, videoUrl, videoTitle } : g))
    );
    showToast(videoUrl ? 'Embedded motion study saved.' : 'Motion study cleared.');
  };

  const handleToggleShortlist = (id: string) => {
    setShortlist((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleExportJson = () => {
    const payload = JSON.stringify(
      {
        brand: 'Dream Tomorrow (DT)',
        exportedAt: new Date().toISOString(),
        catalogueDataVersion: FACTORY_DATA_VERSION,
        metallicTheme,
        shortlist,
        coverCustomImage,
        garments,
        fabricColorImages,
      },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'dot-b2b-catalogue-settings.json';
    link.click();
    URL.revokeObjectURL(url);
    showToast('Saved catalogue settings JSON (images, crops, cover & finish) for sharing or GitHub.');
  };

  const handleImportJson = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}')) as Partial<SavedState>;
        if (!Array.isArray(parsed.garments) || parsed.garments.length === 0) {
          showToast('Invalid catalogue JSON manifest.');
          return;
        }
        setGarments(
          hydrateGarments(
            parsed.garments,
            parsed.catalogueDataVersion === FACTORY_DATA_VERSION
          )
        );
        setFabricColorImages(normalizeFabricColorImages(parsed.fabricColorImages));
        if (parsed.metallicTheme) setMetallicTheme(parsed.metallicTheme);
        if (Array.isArray(parsed.shortlist)) setShortlist(parsed.shortlist);
        if (typeof parsed.coverCustomImage === 'string') {
          setCoverCustomImage(parsed.coverCustomImage);
        }
        setBookPage(0);
        showToast(`Loaded ${parsed.garments.length} styles from JSON manifest.`);
      } catch {
        showToast('Could not parse JSON manifest.');
      }
    };
    reader.readAsText(file);
  };

  const handleExportCsv = () => {
    const csv = exportGarmentsToCsv(garments);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'dot-b2b-product-list.csv';
    link.click();
    URL.revokeObjectURL(url);
    showToast('43-style product list exported as CSV.');
  };

  const handleImportCsv = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = importGarmentsFromCsv(String(reader.result || ''), garments);
        setGarments(imported);
        setBookPage(0);
        showToast(`Imported ${imported.length} styles from CSV.`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Could not parse CSV file.');
      }
    };
    reader.readAsText(file);
  };

  const handleResetBlank = () => {
    setGarments(createInitialGarments());
    setFabricColorImages({});
    setShortlist([]);
    setCoverCustomImage('');
    setBookPage(0);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    showToast('Catalogue reset to clean 43-style DT template.');
  };

  // Fetch the rest of the app in the background, so opening it later is instant
  useEffect(() => {
    let timer = 0;
    const schedule = () => {
      timer = window.setTimeout(() => {
        PRELOAD_AFTER_FIRST_PAGE.forEach((part) => part.preload().catch(() => {}));
      }, 1500);
    };
    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });
    return () => {
      window.removeEventListener('load', schedule);
      window.clearTimeout(timer);
    };
  }, []);

  const startPdfExport = useCallback(
    (fileName: string, orientation: PrintConfig['orientation']) => {
      if (pdfExportJob) return;
      pdfCancelRef.current = false;
      setPdfProgress({
        current: 0,
        total: 1,
        statusText: isVi ? 'Đang chuẩn bị trang catalogue A4…' : 'Preparing A4 catalogue sheets…',
      });
      setPdfExportJob({ fileName, orientation });
    },
    [isVi, pdfExportJob]
  );

  useEffect(() => {
    if (!pdfExportJob) return;
    let active = true;

    const run = async () => {
      const nextFrame = () => new Promise((r) => window.requestAnimationFrame(r));
      try {
        const [{ generateCataloguePdfFromContainer }] = await Promise.all([
          import('./utils/pdfExport'),
          PrintSheetPreview.preload(),
        ]);
        // Let the offscreen PrintSheetPreview capture tree mount, then size
        for (let i = 0; i < 120 && !pdfCaptureRef.current?.querySelector('.print-sheet'); i++) {
          await nextFrame();
        }
        await nextFrame();
        await nextFrame();
        if (!active || !pdfCaptureRef.current) return;

        const res = await generateCataloguePdfFromContainer({
          container: pdfCaptureRef.current,
          orientation: pdfExportJob.orientation,
          fileName: pdfExportJob.fileName,
          onProgress: (p) => {
            if (active) setPdfProgress(p);
          },
          shouldCancel: () => pdfCancelRef.current || !active,
        });
        if (!active) return;
        if (res.saved) {
          showToast(
            `Downloaded PDF (${res.pageCount} A4 page${res.pageCount === 1 ? '' : 's'}).`
          );
        } else {
          showToast('PDF export cancelled.');
        }
      } catch (err) {
        if (active) {
          showToast(
            `Could not generate PDF: ${
              err instanceof Error ? err.message : 'unexpected error'
            }`
          );
        }
      } finally {
        if (active) {
          setPdfExportJob(null);
          setPdfProgress(null);
        }
      }
    };

    void run();
    return () => {
      active = false;
    };
  }, [pdfExportJob, showToast]);

  const handleExecutePrint = () => {
    setExportModalOpen(false);
    const slugCategory = activeCategory.replace(/[^a-z0-9]+/gi, '-');
    const fileName =
      printConfig.scope === 'current'
        ? `Dream-Tomorrow-${currentGarment.sku}.pdf`
        : printConfig.scope === 'category'
          ? `Dream-Tomorrow-${slugCategory}.pdf`
          : printConfig.scope === 'shortlist'
            ? 'Dream-Tomorrow-Shortlist.pdf'
            : 'Dream-Tomorrow-Catalogue.pdf';
    startPdfExport(fileName, printConfig.orientation);
  };

  const handleSystemPrint = async () => {
    try {
      await PrintSheetPreview.preload();
    } catch {
      showToast('Could not load the print sheets. Check your connection and try again.');
      return;
    }
    flushSync(() => {
      setExportModalOpen(false);
      setPrintPortalArmed(true);
    });
    window.print();
  };

  const handleDownloadPaperbackPdf = () => {
    if (pdfExportJob) return;
    setPrintConfig({
      scope: 'all',
      orientation: 'landscape',
      showCropMarks: false,
      showBlankGuides: false,
      showSafeZones: false,
      includeCover: true,
      includeIndex: true,
      includeFabrics: true,
    });
    startPdfExport('Dream-Tomorrow-Print-Catalogue.pdf', 'landscape');
  };

  const handleCopyShareLink = useCallback(() => {
    flushUrl();
    const shareUrl = window.location.href;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(shareUrl)
        .then(() => showToast('Direct style/page link copied to clipboard.'))
        .catch(() => showToast('URL updated — copy from your browser address bar.'));
    } else {
      showToast('URL updated — copy from your browser address bar.');
    }
  }, [flushUrl, showToast]);

  const handleExportCurrentProductPdf = (garmentIndex: number) => {
    const match = orderedGarments.find((g) => g.index === garmentIndex);
    setBookPage(
      match
        ? navMap.garmentPageById.get(match.id) ?? productSpreadOffset
        : productSpreadOffset + garmentIndex - 1
    );
    setPrintConfig((prev) => ({ ...prev, scope: 'current', orientation: 'landscape' }));
    setExportModalOpen(true);
  };

  const navigateSection = (target: CatalogueSection) => {
    setTurnRequest(null);
    setSection(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectFabricCode = (fabricCode: string) => {
    setTurnRequest(null);
    if (viewMode === 'buyer') setBuyerViewStyle('book');
    setSection('flipbook');
    setBookPage(navMap.fabricPageByCode.get(fabricCode) ?? navMap.fabricOffset);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleDemoMode = () => {
    const nextDemoMode = !demoMode;
    const nextNavMap = buildCatalogueNavigationMap(
      presentationGarments,
      nextDemoMode,
      fabricColorImages
    );
    if (
      bookPage >= navMap.fabricOffset &&
      bookPage < navMap.fabricOffset + navMap.orderedFabrics.length
    ) {
      const currentFabric = navMap.orderedFabrics[bookPage - navMap.fabricOffset];
      if (currentFabric) {
        setBookPage(nextNavMap.fabricPageByCode.get(currentFabric.fabricCode) ?? nextNavMap.fabricOffset);
      }
    } else if (bookPage >= productSpreadOffset && bookPage < productSpreadOffset + orderedGarments.length) {
      const activeItem = orderedGarments[bookPage - productSpreadOffset];
      if (activeItem) {
        setBookPage(nextNavMap.garmentPageById.get(activeItem.id) ?? nextNavMap.productOffset);
      }
    }
    setDemoMode(nextDemoMode);
    if (nextDemoMode) {
      setStudioRevealed(false);
      if (viewMode === 'workbench') {
        setViewMode('buyer');
        setSection((prev) => (prev === 'print' ? 'flipbook' : prev));
        setEditMode(false);
        setEditorState(null);
        setVideoGarmentId(null);
        setFabricPickerGarmentId(null);
        setCropPresetModalOpen(false);
        setExportModalOpen(false);
        setLightboxItem(null);
      }
    }
    showToast(
      nextDemoMode
        ? isVi
          ? 'Đã bật Thứ Tự Demo — ưu tiên trang đầy đủ hình ảnh.'
          : 'Demo Order On — image-complete pages first; pages missing images last.'
        : isVi
          ? 'Đã khôi phục thứ tự catalogue tiêu chuẩn.'
          : 'Standard catalogue order restored.'
    );
  };

  const handleViewModeChange = (mode: CatalogueViewMode) => {
    if (mode === 'workbench' && (demoMode || !studioRevealed)) {
      return;
    }
    setViewMode(mode);
    setSection('flipbook');
    if (mode !== 'workbench') {
      setEditMode(false);
      setEditorState(null);
      setVideoGarmentId(null);
      setFabricPickerGarmentId(null);
      setCropPresetModalOpen(false);
      setExportModalOpen(false);
      setLightboxItem(null);
    }
  };

  const handleRevealStudio = () => {
    if (demoMode) return;
    setStudioRevealed(true);
    setExportModalOpen(false);
    setViewMode('workbench');
    setSection('flipbook');
    showToast(isVi ? 'Đã mở khóa chế độ Studio.' : 'Studio tab unlocked.');
  };

  const catalogueNavItems: { id: CatalogueSection; en: string; vi: string }[] =
    viewMode === 'workbench'
      ? [
          { id: 'flipbook', en: 'Flipbook', vi: 'Lật Trang' },
          { id: 'fabrics', en: 'Fabrics', vi: 'Thư Viện Vải' },
          { id: 'index', en: 'Collection', vi: 'Bộ Sưu Tập' },
          { id: 'print', en: 'Print Sheet', vi: 'Bản In A4' },
        ]
      : viewMode === 'buyer'
        ? [
            { id: 'flipbook', en: 'Flipbook', vi: 'Lật Trang' },
            { id: 'fabrics', en: 'Fabrics', vi: 'Thư Viện Vải' },
            { id: 'index', en: 'Collection', vi: 'Bộ Sưu Tập' },
          ]
        : [];

  const studioVisible = !demoMode && studioRevealed;

  const languageToggle = (
    <div
      role="group"
      aria-label={isVi ? 'Ngôn ngữ hiển thị' : 'Catalogue language'}
      className="inline-flex shrink-0 items-center gap-0.5 border border-[#DCDAD3] bg-[#F5F4F0] p-0.5"
    >
      <button
        type="button"
        aria-label="EN – English"
        aria-pressed={lang === 'en'}
        onClick={() => setLang('en')}
        className={`px-1.5 py-1 text-[10px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer sm:px-2 sm:py-1.5 sm:text-[11px] ${
          lang === 'en'
            ? 'bg-[#0A0A0A] text-white'
            : 'text-[#555555] hover:text-[#0A0A0A]'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        aria-label="VI – Tiếng Việt"
        aria-pressed={lang === 'vi'}
        onClick={() => setLang('vi')}
        className={`px-1.5 py-1 text-[10px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer sm:px-2 sm:py-1.5 sm:text-[11px] ${
          lang === 'vi'
            ? 'bg-[#0A0A0A] text-white'
            : 'text-[#555555] hover:text-[#0A0A0A]'
        }`}
      >
        VI
      </button>
    </div>
  );

  const viewModeToggle = (
    <div
      role="group"
      aria-label={isVi ? 'Chế độ xem catalogue' : 'Catalogue viewing mode'}
      className="inline-flex shrink-0 items-center gap-0.5 border border-[#DCDAD3] bg-[#F5F4F0] p-0.5"
    >
      {studioVisible && (
        <button
          type="button"
          aria-label="Studio"
          aria-pressed={viewMode === 'workbench'}
          onClick={() => handleViewModeChange('workbench')}
          className={`px-2 py-1 text-[10px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer md:px-3 md:py-1.5 md:text-[11px] ${
            viewMode === 'workbench'
              ? 'bg-[#0A0A0A] text-white'
              : 'text-[#555555] hover:text-[#0A0A0A]'
          }`}
        >
          <span>Studio</span>
        </button>
      )}
      <button
        type="button"
        aria-label={isVi ? 'Ấn Bản Web' : 'Web Edition'}
        aria-pressed={viewMode === 'buyer'}
        onClick={() => handleViewModeChange('buyer')}
        className={`px-2 py-1 text-[10px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer md:px-3 md:py-1.5 md:text-[11px] ${
          viewMode === 'buyer'
            ? 'bg-[#0A0A0A] text-white'
            : 'text-[#555555] hover:text-[#0A0A0A]'
        }`}
      >
        <span className="md:hidden">Web</span>
        <span className="hidden md:inline">
          <BilingualLabel en="Web Edition" vi="Ấn Bản Web" />
        </span>
      </button>
      <button
        type="button"
        aria-label={isVi ? 'Ấn Bản In' : 'Print Edition'}
        aria-pressed={viewMode === 'paperback'}
        onClick={() => handleViewModeChange('paperback')}
        className={`px-2 py-1 text-[10px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer md:px-3 md:py-1.5 md:text-[11px] ${
          viewMode === 'paperback'
            ? 'bg-[#0A0A0A] text-white'
            : 'text-[#555555] hover:text-[#0A0A0A]'
        }`}
      >
        <span className="md:hidden">
          <BilingualLabel en="Print" vi="Bản In" />
        </span>
        <span className="hidden md:inline">
          <BilingualLabel en="Print Edition" vi="Ấn Bản In" />
        </span>
      </button>
    </div>
  );

  const lockFlipbookViewport = (isMobile || isTouch) && section === 'flipbook';
  useViewportLock(lockFlipbookViewport);

  return (
    <div
      className={`bg-white text-[#0A0A0A] ${
        lockFlipbookViewport
          ? 'h-dvh overflow-hidden print:h-auto print:overflow-visible'
          : 'min-h-screen'
      }`}
    >
      {/* Dynamic @page print orientation rule */}
      <style>{`@page { size: A4 ${printConfig.orientation}; margin: 8mm; }`}</style>

      {/* ====================================================================
          INTERACTIVE WEB SHELL (Hidden during high-resolution PDF print)
          ==================================================================== */}
      <div
        className={`no-print flex flex-col ${
          lockFlipbookViewport ? 'h-dvh overflow-hidden' : 'min-h-screen'
        }`}
      >
        {/* TOP BAR CONTRACT: Strictly 1 row, 3 zones separated by gap-8 */}
        <header
          className={`shrink-0 border-b border-[#E5E5E5] bg-white md:bg-white/95 md:backdrop-blur-xs ${
            section === 'fabrics' ? 'sticky top-0 z-30' : 'md:sticky md:top-0 md:z-30'
          }`}
        >
          <div className={`mx-auto flex max-w-[1620px] items-center justify-between gap-3 px-4 sm:px-6 lg:gap-8 lg:px-8 ${
              lockFlipbookViewport ? 'h-11' : 'h-14 md:h-[51px]'
            }`}>
            {/* Zone 1: Single-line Brand Wordmark */}
            <button
              type="button"
              onClick={() => {
                setBookPage(0);
                if (viewMode === 'buyer') setBuyerViewStyle('book');
                navigateSection('flipbook');
              }}
              className="flex items-center gap-2 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0A0A0A] sm:gap-3"
            >
              <img
                src={BRAND_LOGO_PATH}
                alt="DT"
                className="h-5 w-auto object-contain sm:h-6"
              />
              <span
                className={`font-sans text-sm font-semibold tracking-tight text-[#0A0A0A] whitespace-nowrap shrink-0 sm:text-base ${
                  viewMode === 'paperback' ? 'hidden min-[420px]:inline' : 'max-[349px]:hidden'
                }`}
              >
                Dream Tomorrow
              </span>
            </button>

            {/* Zone 2: Single-Line Navigation Links */}
            {catalogueNavItems.length > 0 && (
              <nav
                aria-label={isVi ? 'Điều hướng catalogue' : 'Catalogue navigation'}
                className="hidden items-center gap-7 text-xs font-medium text-[#525252] md:flex [@media(max-height:480px)]:flex [@media(max-height:480px)]:gap-4"
              >
                {catalogueNavItems.map((navItem) => {
                  const isActive = section === navItem.id;
                  return (
                    <button
                      key={navItem.id}
                      type="button"
                      onClick={() => navigateSection(navItem.id)}
                      className={`border-b py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'border-[#0A0A0A] text-[#0A0A0A]'
                          : 'border-transparent text-[#525252] hover:border-[#A3A3A3] hover:text-[#0A0A0A]'
                      }`}
                    >
                      <BilingualLabel en={navItem.en} vi={navItem.vi} />
                    </button>
                  );
                })}
              </nav>
            )}

            <div className="flex items-center gap-1.5 shrink-0 sm:gap-2.5">
              {viewMode === 'workbench' && section === 'flipbook' && (
                <button
                  type="button"
                  disabled={Boolean(pdfExportJob)}
                  onClick={() => setExportModalOpen(true)}
                  className="hidden bg-[#0A0A0A] px-3.5 py-1.5 text-xs font-medium text-white transition-colors duration-200 hover:bg-[#262626] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer xl:block"
                >
                  {pdfExportJob ? (
                    <BilingualLabel en="Exporting PDF…" vi="Đang xuất PDF…" />
                  ) : (
                    <BilingualLabel en="Print / Export PDF" vi="In / Xuất PDF" />
                  )}
                </button>
              )}
              {viewMode === 'paperback' && (
                <button
                  type="button"
                  disabled={Boolean(pdfExportJob)}
                  onClick={handleDownloadPaperbackPdf}
                  className="inline-flex items-center gap-1.5 bg-[#0A0A0A] px-2.5 py-1.5 text-[11px] font-medium text-white transition-colors duration-200 hover:bg-[#262626] disabled:opacity-55 whitespace-nowrap shrink-0 cursor-pointer sm:px-3.5 sm:py-1.5 sm:text-xs"
                >
                  {pdfExportJob ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Printer className="h-3.5 w-3.5" />
                  )}
                  <span className="sm:hidden">PDF</span>
                  <span className="hidden sm:inline">
                    {pdfExportJob ? (
                      <BilingualLabel en="Exporting…" vi="Đang xuất…" />
                    ) : (
                      <BilingualLabel en="Download PDF" vi="Tải PDF" />
                    )}
                  </span>
                </button>
              )}
              {/* Last, so buttons that come and go never move the two switches */}
              {languageToggle}
              {viewModeToggle}
            </div>
          </div>

          {/* Mobile Single-Row Nav Strip */}
          <nav
            aria-label={isVi ? 'Điều hướng di động' : 'Mobile catalogue navigation'}
            className={`items-center justify-around border-t border-[#F0F0F0] px-4 text-xs font-medium md:hidden [@media(max-height:480px)]:hidden ${
              lockFlipbookViewport ? 'py-0.5' : 'py-2'
            } ${
              catalogueNavItems.length > 0 ? 'flex' : 'hidden'
            }`}
          >
            {catalogueNavItems.map((navItem) => (
              <button
                key={navItem.id}
                type="button"
                onClick={() => navigateSection(navItem.id)}
                className={`px-2 py-1 whitespace-nowrap shrink-0 cursor-pointer ${
                  section === navItem.id
                    ? 'text-[#0A0A0A] underline underline-offset-4'
                    : 'text-[#737373]'
                }`}
              >
                <BilingualLabel en={navItem.en} vi={navItem.vi} />
              </button>
            ))}
          </nav>
        </header>

        <details className={`${viewMode !== 'workbench' ? 'hidden ' : ''}group shrink-0 border-b border-[#F0F0F0] bg-[#FCFCFC]`}>
          <summary className="mx-auto flex max-w-[1620px] cursor-pointer list-none items-center justify-between gap-4 px-4 py-1.5 text-xs text-[#66645F] sm:px-6 lg:px-8">
            <span className="font-semibold uppercase tracking-wide text-[#111111]">
              {isVi ? 'Công Cụ Studio' : 'Studio tools'}
            </span>
            <span className="inline-flex items-center gap-2">
              <span>
                {isVi
                  ? 'Trình biên tập nhóm · kéo thả ảnh, căn khung & xuất cấu hình JSON'
                  : 'Team editor · drag-drop images, crops & JSON settings export'}
              </span>
              <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
            </span>
          </summary>
          <div className="mx-auto flex max-w-[1620px] flex-wrap items-center justify-between gap-4 px-4 py-2 text-[11px] group-open:border-t group-open:border-[#F0F0F0] sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center gap-4 text-[#525252]">
              <span className="text-[#737373]">{isVi ? 'Chất liệu ánh kim:' : 'Finish:'}</span>
              <div className="flex items-center gap-3">
                {METALLIC_THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setMetallicTheme(t.id)}
                    className={`inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                      metallicTheme === t.id
                        ? 'font-semibold text-[#0A0A0A]'
                        : 'text-[#737373] hover:text-[#0A0A0A]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 border border-black/15"
                      style={{ backgroundColor: t.swatch }}
                    />
                    <span>{translateMetallicThemeLabel(t.id, lang)}</span>
                  </button>
                ))}
              </div>
              <span aria-hidden="true" className="hidden lg:inline text-[#DCDCDC]">|</span>
              <span className="hidden lg:inline text-[#737373]">
                {isVi
                  ? 'Kéo thả ảnh vào khung bất kỳ hoặc tinh chỉnh khung cắt · Lưu JSON để chia sẻ hoặc lưu kho'
                  : 'Drag images onto any plate or adjust crop/zoom · Save JSON to share or commit to GitHub'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={handleToggleDemoMode}
                aria-pressed={demoMode}
                className={`inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                  demoMode
                    ? 'font-semibold text-[#0A0A0A] underline underline-offset-4'
                    : 'text-[#525252] hover:text-[#0A0A0A]'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                <span>
                  {demoMode
                    ? isVi
                      ? 'Thứ Tự Demo: Bật'
                      : 'Demo Order: On'
                    : isVi
                      ? 'Thứ Tự Demo: Tắt'
                      : 'Demo Order: Off'}
                </span>
              </button>
              <span aria-hidden="true" className="text-[#DCDCDC]">|</span>
              <button
                type="button"
                onClick={() => setEditMode((v) => !v)}
                className={`transition-colors whitespace-nowrap cursor-pointer ${
                  editMode
                    ? 'font-semibold text-[#0A0A0A] underline underline-offset-4'
                    : 'text-[#525252] hover:text-[#0A0A0A]'
                }`}
              >
                {editMode ? 'Replace Mode: On' : 'Replace Mode: Off'}
              </button>
              <span aria-hidden="true" className="text-[#DCDCDC]">|</span>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1 text-[#525252] hover:text-[#0A0A0A] whitespace-nowrap cursor-pointer"
              >
                <Download className="h-3 w-3" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={() => csvInputRef.current?.click()}
                className="inline-flex items-center gap-1 text-[#525252] hover:text-[#0A0A0A] whitespace-nowrap cursor-pointer"
              >
                <Upload className="h-3 w-3" />
                <span>Load CSV</span>
              </button>
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1 font-medium text-[#0A0A0A] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
              >
                <Download className="h-3 w-3" />
                <span>Save JSON</span>
              </button>
              <button
                type="button"
                onClick={() => setCropPresetModalOpen(true)}
                className="inline-flex items-center gap-1 text-[#525252] hover:text-[#0A0A0A] whitespace-nowrap cursor-pointer"
              >
                <Crop className="h-3 w-3" />
                <span>Crops I/O{framingStats.cropCount > 0 ? ` (${framingStats.cropCount})` : ''}</span>
              </button>
              <button
                type="button"
                onClick={() => jsonInputRef.current?.click()}
                className="inline-flex items-center gap-1 text-[#525252] hover:text-[#0A0A0A] whitespace-nowrap cursor-pointer"
              >
                <Upload className="h-3 w-3" />
                <span>Load JSON</span>
              </button>
              <span aria-hidden="true" className="text-[#DCDCDC]">|</span>
              <button
                type="button"
                onClick={handleResetBlank}
                className="inline-flex items-center gap-1 text-[#737373] transition-colors hover:text-[#0A0A0A] whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset</span>
              </button>

              <input
                ref={csvInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  handleImportCsv(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <input
                ref={jsonInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  handleImportJson(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </div>
          </div>
        </details>

        {/* MAIN VIEWPORT CONTENT */}
        <main
          className={
            lockFlipbookViewport
              ? 'flex min-h-0 flex-1 flex-col overflow-hidden'
              : 'flex-1'
          }
        >
          {section === 'flipbook' && (
            <FlipbookStage
              isMobile={isMobile}
              pageLayout={pageLayout}
              onChangePageLayout={handleChangePageLayout}
              isTouch={isTouch}
              mode={viewMode}
              buyerViewStyle={buyerViewStyle}
              onChangeBuyerViewStyle={setBuyerViewStyle}
              garments={orderedGarments}
              navMap={navMap}
              demoMode={demoMode}
              onToggleDemoMode={handleToggleDemoMode}
              meta={activeMeta}
              metallicTheme={metallicTheme}
              bookPage={bookPage}
              editMode={editMode}
              shortlist={shortlist}
              coverCustomImage={coverCustomImage}
              showSafeZones={printConfig.showSafeZones}
              turnRequest={turnRequest}
              onRequestTurn={triggerTurn}
              onChangeBookPage={(p) => {
                setBookPage(p);
              }}
              onToggleEditMode={() => setEditMode((current) => !current)}
              onChangeMetallicTheme={setMetallicTheme}
              onToggleSafeZones={() =>
                setPrintConfig((prev) => ({ ...prev, showSafeZones: !prev.showSafeZones }))
              }
              onDropCoverImage={(dataUrl) => {
                setCoverCustomImage(dataUrl);
                showToast('Session cover image updated for this browser & JSON/PDF export.');
              }}
              onReplaceFile={handleReplaceFile}
              onUpdateCrop={handleUpdateCrop}
              fabricColorImages={fabricColorImages}
              onReplaceFabricColorImage={handleReplaceFabricColorImage}
              onImageUploadError={showToast}
              onToggleShortlist={handleToggleShortlist}
              onInspectMedia={(slot, titleLabel, garmentTitle) =>
                setLightboxItem({ slot, titleLabel, garmentTitle })
              }
              onInspectFabric={(program, colorName) =>
                setFabricInspectTarget({ program, colorName })
              }
              onOpenEditor={(garmentIdx, focusSlot) =>
                setEditorState({ garmentIndex: garmentIdx, focusSlot })
              }
              onOpenVideo={(garment) => setVideoGarmentId(garment.id)}
              onExportCurrentPdf={handleExportCurrentProductPdf}
              onSelectFabricCode={handleSelectFabricCode}
              onSelectGarmentIndex={(index) => {
                const match = orderedGarments.find((g) => g.index === index);
                setBookPage(
                  match ? navMap.garmentPageById.get(match.id) ?? productSpreadOffset : productSpreadOffset
                );
              }}
              onOpenFullPrintModal={() => {
                setPrintConfig((prev) => ({ ...prev, scope: 'all', orientation: 'landscape' }));
                setExportModalOpen(true);
              }}
              onExportCsv={handleExportCsv}
              onExportJson={handleExportJson}
              onTriggerImportCsv={() => csvInputRef.current?.click()}
              onTriggerImportJson={() => jsonInputRef.current?.click()}
              customFramingCount={framingStats.cropCount}
              onOpenFabricColorPicker={(garment) => setFabricPickerGarmentId(garment.id)}
              onOpenCropPresetModal={() => setCropPresetModalOpen(true)}
              mobileSide={mobileSide}
              onMobileSideChange={setMobileSide}
              onCopyShareLink={handleCopyShareLink}
            />
          )}

          <Suspense fallback={<div className="min-h-[80vh]" />}>
          {section === 'fabrics' && (
            <ScreenMediaContext.Provider value="tablet">
              <FabricSwatchBoard
                garments={orderedGarments}
                navMap={navMap}
                demoMode={demoMode}
                onToggleDemoMode={viewMode !== 'paperback' ? handleToggleDemoMode : undefined}
                fabricColorImages={fabricColorImages}
                onReplaceFabricSwatch={handleReplaceFabricSwatch}
                onReplaceFabricColorImage={handleReplaceFabricColorImage}
                onImageUploadError={showToast}
                onInspectFabric={(program, colorName) =>
                  setFabricInspectTarget({ program, colorName })
                }
                onSelectStyleIndex={(idx) => {
                  setTurnRequest(null);
                  const match = orderedGarments.find((g) => g.index === idx);
                  setBookPage(
                    match ? navMap.garmentPageById.get(match.id) ?? productSpreadOffset : productSpreadOffset
                  );
                  if (viewMode === 'buyer') setBuyerViewStyle('book');
                  navigateSection('flipbook');
                }}
                interactive={viewMode === 'workbench'}
              />
            </ScreenMediaContext.Provider>
          )}

          {section === 'index' && (
            <ScreenMediaContext.Provider value="tablet">
              <CatalogueIndex
                garments={orderedGarments}
                navMap={navMap}
                activeCategory={activeCategory}
                onCategoryChange={setActiveCategory}
                shortlist={shortlist}
                onToggleShortlist={handleToggleShortlist}
                allowEdit={viewMode === 'workbench'}
                onSelectGarment={(index) => {
                  setTurnRequest(null);
                  const match = orderedGarments.find((g) => g.index === index);
                  setBookPage(
                    match ? navMap.garmentPageById.get(match.id) ?? productSpreadOffset : productSpreadOffset
                  );
                  navigateSection('flipbook');
                }}
                onSelectFabricCode={handleSelectFabricCode}
                onEditGarment={(index) => {
                  const match = orderedGarments.find((g) => g.index === index);
                  setBookPage(
                    match ? navMap.garmentPageById.get(match.id) ?? productSpreadOffset : productSpreadOffset
                  );
                  setEditorState({ garmentIndex: index });
                }}
              />
            </ScreenMediaContext.Provider>
          )}

          {section === 'print' && (
            <PrintSheetPreview
              garments={printGarments}
              allGarments={orderedGarments}
              navMap={navMap}
              meta={activeMeta}
              config={printConfig}
              coverCustomImage={coverCustomImage}
              onUpdateConfig={(patch) =>
                setPrintConfig((prev) => ({ ...prev, ...patch }))
              }
              onTriggerPrint={handleExecutePrint}
            />
          )}
          </Suspense>
        </main>

        {/* QUIET MONOCHROME EDITORIAL FOOTER (Hidden in Print Edition, Mobile Flipbook, & Desktop 2-Page Fit Flipbook) */}
        <footer
          className={
            viewMode !== 'paperback' &&
            !(section === 'flipbook' && (lockFlipbookViewport || !(viewMode === 'buyer' && buyerViewStyle === 'card')))
              ? 'border-t border-[#E5E5E5] bg-white'
              : 'hidden'
          }
        >
          <div className="mx-auto flex max-w-[1380px] flex-col justify-between gap-4 px-6 py-7 text-xs text-[#737373] sm:flex-row sm:items-center lg:px-10">
            <div className="flex items-center gap-3">
              <img
                src={BRAND_LOGO_PATH}
                alt="Dream Tomorrow"
                className="h-4 w-auto object-contain"
              />
              <span className="font-sans text-xs font-semibold text-[#0A0A0A]">
                Dream Tomorrow · DT
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {isVi ? 'Catalogue B2B Khổ Ngang CM · OEM · ODM' : 'CM · OEM · ODM B2B Landscape Catalogue'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-5">
              <span>{activeMeta.contactEmail}</span>
              {viewMode === 'workbench' && (
                <button
                  type="button"
                  onClick={handleResetBlank}
                  className="inline-flex items-center gap-1 text-[#737373] transition-colors hover:text-[#0A0A0A] cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>{isVi ? 'Khôi Phục Mẫu Gốc' : 'Reset Template'}</span>
                </button>
              )}
            </div>
          </div>
        </footer>
      </div>

      {/* ====================================================================
          DEDICATED HIGH-RESOLUTION PRINT / PDF DOCUMENT TREE (ARMED LAZILY ON PRINT)
          ==================================================================== */}
      <Suspense fallback={null}>
      {printPortalArmed && (
        <PrintSheetPreview
          garments={printGarments}
          allGarments={orderedGarments}
          navMap={navMap}
          meta={activeMeta}
          config={printConfig}
          coverCustomImage={coverCustomImage}
          isPrintOnlyPortal
        />
      )}
      </Suspense>

      {/* ====================================================================
          SLIDE-OVER EDITOR & INTERACTIVE MODALS
          ==================================================================== */}
      <Suspense fallback={null}>
        {editorGarment && (
          <SlotEditorDrawer
            garment={editorGarment}
            initialFocusSlot={editorState?.focusSlot}
            onClose={() => setEditorState(null)}
            onUpdateGarment={handleUpdateGarment}
            onOpenFabricColorPicker={(garment) => setFabricPickerGarmentId(garment.id)}
          />
        )}
      </Suspense>

      <Suspense fallback={null}>
        {fabricPickerGarment && (
          <FabricColorPickerModal
            garment={fabricPickerGarment}
            fabricColorImages={fabricColorImages}
            onClose={() => setFabricPickerGarmentId(null)}
            onSelectColor={handleSelectProductFabricColor}
            onResetToDefault={handleResetProductFabricColor}
            onUploadCustomSwatch={handleUploadProductCustomSwatch}
            onInspectSwatch={(slot, label, garmentTitle) =>
              setLightboxItem({ slot, titleLabel: label, garmentTitle })
            }
            onError={showToast}
          />
        )}
      </Suspense>

      <Suspense fallback={null}>
        {cropPresetModalOpen && (
          <CropPresetModal
            open={cropPresetModalOpen}
            garments={presentationGarments}
            onClose={() => setCropPresetModalOpen(false)}
            onApplyBundle={handleApplyFramingBundle}
            onResetAllCrops={handleResetAllCrops}
          />
        )}
      </Suspense>

      <Suspense fallback={null}>
        {lightboxItem && (
          <MacroLightboxModal
            item={lightboxItem}
            onClose={() => setLightboxItem(null)}
          />
        )}
      </Suspense>

      <Suspense fallback={null}>
        {fabricInspectTarget && (
          <FabricInspectModal
            target={fabricInspectTarget}
            fabricColorImages={fabricColorImages}
            onClose={() => setFabricInspectTarget(null)}
          />
        )}
      </Suspense>

      <Suspense fallback={null}>
        {videoGarment && (
          <VideoStudyModal
            garment={videoGarment}
            onClose={() => setVideoGarmentId(null)}
            onSaveVideo={handleSaveVideo}
          />
        )}
      </Suspense>

      <Suspense fallback={null}>
        {exportModalOpen && (
          <ExportPdfModal
            open={exportModalOpen}
            config={printConfig}
            totalCount={garments.length}
            categoryName={activeCategory}
            categoryCount={categoryGarments.length}
            shortlistCount={shortlist.length}
            currentGarmentSku={currentGarment.sku}
            isExporting={Boolean(pdfExportJob)}
            canRevealStudio={!demoMode && !studioRevealed}
            onRevealStudio={handleRevealStudio}
            onUpdateConfig={(patch) =>
              setPrintConfig((prev) => ({ ...prev, ...patch }))
            }
            onClose={() => setExportModalOpen(false)}
            onPreviewSheets={() => {
              setExportModalOpen(false);
              navigateSection('print');
            }}
            onExecutePrint={handleExecutePrint}
            onSystemPrint={handleSystemPrint}
          />
        )}
      </Suspense>

      {/* Offscreen DOM Capture Tree for Reliable Cross-Browser PDF Export */}
      {pdfExportJob && (
        <div
          ref={pdfCaptureRef}
          aria-hidden="true"
          className="no-print pointer-events-none fixed -left-[99999px] top-0 z-[-1] bg-white"
        >
          <Suspense fallback={null}>
            <PrintSheetPreview
              garments={printGarments}
              allGarments={orderedGarments}
              navMap={navMap}
              meta={activeMeta}
              config={printConfig}
              coverCustomImage={coverCustomImage}
              captureOnly
            />
          </Suspense>
        </div>
      )}

      {/* Live PDF Export Progress Banner */}
      {pdfProgress && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed right-6 bottom-6 z-50 flex items-center gap-3 border border-[#0A0A0A] bg-white px-4 py-3 text-xs text-[#0A0A0A] shadow-xl"
        >
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
          <div className="min-w-[190px]">
            <p className="font-medium">{pdfProgress.statusText}</p>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden bg-[#ECEAE3]">
              <div
                className="h-full bg-[#0A0A0A] transition-[width] duration-150"
                style={{
                  width: `${
                    pdfProgress.total > 0
                      ? Math.round((pdfProgress.current / pdfProgress.total) * 100)
                      : 10
                  }%`,
                }}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              pdfCancelRef.current = true;
            }}
            aria-label="Cancel PDF export"
            className="border border-[#DCDAD3] p-1 text-[#525252] hover:border-[#0A0A0A] hover:text-[#0A0A0A] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Subtle Monochrome Feedback Toast */}
      {toastMessage && !pdfProgress && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed right-6 bottom-6 z-50 border border-[#0A0A0A] bg-[#0A0A0A] px-4 py-2.5 text-xs text-white shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
