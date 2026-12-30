import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ExternalLink,
  Film,
  Printer,
  SlidersHorizontal,
} from 'lucide-react';
import type { GarmentItem, ImageCrop, MediaSlot, MediaSlotKey } from '../types/catalogue';
import { MediaPlate } from './MediaPlate';
import { ColorSwatchList } from './ColorSwatchList';
import { SizeRunChips } from './SizeRunChips';
import { RunningHeader } from './CatalogueNavigation';
import {
  formatSpreadPageCode,
  getFabricFamilyName,
  type CatalogueNavigationMap,
} from '../utils/catalogueOrder';
import {
  conciseSourceNote,
  displayBuyerProductTitle,
  displayFabricComposition,
  filterDesignHighlightBullets,
  getBuyerVisibleValue,
  hasIncompleteFabricComposition,
} from '../utils/productDisplay';
import {
  resolveDetailGalleryVariant,
  shouldUseFullWidthColorways,
} from '../utils/detailGalleryLayout';
import { getSwatchDisplayScale } from '../data/factoryFabricColors';
import { useMobileDisplayMode } from '../utils/mobileMedia';
import { useLanguage } from '../i18n/LanguageContext';
import {
  translateCategory,
  translateComposition,
  translateFabricFamilyName,
  translateGender,
  translateSlotBadgeLabel,
} from '../i18n/catalogueVi';
import { getLocalizedGarmentCopy } from '../i18n/garmentsVi';

export type SpreadLeafSide = 'full' | 'verso' | 'recto';

interface GarmentSpreadProps {
  garment: GarmentItem;
  allGarments: GarmentItem[];
  spreadNumber?: number; // 1-based spread number matching TOC & Fabric Library
  navMap?: CatalogueNavigationMap;
  editMode: boolean;
  isWorkbench?: boolean;
  paperbackMode?: boolean;
  isShortlisted: boolean;
  embeddedInFlipbook?: boolean;
  side?: SpreadLeafSide;
  showSafeZones?: boolean;
  isPreviewLayer?: boolean;
  onPrev: () => void;
  onNext: () => void;
  onJumpToIndex: (index: number) => void;
  onJumpToGarmentId?: (garmentId: string) => void;
  onJumpToSpread?: (pageIndex: number) => void;
  onToggleShortlist: (id: string) => void;
  onReplaceFile: (garmentId: string, slotKey: MediaSlotKey, dataUrl: string) => void;
  onUpdateCrop: (garmentId: string, slotKey: MediaSlotKey, crop: ImageCrop) => void;
  onInspectMedia: (slot: MediaSlot, titleLabel: string, garmentTitle: string) => void;
  onOpenEditor: (focusSlot?: MediaSlotKey) => void;
  onOpenVideo: (garment: GarmentItem) => void;
  onExportCurrentPdf: () => void;
  onSelectFabricCode: (fabricCode: string) => void;
  onOpenFabricColorPicker?: (garment: GarmentItem) => void;
}

export const GarmentSpread: React.FC<GarmentSpreadProps> = React.memo(({
  garment,
  allGarments,
  spreadNumber,
  navMap,
  editMode,
  isWorkbench = false,
  paperbackMode = false,
  isShortlisted,
  embeddedInFlipbook = false,
  side = 'full',
  showSafeZones = false,
  isPreviewLayer = false,
  onPrev,
  onNext,
  onJumpToIndex,
  onJumpToSpread,
  onToggleShortlist,
  onReplaceFile,
  onUpdateCrop,
  onInspectMedia,
  onOpenEditor,
  onOpenVideo,
  onExportCurrentPdf,
  onSelectFabricCode,
  onOpenFabricColorPicker,
}) => {
  const isMobileDisplay = useMobileDisplayMode();
  const { lang } = useLanguage();
  const isVi = lang === 'vi';
  const locCopy = getLocalizedGarmentCopy(garment, lang);
  const canInteract = !paperbackMode && !isPreviewLayer;
  const paddedNumber = String(garment.index).padStart(2, '0');
  const paddedTotal = String(allGarments.length).padStart(2, '0');
  const effectiveSpread = spreadNumber ?? garment.index;
  const spreadPadded = String(effectiveSpread).padStart(2, '0');
  const versoPage = `P.${spreadPadded}A`;
  const rectoPage = `P.${spreadPadded}B`;
  const sectionId = garment.gender === 'Women' ? 'women' : 'men';
  const sectionStartSpread = navMap?.sections.find((s) => s.id === sectionId)?.startSpreadPage;
  const categoryStartSpread = navMap?.categoryRanges.find((c) => c.name === garment.category)?.firstPage;
  const fabricSpreadIdx = navMap?.fabricPageByCode.get(garment.specs.fabricRollRef);
  const fabricPageLabel =
    fabricSpreadIdx !== undefined ? formatSpreadPageCode(fabricSpreadIdx) : undefined;
  const fabricFamilyName = isVi
    ? translateFabricFamilyName(garment.specs.fabricRollRef, 'vi')
    : getFabricFamilyName(garment.specs.fabricRollRef);
  const mediaKeys: MediaSlotKey[] = ['hero', 'pocket', 'seam', 'swatch', 'custom'];
  const populatedCount = mediaKeys.filter((key) => Boolean(garment.media[key]?.url)).length;
  const sourceNote = conciseSourceNote(garment.dataFlags);
  const highlightBullets = filterDesignHighlightBullets(locCopy.keyFeatures);
  const [unavailableSlots, setUnavailableSlots] = useState<Partial<Record<MediaSlotKey, boolean>>>({});

  useEffect(() => {
    setUnavailableSlots({});
  }, [
    garment.id,
    garment.media.hero.url,
    garment.media.hero.fallbackUrl,
    garment.media.pocket.url,
    garment.media.seam.url,
    garment.media.swatch.url,
    garment.media.custom.url,
  ]);

  const markSlotUnavailable = (slotKey: MediaSlotKey) => {
    setUnavailableSlots((prev) => (prev[slotKey] ? prev : { ...prev, [slotKey]: true }));
  };

  const studioDetailSlots: { key: MediaSlotKey; label: string }[] = [
    { key: 'pocket', label: 'Detail 01' },
    { key: 'seam', label: 'Detail 02' },
    { key: 'custom', label: 'Detail 03' },
  ];
  const visibleStudioDetailSlots = studioDetailSlots.filter(({ key }) => {
    const slot = garment.media[key];
    return Boolean(slot.url || slot.fallbackUrl) && !unavailableSlots[key];
  });
  const hasSwatchAsset =
    Boolean(garment.media.swatch.url || garment.media.swatch.fallbackUrl) &&
    !unavailableSlots.swatch;
  const buyerColorwayCount = garment.colorways.filter(
    (color) =>
      getBuyerVisibleValue(color) && !color.toLowerCase().includes('pending')
  ).length;
  const hasHeroAsset =
    Boolean(garment.media.hero.url || garment.media.hero.fallbackUrl) &&
    !unavailableSlots.hero;

  const renderMedia = (
    slotKey: MediaSlotKey,
    titleLabel: string,
    aspectClass: string,
    compact = false,
    imageOverlay?: React.ReactNode,
    displayScale = 1,
    topOverlay?: React.ReactNode,
    overlayMode: 'gradient' | 'card' | 'tag' = 'gradient',
    fullHeight = false
  ) => {
    const slot = garment.media[slotKey];
    if (!isWorkbench && !slot.url && !slot.fallbackUrl) return null;
    const isSwatchSlot = slotKey === 'swatch';
    const canEditSlot = isWorkbench && !isSwatchSlot;
    const canReframeSlot = isWorkbench && !isPreviewLayer;
    const swatchHandler =
      isSwatchSlot && isWorkbench && !isPreviewLayer && onOpenFabricColorPicker
        ? () => onOpenFabricColorPicker(garment)
        : undefined;

    return (
      <MediaPlate
        slotKey={slotKey}
        slot={slot}
        aspectClass={aspectClass}
        titleLabel={titleLabel}
        editMode={editMode && !isPreviewLayer && canEditSlot}
        interactive={!paperbackMode}
        editable={canEditSlot}
        allowReframe={canReframeSlot}
        showBlankGuides={isWorkbench}
        compact={compact || !isWorkbench}
        fullHeight={fullHeight}
        displayScale={displayScale}
        topOverlay={topOverlay}
        imageOverlay={imageOverlay}
        overlayMode={overlayMode}
        customActionLabel={isSwatchSlot && isWorkbench ? (isVi ? 'Đổi màu' : 'Switch color') : undefined}
        onCustomClick={swatchHandler}
        onImageUnavailable={markSlotUnavailable}
        onReplaceFile={
          isPreviewLayer || !canEditSlot
            ? undefined
            : (key, url) => onReplaceFile(garment.id, key, url)
        }
        onUpdateCrop={
          isPreviewLayer || !isWorkbench
            ? undefined
            : (key, crop) => onUpdateCrop(garment.id, key, crop)
        }
        onInspect={
          isPreviewLayer || paperbackMode
            ? undefined
            : (s, label) => onInspectMedia(s, label, locCopy.title)
        }
        onOpenEditor={isPreviewLayer || !canEditSlot ? undefined : (key) => onOpenEditor(key)}
      />
    );
  };

  const renderDetailPlate = (
    slotKey: MediaSlotKey,
    label: string,
    aspectClass = 'h-full w-full',
    featuredFullHeight = true
  ) => {
    const slot = garment.media[slotKey];
    const hasLoadedAsset =
      Boolean(slot.url || slot.fallbackUrl) && !unavailableSlots[slotKey];

    if (!hasLoadedAsset) return null;

    return (
      <div
        key={slotKey}
        className={`flex h-full min-h-0 min-w-0 flex-col overflow-hidden bg-[#FAF9F5] ${
          slotKey === 'swatch' ? 'border border-[#E5E3DC]' : ''
        }`}
      >
        {renderMedia(
          slotKey,
          `${garment.sku} ${translateSlotBadgeLabel(label, lang)}`,
          aspectClass,
          true,
          undefined,
          slotKey === 'swatch'
            ? getSwatchDisplayScale(garment.specs.fabricRollRef, slot.url || slot.fallbackUrl)
            : 1,
          undefined,
          'tag',
          featuredFullHeight
        )}
      </div>
    );
  };

  const leafShell = (leafSide: 'verso' | 'recto', children: React.ReactNode) => {
    const verso = leafSide === 'verso';
    const isLeafFrame = side === 'verso' || side === 'recto';
    return (
      <div
        className={`relative flex min-h-0 flex-col bg-white ${
          isLeafFrame ? 'h-[842px] overflow-hidden' : 'h-full md:h-[842px] md:overflow-hidden'
        } ${
          isMobileDisplay
            ? 'px-5 py-5'
            : `py-6 ${verso ? 'pl-8 pr-12' : 'pl-12 pr-8'}`
        }`}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 ${
            isLeafFrame ? 'block' : 'hidden md:block'
          } ${isMobileDisplay ? 'w-5 opacity-45' : 'w-14'} ${
            verso ? 'spine-verso-shadow right-0' : 'spine-recto-shadow left-0'
          }`}
        />
        {showSafeZones && isWorkbench && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute top-4 bottom-4 border border-dashed border-[var(--metallic-soft)]/70 ${
              isMobileDisplay ? 'inset-x-3' : verso ? 'left-4 right-8' : 'left-8 right-4'
            }`}
          />
        )}
        {children}
      </div>
    );
  };

  const heroTopLockup = (
    <div className="space-y-2">
      {!isWorkbench && (
        <div className={canInteract ? 'pointer-events-auto' : 'pointer-events-none'}>
          <RunningHeader
            sectionId={sectionId}
            categoryLabel={translateCategory(garment.category, lang)}
            pageLabel={versoPage}
            rightContext="DREAM TOMORROW"
            overImage
            onSectionClick={
              canInteract && sectionStartSpread !== undefined && onJumpToSpread
                ? () => onJumpToSpread(sectionStartSpread)
                : undefined
            }
            onCategoryClick={
              canInteract && categoryStartSpread !== undefined && onJumpToSpread
                ? () => onJumpToSpread(categoryStartSpread)
                : undefined
            }
          />
        </div>
      )}
      <div className="flex items-start justify-between gap-3 [text-shadow:0_1px_10px_rgba(247,246,242,0.92)]">
        <span className="block font-serif text-4xl font-light leading-[0.86] tracking-tight text-[#111111] tabular-nums sm:text-[46px]">
          {paddedNumber}
        </span>
        {isWorkbench ? (
          <span className="pt-1 font-mono text-[8.5px] font-semibold uppercase tracking-[0.18em] text-[#33322F]">
            Dream Tomorrow
          </span>
        ) : canInteract && embeddedInFlipbook ? (
          <button
            type="button"
            onClick={() => onToggleShortlist(garment.id)}
            className={`pointer-events-auto relative inline-flex items-center gap-1.5 border px-2.5 py-1 text-[9.5px] font-medium transition-colors cursor-pointer pointer-coarse:after:absolute pointer-coarse:after:-inset-x-4 pointer-coarse:after:-inset-y-7 ${
              isMobileDisplay ? '' : 'backdrop-blur-xs '
            }${
              isShortlisted
                ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white'
                : 'border-[#111111]/20 bg-[#F7F6F2]/92 text-[#111111] hover:border-[#0A0A0A]'
            }`}
          >
            {isShortlisted ? <Check className="h-3 w-3" /> : <Bookmark className="h-3 w-3" />}
            <span>
              {isShortlisted
                ? isVi ? 'Đã lưu' : 'Saved'
                : isVi ? 'Lưu mẫu' : 'Save style'}
            </span>
          </button>
        ) : null}
      </div>
    </div>
  );

  const rawVisibleComposition =
    !hasIncompleteFabricComposition(garment.dataFlags) &&
    getBuyerVisibleValue(garment.specs.composition)
      ? displayFabricComposition(garment.specs.composition)
      : '';
  const visibleComposition = rawVisibleComposition
    ? translateComposition(rawVisibleComposition, lang)
    : '';

  const heroBottomCard = (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <h1 className="font-serif text-[23px] font-normal leading-[1.05] tracking-tight text-[#0A0A0A] sm:text-[26px]">
          {!isWorkbench ? displayBuyerProductTitle(locCopy.title) : locCopy.title}
        </h1>
        <span className="shrink-0 font-mono text-[10.5px] font-semibold tracking-[0.14em] text-[#2B2926] tabular-nums">
          {garment.sku}
        </span>
      </div>
      <div className="mt-1 flex items-center justify-between gap-3 text-[11px] text-[#3B3935]">
        <p className="min-w-0 truncate">
          <span className="font-medium text-[#171614]">{fabricFamilyName}</span>
          {visibleComposition ? (
            <span className="text-[#4E4C47]"> · {visibleComposition}</span>
          ) : null}
        </p>
        {!isWorkbench && canInteract && garment.videoUrl && (
          <button
            type="button"
            onClick={() => onOpenVideo(garment)}
            className="inline-flex shrink-0 items-center gap-1 font-mono text-[9.5px] font-semibold text-[#111111] underline decoration-[#8A877F] underline-offset-2 hover:decoration-[#111111] cursor-pointer"
          >
            <Film className="h-2.5 w-2.5" />
            <span>{garment.videoTitle || (isVi ? 'Video phom dáng' : 'Motion study')}</span>
          </button>
        )}
      </div>
    </div>
  );

  const isLeafFrame = side === 'verso' || side === 'recto';

  const versoLeaf = !isWorkbench ? (
    <div
      className={`relative flex w-full flex-col overflow-hidden bg-[#FAF9F5] ${
        isLeafFrame ? 'h-[842px]' : 'h-full min-h-[500px] md:h-[842px]'
      }`}
    >
      <div
        aria-hidden="true"
        className={`spine-verso-shadow pointer-events-none absolute inset-y-0 right-0 z-30 w-14 ${
          isLeafFrame ? 'block' : 'hidden md:block'
        }`}
      />
      {hasHeroAsset ? (
        <div
          className={`relative flex h-full w-full flex-1 flex-col ${
            isLeafFrame ? 'min-h-0' : 'min-h-[500px] md:min-h-0'
          }`}
        >
          {renderMedia(
            'hero',
            translateSlotBadgeLabel('Primary image', lang),
            'h-full w-full flex-1',
            true,
            heroBottomCard,
            1,
            heroTopLockup,
            'card',
            true
          )}
        </div>
      ) : (
        <div
          className={`relative flex h-full w-full flex-1 flex-col justify-between bg-[#FAF9F5] p-6 ${
            isLeafFrame ? 'min-h-0' : 'min-h-[460px] md:min-h-0'
          }`}
        >
          {heroTopLockup}
          <div className="my-auto px-6 py-10 text-center">
            <p className="font-serif text-3xl font-normal tracking-tight text-[#3E3C37]">
              {displayBuyerProductTitle(locCopy.title)}
            </p>
            <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#77756F]">
              {garment.sku} · {garment.specs.fabricRollRef}
            </p>
          </div>
          <div className="pt-2">{heroBottomCard}</div>
        </div>
      )}
    </div>
  ) : (
    leafShell(
      'verso',
      <>
        <header className="relative z-10 mb-3">
          <RunningHeader
            sectionId={sectionId}
            categoryLabel={translateCategory(garment.category, lang)}
            pageLabel={versoPage}
            rightContext={garment.sku}
            onSectionClick={
              canInteract && sectionStartSpread !== undefined && onJumpToSpread
                ? () => onJumpToSpread(sectionStartSpread)
                : undefined
            }
            onCategoryClick={
              canInteract && categoryStartSpread !== undefined && onJumpToSpread
                ? () => onJumpToSpread(categoryStartSpread)
                : undefined
            }
          />
        </header>

        <main className="relative z-10 flex min-h-0 flex-1 flex-col gap-2.5">
          {renderMedia(
            'hero',
            translateSlotBadgeLabel('Primary image', lang),
            isLeafFrame ? 'min-h-0 w-full flex-1' : 'min-h-[420px] md:min-h-0 w-full flex-1',
            false,
            heroBottomCard,
            1,
            heroTopLockup,
            'card',
            true
          )}

          {(sourceNote || (embeddedInFlipbook && !isPreviewLayer)) && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
              {sourceNote ? (
                <p className="flex max-w-[65ch] items-start gap-1.5 text-[9px] leading-relaxed text-[#77756F]">
                  <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                  <span>{sourceNote}</span>
                </p>
              ) : (
                <span />
              )}
              {embeddedInFlipbook && !isPreviewLayer && (
                <div className="flex shrink-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleShortlist(garment.id)}
                    className="inline-flex items-center gap-1.5 text-[10px] text-[#55534E] transition-colors hover:text-[#111] cursor-pointer"
                  >
                    {isShortlisted ? <Check className="h-3 w-3" /> : <Bookmark className="h-3 w-3" />}
                    <span>
                      {isShortlisted
                        ? isVi ? 'Đã lưu' : 'Saved'
                        : isVi ? 'Lưu mẫu' : 'Save style'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenEditor()}
                    className="inline-flex items-center gap-1.5 text-[10px] text-[#55534E] transition-colors hover:text-[#111] cursor-pointer"
                  >
                    <SlidersHorizontal className="h-3 w-3" />
                    <span>{isVi ? 'Chỉnh sửa' : 'Edit'}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E8E6E0] pt-2 text-[10px] text-[#111111]">
            <div className="flex items-center gap-4">
              {garment.videoUrl && (
                <button
                  type="button"
                  disabled={isPreviewLayer}
                  onClick={() => onOpenVideo(garment)}
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-[#111] cursor-pointer"
                >
                  <Film className="h-3 w-3" />
                  <span>{garment.videoTitle || (isVi ? 'Xem video' : 'View video')}</span>
                </button>
              )}
              {garment.productUrl && (
                <a
                  href={garment.productUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-[#111]"
                >
                  <ExternalLink className="h-3 w-3" />
                  <span>{isVi ? 'Liên kết sản phẩm' : 'Product source'}</span>
                </a>
              )}
            </div>
            <span className="font-mono text-[9px] font-semibold text-[#111111]">
              {populatedCount}/5 {isVi ? 'ảnh' : 'images'}
            </span>
          </div>
        </main>

        <footer className="relative z-10 mt-3 flex items-center justify-between border-t border-[#E8E6E0] pt-2 font-mono text-[9px] font-semibold text-[#111111] tabular-nums">
          <span>{versoPage}</span>
          <span>
            {isVi ? 'MẪU' : 'STYLE'} {paddedNumber} · {garment.productGroupVi.toUpperCase()}
          </span>
        </footer>
      </>
    )
  );

  const sharedHighlightsSection = (
    <section className="shrink-0">
      <p className="font-serif text-[15.5px] italic leading-[1.35] text-[#0A0A0A]">
        {locCopy.summary}
      </p>
      {highlightBullets.length > 0 && (
        <ul className="mt-2 grid grid-cols-2 gap-x-5 gap-y-1.5">
          {highlightBullets.map((feat, idx) => (
            <li
              key={idx}
              className={`flex min-w-0 items-baseline gap-2 text-[11.5px] leading-[1.36] text-[#24231F] ${
                highlightBullets.length === 3 && idx === 2 ? 'col-span-2' : ''
              }`}
            >
              <span aria-hidden="true" className="shrink-0 font-mono text-[10px] text-[#6B6860]">
                —
              </span>
              <span className="min-w-0">{feat}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  const detailMillSpecCard = (compactCard = false, showFabricLink = false) => {
    const millMetrics = [
      getBuyerVisibleValue(garment.specs.weightGsm),
      getBuyerVisibleValue(garment.specs.fabricWidth),
    ]
      .filter(Boolean)
      .join(' · ');

    return (
      <div
        className={`flex h-full min-h-0 flex-col justify-center ${
          compactCard ? 'py-0.5 pl-1' : 'border-l border-[#E8E6E0] py-1 pl-4'
        }`}
      >
        <div className="flex items-baseline justify-between gap-2">
          {showFabricLink && canInteract ? (
            <button
              type="button"
              onClick={() => onSelectFabricCode(garment.specs.fabricRollRef)}
              className="truncate font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#111111] underline decoration-[#B8B5AD] underline-offset-2 hover:decoration-[#111111] cursor-pointer"
            >
              {isVi ? 'Vải' : 'Fabric'} {garment.specs.fabricRollRef}
              {fabricPageLabel
                ? isVi
                  ? ` · Thư viện ${fabricPageLabel} →`
                  : ` · Library ${fabricPageLabel} →`
                : ''}
            </button>
          ) : (
            <span className="truncate font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#111111]">
              {isVi ? 'Vải' : 'Fabric'} {garment.specs.fabricRollRef}
              {showFabricLink && fabricPageLabel
                ? isVi
                  ? ` · Thư viện ${fabricPageLabel}`
                  : ` · Library ${fabricPageLabel}`
                : ''}
            </span>
          )}
          {millMetrics && (
            <span className="shrink-0 font-mono text-[9px] text-[#55534E] tabular-nums">
              {millMetrics}
            </span>
          )}
        </div>
        <p className="mt-1 truncate font-mono text-[8.5px] uppercase tracking-[0.08em] text-[#66645F]">
          {fabricFamilyName}
          {!compactCard && visibleComposition ? ` · ${visibleComposition}` : ''}
        </p>
        <p
          className={`mt-1 font-serif text-[#1F1E1B] ${
            compactCard ? 'line-clamp-2 text-[12.5px] leading-[1.32]' : 'text-[14px] leading-[1.42]'
          }`}
        >
          {locCopy.stretchFeelNote}
        </p>
      </div>
    );
  };

  const secondaryTextileBar = () => (
    <div className="grid h-[104px] shrink-0 grid-cols-[128px_minmax(0,1fr)] items-center gap-3.5 border-t border-[#EFECE6] pt-2.5">
      {hasSwatchAsset ? (
        <div className="h-full min-h-0 w-full overflow-hidden">
          {renderDetailPlate('swatch', 'Fabric Drape', 'h-full w-full', true)}
        </div>
      ) : (
        <div className="flex h-full w-full items-center justify-center border border-[#E5E3DC] bg-[#FAF9F5] p-1 text-center font-mono text-[8px] text-[#66645F]">
          {garment.specs.fabricRollRef}
        </div>
      )}
      <div className="min-h-0 min-w-0">
        {detailMillSpecCard(true, true)}
      </div>
    </div>
  );

  const renderStudioDetailGrid = (count: number) => {
    const variant = resolveDetailGalleryVariant(garment.category, count);

    if (count === 2) {
      const [first, second] = visibleStudioDetailSlots;
      const duoCols =
        variant === 'duo-tall-pillars'
          ? 'grid-cols-[1.14fr_0.86fr] gap-2.5'
          : variant === 'duo-wide-accent'
            ? 'grid-cols-[1.28fr_1fr] gap-2'
            : 'grid-cols-[1.06fr_1.2fr] gap-2';

      return (
        <div className={`grid min-h-[260px] w-full flex-1 ${duoCols} md:min-h-0`}>
          {renderDetailPlate(first.key, first.label, 'h-full w-full', true)}
          {renderDetailPlate(second.key, second.label, 'h-full w-full', true)}
        </div>
      );
    }

    const [primary, second, third] = visibleStudioDetailSlots;

    if (variant === 'trio-standing-left') {
      return (
        <div className="grid min-h-[280px] w-full flex-1 grid-cols-12 grid-rows-[1.12fr_1fr] gap-2 md:min-h-0">
          <div className="col-span-6 row-span-2 min-h-0 min-w-0">
            {renderDetailPlate(primary.key, primary.label, 'h-full w-full', true)}
          </div>
          <div className="col-span-6 min-h-0 min-w-0">
            {renderDetailPlate(second.key, second.label, 'h-full w-full', true)}
          </div>
          <div className="col-span-6 min-h-0 min-w-0">
            {renderDetailPlate(third.key, third.label, 'h-full w-full', true)}
          </div>
        </div>
      );
    }

    if (variant === 'trio-top-banner') {
      return (
        <div className="grid min-h-[280px] w-full flex-1 grid-cols-2 grid-rows-[1.15fr_1fr] gap-2 md:min-h-0">
          <div className="col-span-2 min-h-0 min-w-0">
            {renderDetailPlate(primary.key, primary.label, 'h-full w-full', true)}
          </div>
          <div className="min-h-0 min-w-0">
            {renderDetailPlate(second.key, second.label, 'h-full w-full', true)}
          </div>
          <div className="min-h-0 min-w-0">
            {renderDetailPlate(third.key, third.label, 'h-full w-full', true)}
          </div>
        </div>
      );
    }

    if (variant === 'trio-squares-left-big-right') {
      return (
        <div className="grid min-h-[280px] w-full flex-1 grid-cols-12 grid-rows-2 gap-2 md:min-h-0">
          <div className="col-span-5 min-h-0 min-w-0">
            {renderDetailPlate(second.key, second.label, 'h-full w-full', true)}
          </div>
          <div className="col-span-7 row-span-2 min-h-0 min-w-0">
            {renderDetailPlate(primary.key, primary.label, 'h-full w-full', true)}
          </div>
          <div className="col-span-5 min-h-0 min-w-0">
            {renderDetailPlate(third.key, third.label, 'h-full w-full', true)}
          </div>
        </div>
      );
    }

    return (
      <div className="grid min-h-[280px] w-full flex-1 grid-cols-12 grid-rows-2 gap-2 md:min-h-0">
        <div className="col-span-7 row-span-2 min-h-0 min-w-0">
          {renderDetailPlate(primary.key, primary.label, 'h-full w-full', true)}
        </div>
        <div className="col-span-5 min-h-0 min-w-0">
          {renderDetailPlate(second.key, second.label, 'h-full w-full', true)}
        </div>
        <div className="col-span-5 min-h-0 min-w-0">
          {renderDetailPlate(third.key, third.label, 'h-full w-full', true)}
        </div>
      </div>
    );
  };

  const renderBuyerDetailPlates = () => {
    const studioCount = visibleStudioDetailSlots.length;
    if (studioCount === 0 && !hasSwatchAsset) return null;

    // 0 studio detail closeups: keep AI drape compact beside mill spec & construction cards
    if (studioCount === 0 && hasSwatchAsset) {
      return (
        <div className="grid h-full min-h-[260px] w-full flex-1 grid-cols-[0.78fr_1.22fr] gap-2.5 md:min-h-0">
          <div className="flex min-h-0 flex-col justify-center">
            <div className="aspect-square max-h-[260px] w-full overflow-hidden">
              {renderDetailPlate('swatch', 'Fabric Drape', 'h-full w-full', true)}
            </div>
          </div>
          <div className="flex min-h-0 flex-col gap-2">
            <div className="min-h-0 flex-1">{detailMillSpecCard(false, true)}</div>
            <div className="grid shrink-0 grid-cols-2 gap-2 border border-[#E5E3DC] bg-white p-3">
              <div>
                <p className="font-mono text-[8px] font-semibold uppercase tracking-[0.12em] text-[#55534E]">
                  {isVi ? 'Đường May & Phom Dáng' : 'Seam & Silhouette'}
                </p>
                <p className="mt-1 text-[10.5px] leading-[1.35] text-[#1A1917]">
                  {locCopy.seamFinish}
                </p>
              </div>
              <div className="border-l border-[#EAE8E2] pl-2.5">
                <p className="font-mono text-[8px] font-semibold uppercase tracking-[0.12em] text-[#55534E]">
                  {isVi ? 'Túi & Chi Tiết Hoàn Thiện' : 'Pocket & Trim'}
                </p>
                <p className="mt-1 text-[10.5px] leading-[1.35] text-[#1A1917]">
                  {locCopy.pocketConstruction}
                </p>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // 1 studio detail closeup: studio plate dominates ~65% width; AI drape sits compactly above spec card
    if (studioCount === 1) {
      const only = visibleStudioDetailSlots[0];
      return (
        <div className="grid h-full min-h-[320px] w-full flex-1 grid-cols-[1.52fr_1fr] gap-2.5 md:min-h-0">
          <div className="min-h-0 min-w-0">
            {renderDetailPlate(only.key, only.label, 'h-full w-full', true)}
          </div>
          <div className="flex min-h-0 flex-col gap-2">
            {hasSwatchAsset && (
              <div className="h-[156px] shrink-0 overflow-hidden">
                {renderDetailPlate('swatch', 'Fabric Drape', 'h-full w-full', true)}
              </div>
            )}
            <div className="min-h-0 flex-1">{detailMillSpecCard(true, true)}</div>
          </div>
        </div>
      );
    }

    // 2 or 3 studio detail closeups: studio photography owns upper ~78%, AI drape sits in compact 88px Textile bar below
    return (
      <div className="flex h-full min-h-[340px] w-full flex-1 flex-col gap-2 md:min-h-0">
        {renderStudioDetailGrid(studioCount)}
        {secondaryTextileBar()}
      </div>
    );
  };

  const mergedColorAndSizeSection = (showPending = false) => {
    const colorCount = showPending ? garment.colorways.length : buyerColorwayCount;
    const fullWidthPalette = shouldUseFullWidthColorways(colorCount);
    const shadeUnitLabel = isVi ? 'màu' : colorCount === 1 ? 'shade' : 'shades';

    if (fullWidthPalette) {
      return (
        <section className="shrink-0 border-t border-[#E8E6E0] pt-2">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <div className="flex items-baseline gap-2">
              <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.13em] text-[#4E4C47]">
                {showPending
                  ? isVi ? 'Bảng Màu · Mã Vải' : 'Colorways · Shade Refs'
                  : isVi ? 'Bảng Màu' : 'Colorways'}
              </h3>
              <span className="font-mono text-[9px] text-[#55534E] tabular-nums">
                {colorCount} {shadeUnitLabel}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.11em] text-[#4E4C47]">
                {isVi ? 'Size' : 'Sizes'} · {translateGender(garment.gender, lang)}
              </span>
              <SizeRunChips sizeRun={garment.specs.sizeRun} size="xs" nowrap />
            </div>
          </div>
          <ColorSwatchList
            colorways={garment.colorways}
            fabricCode={garment.specs.fabricRollRef}
            compact
            editorial
            dense
            showPendingColorways={showPending}
          />
        </section>
      );
    }

    return (
      <section className="shrink-0 border-t border-[#E8E6E0] pt-2">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3.5">
          <div className="min-w-0">
            <div className="mb-1 flex items-baseline justify-between gap-2">
              <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.13em] text-[#4E4C47]">
                {showPending
                  ? isVi ? 'Bảng Màu · Mã Vải' : 'Colorways · Shade Refs'
                  : isVi ? 'Bảng Màu' : 'Colorways'}
              </h3>
              <span className="font-mono text-[9px] text-[#55534E] tabular-nums">
                {colorCount} {shadeUnitLabel}
              </span>
            </div>
            <ColorSwatchList
              colorways={garment.colorways}
              fabricCode={garment.specs.fabricRollRef}
              compact
              editorial
              dense
              showPendingColorways={showPending}
            />
          </div>

          <div className="shrink-0 border-l border-[#E8E6E0] pl-3.5">
            <div className="mb-1 flex items-baseline justify-between gap-2">
              <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.13em] text-[#4E4C47]">
                {isVi ? 'Dải Size' : 'Size Run'}
              </h3>
              <span className="font-mono text-[8.5px] text-[#55534E]">
                {translateGender(garment.gender, lang)}
              </span>
            </div>
            <SizeRunChips sizeRun={garment.specs.sizeRun} size="xs" nowrap />
          </div>
        </div>
      </section>
    );
  };

  const rectoFooter = (
    <footer className="relative z-10 mt-2 flex items-center justify-between gap-3 border-t border-[#E8E6E0] pt-2 font-mono text-[10px] font-semibold text-[#111111] tabular-nums">
      {canInteract ? (
        <button
          type="button"
          onClick={() => onSelectFabricCode(garment.specs.fabricRollRef)}
          className="truncate text-left uppercase tracking-[0.06em] text-[#1D1C1A] underline decoration-[#9A968E] underline-offset-2 hover:text-[#0A0A0A] hover:decoration-[#0A0A0A] cursor-pointer"
        >
          {isVi ? 'VẢI' : 'FABRIC'} {garment.specs.fabricRollRef}
          {fabricPageLabel
            ? isVi
              ? ` — Xem Thư Viện Vải ${fabricPageLabel} →`
              : ` — See Fabric Library ${fabricPageLabel} →`
            : ` · ${fabricFamilyName}`}
        </button>
      ) : (
        <span className="truncate uppercase tracking-[0.06em] text-[#1D1C1A]">
          {isVi ? 'VẢI' : 'FABRIC'} {garment.specs.fabricRollRef}
          {fabricPageLabel
            ? isVi
              ? ` — Xem Thư Viện Vải ${fabricPageLabel} →`
              : ` — See Fabric Library ${fabricPageLabel} →`
            : ` · ${fabricFamilyName}`}
        </span>
      )}
      <span className="shrink-0">
        {paddedNumber}.B–E · {rectoPage}
      </span>
    </footer>
  );

  const rectoLeaf = !isWorkbench ? (
    <div
      className={`relative flex w-full flex-col overflow-hidden bg-white ${
        isLeafFrame ? 'h-[842px]' : 'h-full md:h-[842px]'
      } ${isMobileDisplay ? 'px-5 pt-4 pb-4' : 'pt-5 pb-4 pl-10 pr-7'}`}
    >
      <div
        aria-hidden="true"
        className={`spine-recto-shadow pointer-events-none absolute inset-y-0 left-0 z-30 ${
          isLeafFrame ? 'block' : 'hidden md:block'
        } ${isMobileDisplay ? 'w-5 opacity-45' : 'w-14'}`}
      />

      <header className="relative z-10 mb-3 shrink-0">
        <RunningHeader
          sectionId={sectionId}
          categoryLabel={isVi ? 'Chi Tiết & Chất Liệu' : 'Details & Material'}
          pageLabel={rectoPage}
          rightContext={garment.sku}
          onSectionClick={
            canInteract && sectionStartSpread !== undefined && onJumpToSpread
              ? () => onJumpToSpread(sectionStartSpread)
              : undefined
          }
        />
      </header>

      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        {visibleStudioDetailSlots.length > 0 || hasSwatchAsset ? (
          renderBuyerDetailPlates()
        ) : (
          <div className="grid h-full min-h-[260px] flex-1 grid-rows-[1fr_auto] gap-3 md:min-h-0">
            {detailMillSpecCard(false, true)}
            <div className="grid grid-cols-2 gap-3 border-t border-[#E8E6E0] pt-3">
              <div>
                <p className="font-mono text-[8.5px] font-semibold uppercase tracking-[0.12em] text-[#55534E]">
                  {isVi ? 'Đường May & Phom Dáng' : 'Seam & Silhouette'}
                </p>
                <p className="mt-1 text-[11px] leading-[1.38] text-[#1A1917]">
                  {locCopy.seamFinish}
                </p>
              </div>
              <div className="border-l border-[#EAE8E2] pl-3">
                <p className="font-mono text-[8.5px] font-semibold uppercase tracking-[0.12em] text-[#55534E]">
                  {isVi ? 'Túi & Chi Tiết Hoàn Thiện' : 'Pocket & Trim Finish'}
                </p>
                <p className="mt-1 text-[11px] leading-[1.38] text-[#1A1917]">
                  {locCopy.pocketConstruction}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="relative z-10 flex shrink-0 flex-col bg-white pt-3.5">
        <div className="space-y-3">
          {sharedHighlightsSection}
          {mergedColorAndSizeSection(false)}
        </div>
      </div>
    </div>
  ) : (
    leafShell(
      'recto',
      <>
        <header className="relative z-10 mb-2.5">
          <RunningHeader
            sectionId={sectionId}
            categoryLabel={translateCategory(garment.category, lang)}
            pageLabel={rectoPage}
            rightContext={`${garment.sku} · ${isVi ? 'VẢI' : 'FABRIC'} ${garment.specs.fabricRollRef}`}
            onSectionClick={
              canInteract && sectionStartSpread !== undefined && onJumpToSpread
                ? () => onJumpToSpread(sectionStartSpread)
                : undefined
            }
            onCategoryClick={
              canInteract && categoryStartSpread !== undefined && onJumpToSpread
                ? () => onJumpToSpread(categoryStartSpread)
                : undefined
            }
          />
        </header>

        <main className="relative z-10 flex min-h-0 flex-1 flex-col justify-between gap-2.5">
          <section className="flex min-h-0 flex-1 flex-col gap-2">
            <div className="flex shrink-0 items-baseline justify-between gap-3">
              <h2 className="font-serif text-[20px] tracking-tight text-[#111111]">
                {isVi ? 'Chi Tiết & Chất Liệu' : 'Details & Material'}
              </h2>
              {!isPreviewLayer && onOpenFabricColorPicker && (
                <button
                  type="button"
                  onClick={() => onOpenFabricColorPicker(garment)}
                  className="font-mono text-[9.5px] font-semibold text-[#111111] underline decoration-[#B8B5AD] underline-offset-2 hover:decoration-[#111111] cursor-pointer"
                >
                  {isVi
                    ? `Đổi mẫu vải (${garment.specs.fabricRollRef})`
                    : `Switch swatch (${garment.specs.fabricRollRef})`}
                </button>
              )}
            </div>

            {/* Primary Studio Detail Slots */}
            <div className="grid min-h-0 flex-1 grid-cols-12 grid-rows-2 gap-1.5">
              <div className="col-span-7 row-span-2 min-h-0 min-w-0">
                {renderMedia(
                  'pocket',
                  translateSlotBadgeLabel('Detail 01', lang),
                  'h-full w-full',
                  true,
                  undefined,
                  1,
                  undefined,
                  'tag',
                  true
                )}
              </div>
              <div className="col-span-5 min-h-0 min-w-0">
                {renderMedia(
                  'seam',
                  translateSlotBadgeLabel('Detail 02', lang),
                  'h-full w-full',
                  true,
                  undefined,
                  1,
                  undefined,
                  'tag',
                  true
                )}
              </div>
              <div className="col-span-5 min-h-0 min-w-0">
                {renderMedia(
                  'custom',
                  translateSlotBadgeLabel('Detail 03', lang),
                  'h-full w-full',
                  true,
                  undefined,
                  1,
                  undefined,
                  'tag',
                  true
                )}
              </div>
            </div>

            {/* Compact Secondary Textile Drape Slot + Mill Spec */}
            <div className="grid h-[94px] shrink-0 grid-cols-[118px_minmax(0,1fr)] gap-2">
              <div className="min-h-0 min-w-0">
                {garment.media.swatch.url ? (
                  renderMedia(
                    'swatch',
                    translateSlotBadgeLabel('Fabric Drape', lang),
                    'h-full w-full',
                    true,
                    <div
                      className={`inline-flex max-w-full items-center border border-[#111111]/15 bg-[#FAF9F5]/95 px-1.5 py-0.5 font-mono text-[8px] font-semibold uppercase tracking-[0.06em] text-[#111111] shadow-xs ${
                        isMobileDisplay ? '' : 'backdrop-blur-xs'
                      }`}
                    >
                      {canInteract ? (
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            onSelectFabricCode(garment.specs.fabricRollRef);
                          }}
                          className="truncate underline decoration-[#8E8B84] underline-offset-2 hover:text-[#0A0A0A] hover:decoration-[#111111] cursor-pointer"
                        >
                          {garment.specs.fabricRollRef}
                          {fabricPageLabel ? ` (${fabricPageLabel})` : ''}
                        </button>
                      ) : (
                        <span className="truncate">
                          {garment.specs.fabricRollRef}
                          {fabricPageLabel ? ` (${fabricPageLabel})` : ''}
                        </span>
                      )}
                    </div>,
                    getSwatchDisplayScale(
                      garment.specs.fabricRollRef,
                      garment.media.swatch.url || garment.media.swatch.fallbackUrl
                    ),
                    undefined,
                    'tag',
                    true
                  )
                ) : (
                  <button
                    type="button"
                    disabled={isPreviewLayer || !onOpenFabricColorPicker}
                    onClick={() => onOpenFabricColorPicker?.(garment)}
                    className="flex h-full w-full flex-col items-center justify-center border border-dashed border-[#D8D6D0] bg-[#F7F6F2] px-1 text-center transition-colors hover:border-[#0A0A0A] cursor-pointer disabled:cursor-default"
                  >
                    <span className="font-mono text-[8px] font-semibold uppercase tracking-wide text-[#55534E]">
                      Select {garment.specs.fabricRollRef}
                    </span>
                  </button>
                )}
              </div>
              <div className="min-h-0 min-w-0">{detailMillSpecCard(true, true)}</div>
            </div>
          </section>

          <div className="shrink-0 space-y-2.5">
            {sharedHighlightsSection}
            {mergedColorAndSizeSection(true)}
          </div>
        </main>

        {rectoFooter}
      </>
    )
  );

  if (side === 'verso') return versoLeaf;
  if (side === 'recto') return rectoLeaf;

  return (
    <div className={embeddedInFlipbook ? '' : 'mx-auto max-w-[1360px] px-6 py-8 lg:px-10 lg:py-10'}>
      {!embeddedInFlipbook && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-4">
            <button type="button" onClick={onPrev} className="inline-flex items-center gap-1.5 text-[#55534E] hover:text-[#111]">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{isVi ? 'Trang trước' : 'Previous'}</span>
            </button>
            <label className="flex items-center gap-1.5 font-mono text-xs text-[#24231F]">
              <span className="sr-only">Jump to style code</span>
              <select
                value={garment.index}
                onChange={(event) => onJumpToIndex(Number(event.target.value))}
                className="bg-white py-1 font-mono text-xs text-[#24231F] focus:outline-none"
              >
                {allGarments.map((item) => (
                  <option key={item.id} value={item.index}>
                    {String(item.index).padStart(2, '0')} · {item.sku} ({translateGender(item.gender, lang)})
                  </option>
                ))}
              </select>
              <span className="text-[#77756F]">
                {isVi ? `/ ${paddedTotal}` : `of ${paddedTotal}`}
              </span>
            </label>
            <button type="button" onClick={onNext} className="inline-flex items-center gap-1.5 text-[#55534E] hover:text-[#111]">
              <span>{isVi ? 'Trang sau' : 'Next'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {isWorkbench && (
              <span className="font-mono text-[10px] text-[#77756F]">
                {populatedCount}/5 {isVi ? 'ảnh' : 'images'}
              </span>
            )}
            <button
              type="button"
              onClick={() => onToggleShortlist(garment.id)}
              className="inline-flex items-center gap-1.5 text-xs text-[#55534E] hover:text-[#111]"
            >
              {isShortlisted ? <Check className="h-3 w-3" /> : <Bookmark className="h-3 w-3" />}
              <span>
                {isShortlisted
                  ? isVi ? 'Đã lưu' : 'Saved'
                  : isVi ? 'Lưu mẫu' : 'Save style'}
              </span>
            </button>
            {isWorkbench && (
              <button type="button" onClick={() => onOpenEditor()} className="inline-flex items-center gap-1.5 text-xs text-[#55534E] hover:text-[#111]">
                <SlidersHorizontal className="h-3 w-3" />
                <span>{isVi ? 'Chỉnh sửa' : 'Edit'}</span>
              </button>
            )}
            <button type="button" onClick={onExportCurrentPdf} className="inline-flex items-center gap-1.5 text-xs text-[#55534E] hover:text-[#111]">
              <Printer className="h-3 w-3" />
              <span>{isVi ? 'Xuất PDF' : 'Export PDF'}</span>
            </button>
          </div>
        </div>
      )}

      <div className="relative grid h-full grid-cols-1 bg-white lg:grid-cols-2">
        {versoLeaf}
        {rectoLeaf}
        <div
          aria-hidden="true"
          className="book-spine-crease pointer-events-none absolute inset-y-0 left-1/2 hidden w-1.5 -translate-x-1/2 lg:block"
        />
      </div>
    </div>
  );
});
