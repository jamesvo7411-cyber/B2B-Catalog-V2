import React from 'react';
import { Printer, Ruler } from 'lucide-react';
import type {
  CatalogueMetadata,
  GarmentItem,
  MediaSlot,
  PrintConfig,
} from '../types/catalogue';
import { imageCropStyle } from '../utils/media';
import { RunningHeader } from './CatalogueNavigation';
import { ProductSpecStrip } from './ProductSpecStrip';
import { SizeRunChips } from './SizeRunChips';
import { SizeChartLeafBody, ThankYouLeafBody } from './SizeChartSpread';
import { getFactoryFabricColors, getSwatchDisplayScale } from '../data/factoryFabricColors';
import { getMeasuredSwatchColor } from '../data/measuredSwatchColors';
import {
  getFabricFamilyName,
  type CatalogueNavigationMap,
} from '../utils/catalogueOrder';
import {
  deriveStretchProfile,
  formatPantoneOrPending,
  isLegacyFloatingSwatchProgram,
} from '../utils/fabricEditorial';
import {
  conciseSourceNote,
  displayBuyerProductTitle,
  filterDesignHighlightBullets,
  getBuyerVisibleValue,
} from '../utils/productDisplay';
import {
  getDenseColorwayColumns,
  resolveDetailGalleryVariant,
  shouldUseFullWidthColorways,
} from '../utils/detailGalleryLayout';
import {
  BRAND_LOGO_PATH,
  CATEGORIES,
  CM_OEM_ODM_PILLARS,
  COVER_ATELIER_ILLUSTRATION,
  PRINT_PRODUCTION_SPEC,
  STAGE_LABELS,
  buildFabricSwatchPrograms,
  getColorSwatchHex,
} from '../data/garments';

interface PrintSheetPreviewProps {
  garments: GarmentItem[];
  allGarments: GarmentItem[];
  navMap?: CatalogueNavigationMap;
  meta: CatalogueMetadata;
  config: PrintConfig;
  coverCustomImage?: string;
  isPrintOnlyPortal?: boolean;
  captureOnly?: boolean;
  onUpdateConfig?: (next: Partial<PrintConfig>) => void;
  onTriggerPrint?: () => void;
}

const CropAndSpineMarks: React.FC<{ isLandscape: boolean }> = ({ isLandscape }) => (
  <>
    {/* Outer 3mm Trim / Crop Registration Corner Marks */}
    <span aria-hidden="true" className="pointer-events-none absolute top-2.5 left-2.5 h-3 w-3 border-t border-l border-[#9A9A9A]" />
    <span aria-hidden="true" className="pointer-events-none absolute top-2.5 right-2.5 h-3 w-3 border-t border-r border-[#9A9A9A]" />
    <span aria-hidden="true" className="pointer-events-none absolute bottom-2.5 left-2.5 h-3 w-3 border-b border-l border-[#9A9A9A]" />
    <span aria-hidden="true" className="pointer-events-none absolute bottom-2.5 right-2.5 h-3 w-3 border-b border-r border-[#9A9A9A]" />

    {/* Center Binding Spine Fold Tick Marks in Landscape Two-Page Spreads */}
    {isLandscape && (
      <>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1 left-1/2 h-3 w-px -translate-x-1/2 bg-[#A3A3A3]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-1 left-1/2 h-3 w-px -translate-x-1/2 bg-[#A3A3A3]"
        />
      </>
    )}
  </>
);

const PrintPlateBox: React.FC<{
  slot: MediaSlot;
  label: string;
  aspectClass: string;
  showBlankGuides: boolean;
  fullHeight?: boolean;
  displayScale?: number;
  hint?: string;
  topOverlay?: React.ReactNode;
  imageOverlay?: React.ReactNode;
  overlayMode?: 'gradient' | 'card' | 'tag';
  lazyLoad?: boolean;
}> = ({
  slot,
  label,
  aspectClass,
  showBlankGuides,
  fullHeight = false,
  displayScale = 1,
  hint,
  topOverlay,
  imageOverlay,
  overlayMode = 'gradient',
  lazyLoad = false,
}) => {
  const [useFallback, setUseFallback] = React.useState(false);
  const [imgError, setImgError] = React.useState(false);

  React.useEffect(() => {
    setUseFallback(false);
    setImgError(false);
  }, [slot.url, slot.fallbackUrl]);

  const imageSrc = !imgError
    ? useFallback && slot.fallbackUrl
      ? slot.fallbackUrl
      : slot.url || slot.fallbackUrl || ''
    : '';
  const scaledStyle = imageCropStyle(slot.crop, displayScale);

  return (
    <div className={`flex flex-col ${fullHeight ? 'h-full flex-1' : ''}`}>
      <div
        className={`relative w-full overflow-hidden bg-[#FAF9F5] ${
          fullHeight ? 'h-full flex-1' : ''
        } ${aspectClass}`}
      >
        {imageSrc ? (
          <>
            <img
              src={imageSrc}
              alt={`${label} — ${slot.caption}`}
              loading={lazyLoad ? 'lazy' : 'eager'}
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => {
                if (!useFallback && slot.fallbackUrl) {
                  setUseFallback(true);
                } else {
                  setImgError(true);
                }
              }}
              style={scaledStyle}
              className="h-full w-full object-cover"
            />
            {topOverlay && (
              <div className="pointer-events-none absolute top-3 left-3 right-3 z-20">
                {topOverlay}
              </div>
            )}
            {imageOverlay && (
              overlayMode === 'card' ? (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#F7F6F2]/94 via-[#F7F6F2]/80 via-65% to-transparent px-4 pb-2.5 pt-8 text-[#0A0A0A]">
                  {imageOverlay}
                </div>
              ) : overlayMode === 'tag' ? (
                <div className="pointer-events-none absolute inset-x-2 bottom-2 z-10 flex items-end justify-between gap-2">
                  {imageOverlay}
                </div>
              ) : (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 pb-3 pt-10 text-white">
                  {imageOverlay}
                </div>
              )
            )}
          </>
        ) : (
          <div
            className={`${
              showBlankGuides
                ? 'plate-blueprint-bg'
                : 'border border-dashed border-[#D8D6D0] bg-[#FAF9F5]'
            } flex h-full w-full flex-col items-center justify-center p-2.5 text-center`}
          >
            {showBlankGuides ? (
              <>
                <span className="font-sans text-[11px] font-medium text-[#262626]">{label}</span>
                <span className="mt-0.5 font-mono text-[9.5px] text-[#737373] tabular-nums">
                  {slot.aspectLabel}
                </span>
              </>
            ) : (
              <>
                <span className="font-mono text-[8px] font-semibold uppercase tracking-[0.12em] text-[#55534E]">
                  {label}
                </span>
                {hint && (
                  <span className="mt-0.5 text-[8px] leading-snug text-[#77756F]">
                    {hint}
                  </span>
                )}
              </>
            )}
          </div>
        )}
      </div>
      {overlayMode !== 'card' && overlayMode !== 'tag' && (
        <div className="mt-1 flex items-baseline justify-between gap-2 text-[10px]">
          <span className="font-serif italic text-[#24231F] truncate">{slot.caption}</span>
          <span className="font-mono text-[9px] text-[#55534E] shrink-0">{STAGE_LABELS[slot.stage]}</span>
        </div>
      )}
    </div>
  );
};

export const PrintSheetPreview: React.FC<PrintSheetPreviewProps> = ({
  garments,
  allGarments,
  navMap,
  meta,
  config,
  coverCustomImage = '',
  isPrintOnlyPortal = false,
  captureOnly = false,
  onUpdateConfig,
  onTriggerPrint,
}) => {
  const isLandscape = config.orientation === 'landscape';
  const showCoverAndIndex = config.includeCover && config.scope !== 'current';
  const showIndex = config.includeIndex && config.scope !== 'current';
  const showFabrics = config.includeFabrics && config.scope !== 'current';

  const fabricPrograms = showFabrics
    ? navMap?.orderedFabrics ?? buildFabricSwatchPrograms(allGarments)
    : [];
  const fabricChunks: typeof fabricPrograms[] = [];
  for (let i = 0; i < fabricPrograms.length; i += 4) {
    fabricChunks.push(fabricPrograms.slice(i, i + 4));
  }

  const fabricPrintPageByCode = new Map<string, number>();
  const coverSheetOffset = showCoverAndIndex ? 1 : 0;
  const indexSheetOffset = showIndex ? 1 : 0;
  const productPageOffset = coverSheetOffset + indexSheetOffset;
  const fabricSheetOffset = productPageOffset + garments.length;
  fabricChunks.forEach((chunk, chunkIdx) => {
    const sheetNum = fabricSheetOffset + chunkIdx + 1;
    chunk.forEach((prog) => fabricPrintPageByCode.set(prog.fabricCode, sheetNum));
  });

  const showClosingPages = config.scope === 'all';
  const totalPages =
    coverSheetOffset +
    indexSheetOffset +
    garments.length +
    fabricChunks.length +
    (showClosingPages ? 2 : 0);

  const sheetBaseClass =
    isPrintOnlyPortal || captureOnly
      ? `print-sheet relative flex flex-col justify-between bg-white px-6 py-5 text-[#0A0A0A] ${
          isLandscape ? 'w-[1190px] min-h-[842px]' : 'w-[794px] min-h-[1123px]'
        }`
      : `print-sheet relative mx-auto mb-10 flex flex-col justify-between border border-[#E0E0E0] bg-white px-6 py-6 text-[#0A0A0A] shadow-[0_1px_4px_rgba(0,0,0,0.04)] ${
          isLandscape ? 'max-w-[1190px] min-h-[842px]' : 'max-w-[794px] min-h-[1123px]'
        }`;

  // Asymmetric left-page / right-page spread gutter helpers for physical binding safety
  const versoSafeCls = isLandscape
    ? 'relative flex flex-col justify-between pl-4 pr-8 border-r border-dashed border-[#E5E5E5]'
    : 'relative flex flex-col justify-between pb-4';
  const rectoSafeCls = isLandscape
    ? 'relative flex flex-col justify-between pl-8 pr-4'
    : 'relative flex flex-col justify-between pt-2';

  let pageCursor = 0;

  return (
    <div
      className={
        isPrintOnlyPortal
          ? 'print-only-root hidden'
          : captureOnly
            ? 'bg-white'
            : 'mx-auto max-w-[1360px] px-6 py-10 lg:px-10 lg:py-14'
      }
    >
      {/* Interactive Preview Toolbar (Screen Only) */}
      {!isPrintOnlyPortal && !captureOnly && onUpdateConfig && onTriggerPrint && (
        <div className="no-print mb-10 flex flex-col justify-between gap-6 border-b border-[#E5E5E5] pb-8 lg:flex-row lg:items-end">
          <div>
            <p className="font-mono text-xs tracking-wider text-[var(--metallic-strong)]">
              Flat Print-Ready Binding Layout · Zero 3D Transforms
            </p>
            <h1 className="mt-2 font-sans text-3xl font-semibold tracking-tight text-[#0A0A0A] sm:text-4xl">
              High-Resolution Landscape PDF Export
            </h1>
            <p className="mt-2 max-w-[68ch] text-sm text-[#525252]">
              Flat vector spreads ({totalPages} {totalPages === 1 ? 'sheet' : 'sheets'}) structured with asymmetric Verso/Recto binding gutters ({PRINT_PRODUCTION_SPEC.innerGutterMm}mm spine · {PRINT_PRODUCTION_SPEC.outerMarginMm}mm outer · {PRINT_PRODUCTION_SPEC.bleedMm}mm bleed readiness) for clean PDF output without cut-off elements.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center border border-[#E5E5E5] bg-white">
              <button
                type="button"
                onClick={() => onUpdateConfig({ orientation: 'landscape' })}
                className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                  isLandscape ? 'bg-[#0A0A0A] text-white' : 'text-[#525252] hover:text-[#0A0A0A]'
                }`}
              >
                A4 Landscape
              </button>
              <button
                type="button"
                onClick={() => onUpdateConfig({ orientation: 'portrait' })}
                className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                  !isLandscape ? 'bg-[#0A0A0A] text-white' : 'text-[#525252] hover:text-[#0A0A0A]'
                }`}
              >
                A4 Portrait
              </button>
            </div>

            <button
              type="button"
              onClick={() => onUpdateConfig({ showCropMarks: !config.showCropMarks })}
              className={`border px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                config.showCropMarks
                  ? 'border-[#0A0A0A] text-[#0A0A0A]'
                  : 'border-[#E5E5E5] text-[#737373]'
              }`}
            >
              Crop &amp; Spine Marks: {config.showCropMarks ? 'On' : 'Off'}
            </button>

            <button
              type="button"
              onClick={() => onUpdateConfig({ showSafeZones: !config.showSafeZones })}
              className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                config.showSafeZones
                  ? 'border-[#0A0A0A] text-[#0A0A0A]'
                  : 'border-[#E5E5E5] text-[#737373]'
              }`}
            >
              <Ruler className="h-3 w-3" />
              <span>Safe Zones: {config.showSafeZones ? 'On' : 'Off'}</span>
            </button>

            <button
              type="button"
              onClick={() => onUpdateConfig({ showBlankGuides: !config.showBlankGuides })}
              className={`border px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                config.showBlankGuides
                  ? 'border-[#0A0A0A] text-[#0A0A0A]'
                  : 'border-[#E5E5E5] text-[#737373]'
              }`}
            >
              Slot Labels: {config.showBlankGuides ? 'On' : 'Off'}
            </button>

            <button
              type="button"
              onClick={onTriggerPrint}
              className="inline-flex items-center gap-2 bg-[#0A0A0A] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#262626] whitespace-nowrap cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / Save High-Res PDF</span>
            </button>
          </div>
        </div>
      )}

      {/* ====================================================================
          PAGE 1: COVER & CM / OEM / ODM SPREAD (VERSO | RECTO)
          ==================================================================== */}
      {showCoverAndIndex && (() => {
        pageCursor += 1;
        return (
          <section className={sheetBaseClass}>
            {config.showCropMarks && <CropAndSpineMarks isLandscape={isLandscape} />}

            <div className={`grid flex-1 ${isLandscape ? 'grid-cols-2' : 'grid-cols-1 gap-6'}`}>
              {/* Left Verso */}
              <div className={versoSafeCls}>
                {config.showSafeZones && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-2 right-6 border border-dashed border-[var(--metallic-soft)]/70"
                  />
                )}
                <RunningHeader
                  sectionId="introduction"
                  categoryLabel="OVERVIEW"
                  pageLabel={`P.${String(pageCursor).padStart(2, '0')}A`}
                  rightContext="CM · OEM · ODM PORTFOLIO"
                />

                <div className="my-auto space-y-4 py-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--metallic-strong)]">
                        B2B Apparel &amp; Textile Portfolio
                      </p>
                      <h2 className="mt-1 font-serif text-4xl font-normal tracking-tight text-[#0A0A0A]">
                        Dream Tomorrow
                      </h2>
                    </div>
                    <img
                      src={BRAND_LOGO_PATH}
                      alt="Dream Tomorrow Monogram"
                      className="h-10 w-auto object-contain"
                    />
                  </div>
                  <p className="font-mono text-[10.5px] text-[var(--metallic-strong)]">{meta.edition}</p>
                  <div className="h-px w-16 metallic-rule" />
                  <p className="max-w-[54ch] text-xs leading-relaxed text-[#525252]">
                    {meta.subtitle}
                  </p>

                  <div className="grid grid-cols-3 gap-3 border-t border-[#E5E5E5] pt-3.5 text-[9.5px]">
                    {CM_OEM_ODM_PILLARS.map((p) => (
                      <div key={p.code} className="flex flex-col">
                        <div className="aspect-[4/3] w-full overflow-hidden border border-[#E6E4DE] bg-[#FAF9F5]">
                          <img
                            src={p.illustration}
                            alt={`${p.code} — ${p.title}`}
                            referrerPolicy="no-referrer"
                            className={`h-full w-full object-cover ${p.cropScaleClass}`}
                          />
                        </div>
                        <p className="mt-2 font-mono text-[9.5px] font-semibold text-[#0A0A0A]">
                          {p.index} · {p.code} — {p.title}
                        </p>
                        <p className="mt-1 leading-relaxed text-[#525252]">{p.detail}</p>
                        <p className="mt-1.5 border-t border-[#EFEFEF] pt-1 text-[8.5px] text-[#404040]">
                          <span className="font-mono uppercase text-[#737373]">Client: </span>
                          {p.buyerSupplies}
                        </p>
                        <p className="text-[8.5px] text-[#0A0A0A]">
                          <span className="font-mono uppercase text-[#737373]">DT: </span>
                          {p.dtDelivers}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[#E5E5E5] pt-3 font-mono text-[10px] text-[#737373]">
                  <span>{String(pageCursor).padStart(2, '0')}A</span>
                  <span>{meta.contactEmail}</span>
                </div>
              </div>

              {/* Right Recto */}
              <div className={rectoSafeCls}>
                {config.showSafeZones && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-6 right-2 border border-dashed border-[var(--metallic-soft)]/70"
                  />
                )}
                <RunningHeader
                  sectionId="introduction"
                  categoryLabel="COVER PLATE"
                  pageLabel={`P.${String(pageCursor).padStart(2, '0')}B`}
                  rightContext={`${garments.length} STYLES · ${fabricPrograms.length || 15} FABRICS`}
                />

                <div className="my-auto py-4">
                  <div className="relative mx-auto aspect-[3/4] max-h-[540px] w-full overflow-hidden border border-[#DCDCDC] bg-[#FAF9F5]">
                    <img
                      src={coverCustomImage || COVER_ATELIER_ILLUSTRATION}
                      alt="Dream Tomorrow Cover"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <p className="mt-2 text-center font-serif text-xs italic text-[#404040]">
                    Fig. 00 — Knitwear &amp; Woven Manufacturing Monograph
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-[#E5E5E5] pt-3 font-mono text-[10px] text-[#737373] tabular-nums">
                  <span>{PRINT_PRODUCTION_SPEC.pageFormat}</span>
                  <span>
                    {String(pageCursor).padStart(2, '0')} / {String(totalPages).padStart(2, '0')}
                  </span>
                </div>
              </div>
            </div>
          </section>
        );
      })()}

      {/* ====================================================================
          PAGE 2: COLLECTION INDEX SPREAD (MEN'S VERSO | WOMEN'S RECTO)
          ==================================================================== */}
      {showIndex && (() => {
        pageCursor += 1;
        const menItems = garments.filter((g) => g.gender === 'Men');
        const womenItems = garments.filter((g) => g.gender === 'Women');
        const pageOffset = productPageOffset;

        return (
          <section className={sheetBaseClass}>
            {config.showCropMarks && <CropAndSpineMarks isLandscape={isLandscape} />}

            <div className={`grid flex-1 ${isLandscape ? 'grid-cols-2' : 'grid-cols-1 gap-6'}`}>
              {/* Left Verso: Chapters + Men's */}
              <div className={versoSafeCls}>
                {config.showSafeZones && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-2 right-6 border border-dashed border-[var(--metallic-soft)]/70"
                  />
                )}
                <div>
                  <div className="mb-3">
                    <RunningHeader
                      sectionId="introduction"
                      categoryLabel="TABLE OF CONTENTS"
                      pageLabel={`P.${String(pageCursor).padStart(2, '0')}A`}
                      rightContext={`MEN'S LINE · ${menItems.length}`}
                    />
                  </div>

                  <div className="mb-3 flex flex-wrap gap-x-3 gap-y-1 text-[9.5px] text-[#525252]">
                    {CATEGORIES.map((c) => (
                      <span key={c.name}>
                        {c.numeral}. {c.name} ({c.count})
                      </span>
                    ))}
                  </div>

                  <div className="divide-y divide-[#EFEFEF] border-t border-b border-[#E5E5E5]">
                    {menItems.map((item) => {
                      const itemPage = pageOffset + garments.findIndex((g) => g.id === item.id) + 1;
                      return (
                        <div
                          key={item.id}
                          className="grid grid-cols-[18px_minmax(0,1fr)_auto_34px] items-baseline gap-2 py-1 text-[9.5px]"
                        >
                          <span className="font-mono text-[8.5px] text-[#9A968E] tabular-nums">
                            {String(item.index).padStart(2, '0')}
                          </span>
                          <span className="truncate font-medium text-[#171715]">
                            {config.showBlankGuides ? item.title : displayBuyerProductTitle(item.title)}
                          </span>
                          <span className="shrink-0 font-mono text-[8px] font-normal text-[#9A968E] tabular-nums">
                            {item.sku}
                          </span>
                          <span className="text-right font-mono text-[9px] text-[#0A0A0A] tabular-nums">
                            p.{String(itemPage).padStart(2, '0')}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[#E5E5E5] pt-2.5 font-mono text-[10px] text-[#737373]">
                  <span>{String(pageCursor).padStart(2, '0')}A</span>
                  <span>DREAM TOMORROW B2B INDEX</span>
                </div>
              </div>

              {/* Right Recto: Women's */}
              <div className={rectoSafeCls}>
                {config.showSafeZones && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-6 right-2 border border-dashed border-[var(--metallic-soft)]/70"
                  />
                )}
                <div>
                  <div className="mb-3">
                    <RunningHeader
                      sectionId="introduction"
                      categoryLabel="WOMEN'S DIRECTORY"
                      pageLabel={`P.${String(pageCursor).padStart(2, '0')}B`}
                      rightContext={`NỮ · ${womenItems.length}`}
                    />
                  </div>

                  <div className="divide-y divide-[#EFEFEF] border-t border-b border-[#E5E5E5]">
                    {womenItems.map((item) => {
                      const itemPage = pageOffset + garments.findIndex((g) => g.id === item.id) + 1;
                      return (
                        <div
                          key={item.id}
                          className="grid grid-cols-[18px_minmax(0,1fr)_auto_34px] items-baseline gap-2 py-1 text-[9.5px]"
                        >
                          <span className="font-mono text-[8.5px] text-[#9A968E] tabular-nums">
                            {String(item.index).padStart(2, '0')}
                          </span>
                          <span className="truncate font-medium text-[#171715]">
                            {config.showBlankGuides ? item.title : displayBuyerProductTitle(item.title)}
                          </span>
                          <span className="shrink-0 font-mono text-[8px] font-normal text-[#9A968E] tabular-nums">
                            {item.sku}
                          </span>
                          <span className="text-right font-mono text-[9px] text-[#0A0A0A] tabular-nums">
                            p.{String(itemPage).padStart(2, '0')}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {fabricPrograms.length > 0 && (
                    <div className="mt-3 border-t border-[#E5E5E5] pt-2.5">
                      <p className="mb-1.5 font-mono text-[8px] font-semibold uppercase tracking-wider text-[#55534E]">
                        Fabric Programs ({fabricPrograms.length})
                      </p>
                      <div className="grid grid-cols-3 gap-x-3 gap-y-1 text-[8px]">
                        {fabricPrograms.map((prog) => {
                          const pNum = fabricPrintPageByCode.get(prog.fabricCode);
                          return (
                            <div
                              key={prog.fabricCode}
                              className="flex min-w-0 items-baseline justify-between gap-1.5 border-b border-[#F2F0EB] py-0.5"
                            >
                              <span className="min-w-0 truncate whitespace-nowrap font-mono font-medium text-[#171715]">
                                {prog.fabricCode}
                              </span>
                              {pNum !== undefined && (
                                <span className="shrink-0 whitespace-nowrap font-mono text-[#737373] tabular-nums">
                                  p.{String(pNum).padStart(2, '0')}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[#E5E5E5] pt-2.5 font-mono text-[10px] text-[#737373] tabular-nums">
                  <span>{fabricPrograms.length || 15} FABRIC PROGRAMS</span>
                  <span>
                    {String(pageCursor).padStart(2, '0')} / {String(totalPages).padStart(2, '0')}
                  </span>
                </div>
              </div>
            </div>
          </section>
        );
      })()}

      {/* ====================================================================
          PRODUCT SPREADS (SYMMETRIC VERSO | RECTO WITH INNER SPINE GUTTER)
          ==================================================================== */}
      {garments.map((item) => {
        pageCursor += 1;
        const pagePadded = String(pageCursor).padStart(2, '0');
        const sectionId = item.gender === 'Women' ? 'women' : 'men';
        const fabricSheetNum = fabricPrintPageByCode.get(item.specs.fabricRollRef);
        const fabricPageLabel =
          fabricSheetNum !== undefined
            ? `P.${String(fabricSheetNum).padStart(2, '0')}`
            : undefined;
        const fabricFamilyName = getFabricFamilyName(item.specs.fabricRollRef);
        const colorRefMap = new Map<string, string>();
        getFactoryFabricColors(item.specs.fabricRollRef).forEach((entry) => {
          const refText = entry.reference.trim() || entry.shadeCode.trim();
          if (refText) {
            colorRefMap.set(entry.colorName.trim().toLowerCase(), refText);
            if (entry.factoryColorName.trim()) {
              colorRefMap.set(entry.factoryColorName.trim().toLowerCase(), refText);
            }
          }
        });
        const sourceNote = conciseSourceNote(item.dataFlags);
        const hasHero = Boolean(item.media.hero.url || item.media.hero.fallbackUrl);
        const hasSwatchAsset =
          config.showBlankGuides ||
          Boolean(item.media.swatch.url || item.media.swatch.fallbackUrl);
        const studioDetailSlots = [
          {
            key: 'pocket' as const,
            label: 'Detail 01',
            hint: item.detailHints?.pocket ?? 'Pocket & trim closeup',
          },
          {
            key: 'seam' as const,
            label: 'Detail 02',
            hint: item.detailHints?.seam ?? 'Collar & seam closeup',
          },
          {
            key: 'custom' as const,
            label: 'Detail 03',
            hint: item.detailHints?.custom ?? 'Fit & construction detail',
          },
        ];
        const heroTopLockup = (
          <div className="space-y-2">
            <RunningHeader
              sectionId={sectionId}
              categoryLabel={item.category}
              pageLabel={`P.${pagePadded}A`}
              rightContext={item.sku}
              overImage={hasHero}
            />
            <div className="flex items-start justify-between gap-3 [text-shadow:0_1px_8px_rgba(247,246,242,0.9)]">
              <div className="inline-block">
                <span className="block font-serif text-3xl font-light leading-[0.88] tracking-tight text-[#111111] tabular-nums">
                  {String(item.index).padStart(2, '0')}
                </span>
                <span className="mt-1 inline-block border-t border-[#111111]/25 pt-1 font-mono text-[8px] font-semibold uppercase tracking-[0.16em] text-[#3E3C37]">
                  {item.gender} · {item.category}
                </span>
              </div>
              <span className="pt-0.5 font-mono text-[8px] font-semibold uppercase tracking-[0.18em] text-[#33322F]">
                {item.specs.fabricRollRef}
              </span>
            </div>
          </div>
        );
        const heroBottomCard = (
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-serif text-[21px] font-normal leading-[1.03] tracking-tight text-[#0A0A0A]">
                {config.showBlankGuides ? item.title : displayBuyerProductTitle(item.title)}
              </h2>
              <span className="shrink-0 font-mono text-[9.5px] font-semibold tracking-[0.14em] text-[#2B2926] tabular-nums">
                {item.sku}
              </span>
            </div>
            <div className="mt-1">
              <ProductSpecStrip
                item={item}
                overlay
                showWorkbenchNotes={config.showBlankGuides}
                showFabricCrossReference={false}
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between border-t border-[#111111]/15 pt-1 font-mono text-[8.5px] font-semibold text-[#3E3C37] tabular-nums">
              <span>P.{pagePadded}A</span>
              <span>{fabricFamilyName.toUpperCase()}</span>
            </div>
          </div>
        );
        return (
          <section key={item.id} className={sheetBaseClass}>
            {config.showCropMarks && <CropAndSpineMarks isLandscape={isLandscape} />}

            <div className={`grid flex-1 ${isLandscape ? 'grid-cols-2' : 'grid-cols-1 gap-6'}`}>
              <div
                className={
                  !config.showBlankGuides && isLandscape
                    ? 'relative flex h-full flex-col overflow-hidden border-r border-dashed border-[#E5E5E5] bg-[#FAF9F5]'
                    : versoSafeCls
                }
              >
                {config.showSafeZones && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-2 right-6 z-30 border border-dashed border-[var(--metallic-soft)]/70"
                  />
                )}

                {hasHero || config.showBlankGuides ? (
                  <div className="flex h-full flex-1 flex-col">
                    <PrintPlateBox
                      slot={item.media.hero}
                      label="Primary image"
                      aspectClass="h-full w-full flex-1"
                      fullHeight
                      showBlankGuides={config.showBlankGuides}
                      topOverlay={heroTopLockup}
                      imageOverlay={heroBottomCard}
                      overlayMode="card"
                      lazyLoad={!isPrintOnlyPortal && !captureOnly}
                    />
                    {!hasHero && (
                      <div className="mt-2 border-t border-[#E8E6E0] pt-2">
                        {heroBottomCard}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex h-full w-full flex-1 flex-col justify-between bg-[#FAF9F5] p-5">
                    {heroTopLockup}
                    <div className="my-auto py-6 text-center">
                      <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-[#77756F]">
                        Studio Hero Photography Pending
                      </p>
                      <p className="mt-1 font-serif text-base italic text-[#55534E]">
                        {item.sku} · {item.specs.fabricRollRef}
                      </p>
                    </div>
                    <div className="pt-2">
                      {heroBottomCard}
                    </div>
                  </div>
                )}
              </div>

              <div
                className={
                  !config.showBlankGuides
                    ? `relative flex flex-col justify-between overflow-hidden bg-white ${
                        isLandscape ? 'h-full pl-7 pr-2 pt-1 pb-1' : 'pt-2'
                      }`
                    : rectoSafeCls
                }
              >
                {config.showSafeZones && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-6 right-2 z-30 border border-dashed border-[var(--metallic-soft)]/70"
                  />
                )}

                {(() => {
                  const visibleStudioDetails = config.showBlankGuides
                    ? studioDetailSlots
                    : studioDetailSlots.filter(({ key }) =>
                        Boolean(item.media[key].url || item.media[key].fallbackUrl)
                      );
                  const printHighlightBullets = filterDesignHighlightBullets(item.keyFeatures);
                  const visibleColorways = config.showBlankGuides
                    ? item.colorways
                    : item.colorways.filter(
                        (color) =>
                          getBuyerVisibleValue(color) &&
                          !color.toLowerCase().includes('pending')
                      );
                  const fullWidthPalette = shouldUseFullWidthColorways(visibleColorways.length);
                  const denseCols = getDenseColorwayColumns(visibleColorways.length);
                  const denseGridCls =
                    denseCols === 2
                      ? 'grid-cols-2'
                      : denseCols === 3
                        ? 'grid-cols-3'
                        : 'grid-cols-4';

                  const renderPrintTile = (
                    key: 'pocket' | 'seam' | 'custom' | 'swatch',
                    label: string,
                    hint: string
                  ) => (
                    <div
                      key={key}
                      className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden border border-[#E5E3DC] bg-[#FAF9F5]"
                    >
                      <PrintPlateBox
                        slot={item.media[key]}
                        label={label}
                        hint={hint}
                        aspectClass="h-full w-full"
                        fullHeight
                        displayScale={
                          key === 'swatch'
                            ? getSwatchDisplayScale(
                                item.specs.fabricRollRef,
                                item.media[key].url || item.media[key].fallbackUrl
                              )
                            : 1
                        }
                        showBlankGuides={config.showBlankGuides}
                        overlayMode="tag"
                        lazyLoad={!isPrintOnlyPortal && !captureOnly}
                      />
                    </div>
                  );

                  const printMillSpecCard = (compactCard = false) => (
                    <div
                      className={`flex h-full min-h-0 flex-col justify-between border border-[#E5E3DC] bg-[#FAF9F5] ${
                        compactCard ? 'px-2.5 py-2' : 'p-3.5'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-baseline justify-between gap-2 border-b border-[#E5E3DC] pb-1">
                          <span className="truncate font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-[#24231F]">
                            Textile · {item.specs.fabricRollRef}
                            {fabricPageLabel ? ` (${fabricPageLabel})` : ''}
                          </span>
                          <span className="shrink-0 font-mono text-[8.5px] text-[#55534E] tabular-nums">
                            {item.specs.weightGsm}
                          </span>
                        </div>
                        <p className="mt-1 truncate font-mono text-[8.5px] font-medium uppercase tracking-[0.06em] text-[#55534E]">
                          {fabricFamilyName}
                        </p>
                        <p
                          className={`mt-1 font-serif text-[#1F1E1B] ${
                            compactCard
                              ? 'line-clamp-2 text-[11.5px] leading-[1.3]'
                              : 'text-[13px] leading-[1.4]'
                          }`}
                        >
                          {item.specs.stretchFeelNote}
                        </p>
                      </div>
                      <div className="mt-1 truncate border-t border-[#E5E3DC] pt-1 font-mono text-[8px] text-[#66645F]">
                        {item.specs.fabricWidth ? `Width ${item.specs.fabricWidth}` : item.specs.composition}
                      </div>
                    </div>
                  );

                  const renderPrintSecondaryBar = () => (
                    <div className="grid h-[100px] shrink-0 grid-cols-[124px_minmax(0,1fr)] gap-2.5">
                      {hasSwatchAsset ? (
                        <div className="h-full min-h-0 w-full overflow-hidden">
                          {renderPrintTile(
                            'swatch',
                            'Fabric Drape',
                            `Swatch ${item.specs.fabricRollRef}`
                          )}
                        </div>
                      ) : (
                        <div className="flex h-full w-full items-center justify-center border border-[#E5E3DC] bg-[#FAF9F5] p-1 text-center font-mono text-[8px] text-[#66645F]">
                          {item.specs.fabricRollRef}
                        </div>
                      )}
                      <div className="min-h-0 min-w-0">
                        {printMillSpecCard(true)}
                      </div>
                    </div>
                  );

                  const renderPrintStudioGrid = (count: number) => {
                    const variant = resolveDetailGalleryVariant(item.category, count);

                    if (count === 2) {
                      const [first, second] = visibleStudioDetails;
                      const duoCols =
                        variant === 'duo-tall-pillars'
                          ? 'grid-cols-[1.14fr_0.86fr] gap-2'
                          : variant === 'duo-wide-accent'
                            ? 'grid-cols-[1.28fr_1fr] gap-2'
                            : 'grid-cols-[1.06fr_1.2fr] gap-2';

                      return (
                        <div
                          className={`grid w-full flex-1 ${duoCols} ${
                            isLandscape ? 'min-h-0' : 'min-h-[260px]'
                          }`}
                        >
                          {renderPrintTile(first.key, first.label, first.hint)}
                          {renderPrintTile(second.key, second.label, second.hint)}
                        </div>
                      );
                    }

                    const [primary, second, third] = visibleStudioDetails;

                    if (variant === 'trio-standing-left') {
                      return (
                        <div
                          className={`grid w-full flex-1 grid-cols-12 grid-rows-[1.12fr_1fr] gap-2 ${
                            isLandscape ? 'min-h-0' : 'min-h-[280px]'
                          }`}
                        >
                          <div className="col-span-6 row-span-2 min-h-0 min-w-0">
                            {renderPrintTile(primary.key, primary.label, primary.hint)}
                          </div>
                          <div className="col-span-6 min-h-0 min-w-0">
                            {renderPrintTile(second.key, second.label, second.hint)}
                          </div>
                          <div className="col-span-6 min-h-0 min-w-0">
                            {renderPrintTile(third.key, third.label, third.hint)}
                          </div>
                        </div>
                      );
                    }

                    if (variant === 'trio-top-banner') {
                      return (
                        <div
                          className={`grid w-full flex-1 grid-cols-2 grid-rows-[1.15fr_1fr] gap-2 ${
                            isLandscape ? 'min-h-0' : 'min-h-[280px]'
                          }`}
                        >
                          <div className="col-span-2 min-h-0 min-w-0">
                            {renderPrintTile(primary.key, primary.label, primary.hint)}
                          </div>
                          <div className="min-h-0 min-w-0">
                            {renderPrintTile(second.key, second.label, second.hint)}
                          </div>
                          <div className="min-h-0 min-w-0">
                            {renderPrintTile(third.key, third.label, third.hint)}
                          </div>
                        </div>
                      );
                    }

                    if (variant === 'trio-squares-left-big-right') {
                      return (
                        <div
                          className={`grid w-full flex-1 grid-cols-12 grid-rows-2 gap-2 ${
                            isLandscape ? 'min-h-0' : 'min-h-[280px]'
                          }`}
                        >
                          <div className="col-span-5 min-h-0 min-w-0">
                            {renderPrintTile(second.key, second.label, second.hint)}
                          </div>
                          <div className="col-span-7 row-span-2 min-h-0 min-w-0">
                            {renderPrintTile(primary.key, primary.label, primary.hint)}
                          </div>
                          <div className="col-span-5 min-h-0 min-w-0">
                            {renderPrintTile(third.key, third.label, third.hint)}
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        className={`grid w-full flex-1 grid-cols-12 grid-rows-2 gap-2 ${
                          isLandscape ? 'min-h-0' : 'min-h-[280px]'
                        }`}
                      >
                        <div className="col-span-7 row-span-2 min-h-0 min-w-0">
                          {renderPrintTile(primary.key, primary.label, primary.hint)}
                        </div>
                        <div className="col-span-5 min-h-0 min-w-0">
                          {renderPrintTile(second.key, second.label, second.hint)}
                        </div>
                        <div className="col-span-5 min-h-0 min-w-0">
                          {renderPrintTile(third.key, third.label, third.hint)}
                        </div>
                      </div>
                    );
                  };

                  const renderPrintGallery = () => {
                    const studioCount = visibleStudioDetails.length;
                    if (studioCount === 0 && !hasSwatchAsset) return null;

                    if (studioCount === 0 && hasSwatchAsset) {
                      return (
                        <div
                          className={`grid h-full w-full flex-1 grid-cols-[0.78fr_1.22fr] gap-2.5 ${
                            isLandscape ? 'min-h-0' : 'min-h-[260px]'
                          }`}
                        >
                          <div className="flex min-h-0 flex-col justify-center">
                            <div className="aspect-square max-h-[240px] w-full overflow-hidden">
                              {renderPrintTile(
                                'swatch',
                                'Fabric Drape',
                                `Swatch ${item.specs.fabricRollRef}`
                              )}
                            </div>
                          </div>
                          <div className="flex min-h-0 flex-col gap-2">
                            <div className="min-h-0 flex-1">{printMillSpecCard(false)}</div>
                            <div className="grid shrink-0 grid-cols-2 gap-2 border border-[#E5E3DC] bg-white p-3">
                              <div>
                                <p className="font-mono text-[8px] font-semibold uppercase tracking-[0.12em] text-[#55534E]">
                                  Seam &amp; Silhouette
                                </p>
                                <p className="mt-1 text-[10.5px] leading-[1.35] text-[#1A1917]">
                                  {item.specs.seamFinish}
                                </p>
                              </div>
                              <div className="border-l border-[#EAE8E2] pl-2.5">
                                <p className="font-mono text-[8px] font-semibold uppercase tracking-[0.12em] text-[#55534E]">
                                  Pocket &amp; Trim Finish
                                </p>
                                <p className="mt-1 text-[10.5px] leading-[1.35] text-[#1A1917]">
                                  {item.specs.pocketConstruction}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    }

                    if (studioCount === 1) {
                      const only = visibleStudioDetails[0];
                      return (
                        <div
                          className={`grid h-full w-full flex-1 grid-cols-[1.52fr_1fr] gap-2.5 ${
                            isLandscape ? 'min-h-0' : 'min-h-[320px]'
                          }`}
                        >
                          <div className="min-h-0 min-w-0">
                            {renderPrintTile(only.key, only.label, only.hint)}
                          </div>
                          <div className="flex min-h-0 flex-col gap-2">
                            {hasSwatchAsset && (
                              <div className="h-[148px] shrink-0 overflow-hidden">
                                {renderPrintTile(
                                  'swatch',
                                  'Fabric Drape',
                                  `Swatch ${item.specs.fabricRollRef}`
                                )}
                              </div>
                            )}
                            <div className="min-h-0 flex-1">{printMillSpecCard(true)}</div>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        className={`flex h-full w-full flex-1 flex-col gap-2 ${
                          isLandscape ? 'min-h-0' : 'min-h-[340px]'
                        }`}
                      >
                        {renderPrintStudioGrid(studioCount)}
                        {renderPrintSecondaryBar()}
                      </div>
                    );
                  };

                  const renderPrintColorGrid = () => {
                    if (visibleColorways.length === 0) {
                      return (
                        <p className="font-mono text-[9px] text-[#55534E]">
                          Colorways pending sample sign-off
                        </p>
                      );
                    }
                    return (
                      <div className={`grid gap-x-2.5 gap-y-1 ${denseGridCls}`}>
                        {visibleColorways.map((color, index) => {
                          const hex = getColorSwatchHex(color);
                          const refCode = colorRefMap.get(color.trim().toLowerCase());
                          return (
                            <div
                              key={`${color}-${index}`}
                              className="flex min-w-0 items-center gap-1.5 text-[9.5px] leading-none text-[#111111]"
                            >
                              <span
                                aria-hidden="true"
                                className="h-2.5 w-3.5 shrink-0 border border-black/15"
                                style={
                                  hex
                                    ? { backgroundColor: hex }
                                    : {
                                        backgroundImage:
                                          'repeating-linear-gradient(45deg, #F0F0F0, #F0F0F0 3px, #FFFFFF 3px, #FFFFFF 6px)',
                                      }
                                }
                              />
                              <span className="min-w-0 truncate font-medium">{color}</span>
                              {refCode && !color.toLowerCase().includes(refCode.toLowerCase()) && (
                                <span className="shrink-0 font-mono text-[7.5px] font-normal text-[#55534E]">
                                  {refCode}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  };

                  return (
                    <>
                      <div className="mb-2 shrink-0">
                        <RunningHeader
                          sectionId={sectionId}
                          categoryLabel={`${item.category} · DETAILS`}
                          pageLabel={`P.${pagePadded}B`}
                          rightContext={`${item.sku} · FABRIC ${item.specs.fabricRollRef}`}
                        />
                      </div>

                      <div className="flex min-h-0 flex-1 flex-col">
                        {visibleStudioDetails.length > 0 || hasSwatchAsset ? (
                          renderPrintGallery()
                        ) : (
                          <div className="grid h-full min-h-[260px] flex-1 grid-rows-[1fr_auto] gap-2">
                            {printMillSpecCard(false)}
                            <div className="grid grid-cols-2 gap-2 border border-[#E5E3DC] bg-white p-3">
                              <div>
                                <p className="font-mono text-[8px] font-semibold uppercase tracking-[0.12em] text-[#55534E]">
                                  Seam &amp; Silhouette
                                </p>
                                <p className="mt-1 text-[10.5px] leading-[1.35] text-[#1A1917]">
                                  {item.specs.seamFinish}
                                </p>
                              </div>
                              <div className="border-l border-[#EAE8E2] pl-2.5">
                                <p className="font-mono text-[8px] font-semibold uppercase tracking-[0.12em] text-[#55534E]">
                                  Pocket &amp; Trim Finish
                                </p>
                                <p className="mt-1 text-[10.5px] leading-[1.35] text-[#1A1917]">
                                  {item.specs.pocketConstruction}
                                </p>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex shrink-0 flex-col bg-white pt-2.5">
                        <div className="shrink-0">
                          <p className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#4E4C47]">
                            Material &amp; Design Highlights
                          </p>
                          <p className="mt-1 font-serif text-[14.5px] italic leading-[1.34] text-[#0A0A0A]">
                            {item.summary}
                          </p>
                          {printHighlightBullets.length > 0 && (
                            <ul className="mt-1.5 grid grid-cols-2 gap-x-4 gap-y-1 border-t border-[#EFECE6] pt-1.5 text-[10.5px] leading-[1.34] text-[#1A1917]">
                              {printHighlightBullets.map((feat, idx) => (
                                <li
                                  key={idx}
                                  className={`flex min-w-0 items-baseline gap-1.5 ${
                                    printHighlightBullets.length === 3 && idx === 2 ? 'col-span-2' : ''
                                  }`}
                                >
                                  <span className="shrink-0 font-mono text-[9px] font-semibold text-[#66645F] tabular-nums">
                                    {String(idx + 1).padStart(2, '0')}
                                  </span>
                                  <span className="min-w-0">{feat}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                          {config.showBlankGuides && sourceNote && (
                            <p className="mt-1.5 border-t border-[#E8E6E0] pt-1 text-[8.5px] leading-relaxed text-[#77756F]">
                              {sourceNote}
                            </p>
                          )}
                        </div>

                        <div className="mt-2 shrink-0 border-t border-[#E8E6E0] pt-2">
                          {fullWidthPalette ? (
                            <>
                              <div className="mb-1.5 flex items-center justify-between gap-2">
                                <div className="flex items-baseline gap-2">
                                  <p className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.13em] text-[#4E4C47]">
                                    Colorways
                                  </p>
                                  <span className="font-mono text-[8.5px] text-[#55534E] tabular-nums">
                                    {visibleColorways.length}{' '}
                                    {visibleColorways.length === 1 ? 'shade' : 'shades'}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-[8.5px] font-semibold uppercase tracking-[0.11em] text-[#4E4C47]">
                                    Sizes · {item.gender}
                                  </span>
                                  <SizeRunChips sizeRun={item.specs.sizeRun} size="xs" nowrap />
                                </div>
                              </div>
                              {renderPrintColorGrid()}
                            </>
                          ) : (
                            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3.5">
                              <div className="min-w-0">
                                <div className="mb-1 flex items-baseline justify-between gap-2">
                                  <p className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.13em] text-[#4E4C47]">
                                    Colorways
                                  </p>
                                  <span className="font-mono text-[8.5px] text-[#55534E] tabular-nums">
                                    {visibleColorways.length}{' '}
                                    {visibleColorways.length === 1 ? 'shade' : 'shades'}
                                  </span>
                                </div>
                                {renderPrintColorGrid()}
                              </div>

                              <div className="shrink-0 border-l border-[#E8E6E0] pl-3.5">
                                <div className="mb-1 flex items-baseline justify-between gap-2">
                                  <p className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.13em] text-[#4E4C47]">
                                    Size Run
                                  </p>
                                  <span className="font-mono text-[8px] text-[#55534E]">
                                    {item.gender}
                                  </span>
                                </div>
                                <SizeRunChips sizeRun={item.specs.sizeRun} size="xs" nowrap />
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-3 border-t border-[#E8E6E0] pt-1.5 font-mono text-[9px] text-[#55534E] tabular-nums">
                          <span className="truncate font-semibold uppercase tracking-[0.06em] text-[#24231F]">
                            FABRIC {item.specs.fabricRollRef}
                            {fabricPageLabel
                              ? ` — See Fabric Library ${fabricPageLabel} →`
                              : ` · ${fabricFamilyName}`}
                          </span>
                          <span className="shrink-0 font-semibold text-[#111111]">
                            {String(pageCursor).padStart(2, '0')} / {String(totalPages).padStart(2, '0')}
                          </span>
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          </section>
        );
      })}

      {/* ====================================================================
          FABRIC & COLOR SWATCH SPREADS (AFTER PRODUCTS, BEFORE TECH INFO)
          ==================================================================== */}
      {fabricChunks.map((chunk, chunkIdx) => {
        pageCursor += 1;
        const leftProgs = chunk.slice(0, 2);
        const rightProgs = chunk.slice(2, 4);

        const renderRollRow = (prog: (typeof chunk)[number]) => {
          const stretchProfile = deriveStretchProfile(
            prog.fabricCode,
            prog.composition,
            prog.stretchFeelNote
          );
          const isLegacyFloating = isLegacyFloatingSwatchProgram(prog.fabricCode);
          const chipGridCols = 'grid-cols-2';

          return (
            <div key={prog.fabricCode} className="space-y-2 py-2.5">
              <div className="grid grid-cols-12 items-start gap-3">
                <div className="col-span-3">
                  <div className="aspect-square w-full overflow-hidden border border-[#DCDAD2] bg-[#F7F6F2]">
                    {prog.swatchImageUrl ? (
                      <img
                        src={prog.swatchImageUrl}
                        alt={`${prog.fabricCode} unretouched swatch`}
                        loading={!isPrintOnlyPortal && !captureOnly ? 'lazy' : 'eager'}
                        decoding="async"
                        className="h-full w-full object-cover"
                        style={
                          getSwatchDisplayScale(prog.fabricCode, prog.swatchImageUrl) > 1
                            ? {
                                transform: `scale(${getSwatchDisplayScale(
                                  prog.fabricCode,
                                  prog.swatchImageUrl
                                )})`,
                                transformOrigin: 'center center',
                              }
                            : undefined
                        }
                      />
                    ) : (
                      <div
                        aria-label={`${prog.fabricCode} weave placeholder`}
                        className="fabric-weave-fallback h-full w-full"
                      />
                    )}
                  </div>
                </div>
                <div className="col-span-9 space-y-1 font-mono text-[8.5px]">
                  <div className="flex min-w-0 items-baseline justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate whitespace-nowrap text-[7.5px] uppercase tracking-wider text-[#66635C]">
                        {getFabricFamilyName(prog.fabricCode)}
                      </p>
                      <p className="truncate whitespace-nowrap font-serif text-[16px] font-normal leading-tight text-[#0A0A0A]">
                        {prog.fabricCode}
                      </p>
                    </div>
                    <span className="shrink-0 whitespace-nowrap text-[7.5px] uppercase tracking-[0.08em] text-[#55534E]">
                      {stretchProfile.label}
                    </span>
                  </div>
                  <p className="text-[8.5px] text-[#262626]">{prog.composition}</p>
                  <p className="text-[#525252] tabular-nums">
                    GSM: {prog.weightGsm} · Width: {prog.fabricWidth}
                    {prog.genders.length > 0 ? ` · ${prog.genders.join(' / ')}` : ''}
                  </p>
                  <p className="text-[8px] text-[#55534E]">
                    Used By:{' '}
                    {prog.linkedSkus
                      .map((sku, idx) => {
                        const styleIdx = prog.linkedIndices[idx];
                        const gPos = garments.findIndex((item) => item.index === styleIdx);
                        const pTag =
                          gPos >= 0
                            ? ` P.${String(productPageOffset + gPos + 1).padStart(2, '0')}`
                            : '';
                        return `${sku}${pTag}`;
                      })
                      .join(' · ')}
                  </p>
                </div>
              </div>

              <div className={`grid gap-1 ${chipGridCols}`}>
                {prog.factoryColors.map((fc, idx) => {
                  const measured = getMeasuredSwatchColor(prog.fabricCode, fc.colorName);
                  const avgHex =
                    measured?.avgHex ?? getColorSwatchHex(fc.colorName) ?? '#D6D4CC';
                  const yarnDark = measured?.yarnDarkHex ?? avgHex;
                  const yarnLight = measured?.yarnLightHex ?? avgHex;
                  const tcx = formatPantoneOrPending(fc);
                  return (
                    <div
                      key={`${fc.colorName}-${idx}`}
                      className="flex min-w-0 items-center justify-between gap-1.5 border border-[#E5E3DC] bg-[#FAFAF7] px-1.5 py-0.5"
                    >
                      <div className="flex min-w-0 items-center gap-1">
                        <span
                          aria-hidden="true"
                          className="h-2.5 w-2.5 shrink-0 border border-black/15"
                          style={{ backgroundColor: avgHex }}
                        />
                        <span
                          aria-hidden="true"
                          className="h-2 w-1.5 shrink-0 border border-black/10"
                          style={{ backgroundColor: yarnDark }}
                        />
                        <span
                          aria-hidden="true"
                          className="h-2 w-1.5 shrink-0 border border-black/10"
                          style={{ backgroundColor: yarnLight }}
                        />
                        <span className="min-w-0 truncate whitespace-nowrap font-serif text-[10.5px] leading-tight text-[#171614]">
                          {fc.colorName}
                        </span>
                      </div>
                      <span className="shrink-0 font-mono text-[7px] text-[#45423C] tabular-nums">
                        {avgHex} · {tcx}
                      </span>
                    </div>
                  );
                })}
              </div>
              {isLegacyFloating && (
                <p className="font-mono text-[7px] text-[#6B6861]">
                  *Legacy studio cloth render (flat scan pending); hex sampled from center fold crop.
                </p>
              )}
            </div>
          );
        };

        return (
          <section
            key={`fabric-chunk-${chunkIdx}`}
            className={sheetBaseClass.replace('bg-white', 'bg-[#F7F6F2]')}
          >
            {config.showCropMarks && <CropAndSpineMarks isLandscape={isLandscape} />}

            <div className={`grid flex-1 ${isLandscape ? 'grid-cols-2' : 'grid-cols-1 gap-6'}`}>
              <div className={versoSafeCls}>
                {config.showSafeZones && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-2 right-6 border border-dashed border-[var(--metallic-soft)]/70"
                  />
                )}
                <div>
                  <div className="mb-2">
                    <RunningHeader
                      sectionId="fabrics"
                      categoryLabel={`FABRIC LIBRARY ${chunkIdx + 1}/${fabricChunks.length}`}
                      pageLabel={`P.${String(pageCursor).padStart(2, '0')}A`}
                      rightContext="UNRETOUCHED SCANS"
                    />
                  </div>
                  <div className="divide-y divide-[#E2DFD7]">{leftProgs.map(renderRollRow)}</div>
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-[#DCDAD2] pt-2 font-mono text-[8.5px] text-[#6B6861]">
                  <span>{String(pageCursor).padStart(2, '0')}A</span>
                  <span>MEASURED HEX &amp; YARN TONES · 1:1*</span>
                </div>
              </div>

              <div className={rectoSafeCls}>
                {config.showSafeZones && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-6 right-2 border border-dashed border-[var(--metallic-soft)]/70"
                  />
                )}
                <div>
                  <div className="mb-2">
                    <RunningHeader
                      sectionId="fabrics"
                      categoryLabel="TCX & MILL WIDTHS"
                      pageLabel={`P.${String(pageCursor).padStart(2, '0')}B`}
                      rightContext="RECTO"
                    />
                  </div>
                  <div className="divide-y divide-[#E2DFD7]">{rightProgs.map(renderRollRow)}</div>
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-[#DCDAD2] pt-2 font-mono text-[8.5px] text-[#6B6861] tabular-nums">
                  <span>*UNRETOUCHED MILL SCANS</span>
                  <span>
                    {String(pageCursor).padStart(2, '0')} / {String(totalPages).padStart(2, '0')}
                  </span>
                </div>
              </div>
            </div>
          </section>
        );
      })}

      {showClosingPages && (() => {
        pageCursor += 1;
        const sizeChartPagePadded = String(pageCursor).padStart(2, '0');
        return (
          <section key="print-size-charts" className={sheetBaseClass}>
            {config.showCropMarks && <CropAndSpineMarks isLandscape={isLandscape} />}

            <div className={`grid flex-1 ${isLandscape ? 'grid-cols-2' : 'grid-cols-1 gap-6'}`}>
              <div className={versoSafeCls}>
                <RunningHeader
                  sectionId="technical"
                  categoryLabel="WOMEN'S SIZE CHART"
                  pageLabel={`P.${sizeChartPagePadded}A`}
                  rightContext="TOPS & BOTTOMS FIT"
                />
                <div className="my-3 flex flex-1 flex-col">
                  <SizeChartLeafBody gender="Women" />
                </div>
                <div className="flex items-center justify-between border-t border-[#E8E6E0] pt-2 font-mono text-[8.5px] text-[#77756F] tabular-nums">
                  <span>CASUALWEAR FIT GUIDE</span>
                  <span>P.{sizeChartPagePadded}A</span>
                </div>
              </div>

              <div className={rectoSafeCls}>
                <RunningHeader
                  sectionId="technical"
                  categoryLabel="MEN'S SIZE CHART"
                  pageLabel={`P.${sizeChartPagePadded}B`}
                  rightContext="TOPS & BOTTOMS FIT"
                />
                <div className="my-3 flex flex-1 flex-col">
                  <SizeChartLeafBody gender="Men" />
                </div>
                <div className="flex items-center justify-between border-t border-[#E8E6E0] pt-2 font-mono text-[8.5px] text-[#77756F] tabular-nums">
                  <span>{meta.season}</span>
                  <span className="text-[#24231F]">
                    {sizeChartPagePadded} / {String(totalPages).padStart(2, '0')}
                  </span>
                </div>
              </div>
            </div>
          </section>
        );
      })()}

      {showClosingPages && (() => {
        pageCursor += 1;
        const closingPagePadded = String(pageCursor).padStart(2, '0');
        return (
          <section key="print-thank-you" className={sheetBaseClass}>
            {config.showCropMarks && <CropAndSpineMarks isLandscape={isLandscape} />}

            <div className={`grid flex-1 ${isLandscape ? 'grid-cols-2' : 'grid-cols-1 gap-6'}`}>
              <div className={versoSafeCls}>
                <RunningHeader
                  sectionId="technical"
                  categoryLabel="CAPABILITY & COLOPHON"
                  pageLabel={`P.${closingPagePadded}A`}
                  rightContext={meta.edition}
                />
                <div className="my-4 flex flex-1 flex-col items-center justify-center text-center">
                  <img src={BRAND_LOGO_PATH} alt="DT" className="h-14 w-auto object-contain" />
                  <p className="mt-5 font-serif text-3xl tracking-tight text-[#24231F]">
                    Dream Tomorrow
                  </p>
                  <p className="mt-2 font-mono text-[10px] tracking-wide text-[#77756F]">
                    CM · OEM · ODM
                  </p>
                  <p className="mt-4 max-w-[38ch] text-xs leading-relaxed text-[#55534E]">
                    Full-package apparel manufacturing across 15 verified knit &amp; suiting fabric families, tailored for casualwear essentials, retail capsules, and corporate programs.
                  </p>
                </div>
                <div className="flex items-center justify-between border-t border-[#E8E6E0] pt-2 font-mono text-[8.5px] text-[#77756F] tabular-nums">
                  <span>DREAM TOMORROW · DT</span>
                  <span>P.{closingPagePadded}A</span>
                </div>
              </div>

              <div className={rectoSafeCls}>
                <RunningHeader
                  sectionId="technical"
                  categoryLabel="CLOSING FOLIO & CONTACT"
                  pageLabel={`P.${closingPagePadded}B`}
                  rightContext="D.T APPAREL"
                />
                <div className="my-2 flex flex-1 flex-col">
                  <ThankYouLeafBody meta={meta} canInteract={false} />
                </div>
                <div className="flex items-center justify-between border-t border-[#E8E6E0] pt-2 font-mono text-[8.5px] text-[#77756F] tabular-nums">
                  <span>{meta.season}</span>
                  <span className="text-[#24231F]">
                    {closingPagePadded} / {String(totalPages).padStart(2, '0')}
                  </span>
                </div>
              </div>
            </div>
          </section>
        );
      })()}
    </div>
  );
};
