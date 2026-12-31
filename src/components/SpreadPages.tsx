import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Download,
  FileSpreadsheet,
  HardDrive,
  Layers,
  Upload,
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
import {
  BRAND_LOGO_PATH,
  CM_OEM_ODM_PILLARS,
  COVER_ATELIER_ILLUSTRATION,
  METALLIC_THEMES,
  ORDER_MINIMUMS,
  PRINT_PRODUCTION_SPEC,
} from '../data/garments';
import { readImageFileAsDataUrl } from '../utils/media';
import { useDisplayMediaUrl, useMobileDisplayMode } from '../utils/mobileMedia';
import {
  buildCatalogueNavigationMap,
  type CatalogueNavigationMap,
  type SectionId,
} from '../utils/catalogueOrder';
import { displayBuyerProductTitle } from '../utils/productDisplay';
import { CataloguePhoto } from './CataloguePhoto';
import { RunningHeader } from './CatalogueNavigation';
import {
  FabricEditorialRectoBody,
  FabricEditorialVersoBody,
} from './FabricEditorialSpread';
import { GarmentSpread, type SpreadLeafSide } from './GarmentSpread';
import { ColophonLeafBody, SizeChartLeafBody, ThankYouLeafBody } from './SizeChartSpread';
import { useLanguage } from '../i18n/LanguageContext';
import {
  ORDER_MINIMUMS_VI,
  PILLARS_VI,
  translateCategory,
  translateMetallicThemeLabel,
  translateSectionLabel,
} from '../i18n/catalogueVi';
import { getLocalizedGarmentCopy } from '../i18n/garmentsVi';

export interface SpreadPagesProps {
  pageIndex: number; // 0..totalSpreads-1
  totalSpreads: number;
  garments: GarmentItem[];
  navMap?: CatalogueNavigationMap;
  demoMode?: boolean;
  meta: CatalogueMetadata;
  metallicTheme: MetallicTheme;
  editMode: boolean;
  isWorkbench: boolean;
  paperbackMode: boolean;
  shortlist: string[];
  coverCustomImage: string;
  showSafeZones?: boolean;
  side?: SpreadLeafSide;
  isPreviewLayer?: boolean;
  onGoToPage: (page: number) => void;
  onChangeMetallicTheme: (theme: MetallicTheme) => void;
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
  onExportCsv: () => void;
  onExportJson: () => void;
  onTriggerImportCsv: () => void;
  onTriggerImportJson: () => void;
  onOpenFabricColorPicker?: (garment: GarmentItem) => void;
}

const LeafShell: React.FC<{
  side: 'verso' | 'recto';
  showSafeZones?: boolean;
  sectionId: SectionId;
  categoryLabel: string;
  pageLabel: string;
  rightContext?: React.ReactNode;
  onSectionClick?: () => void;
  footerLeft: React.ReactNode;
  footerRight: React.ReactNode;
  bgClass?: string;
  children: React.ReactNode;
}> = ({
  side,
  showSafeZones = false,
  sectionId,
  categoryLabel,
  pageLabel,
  rightContext,
  onSectionClick,
  footerLeft,
  footerRight,
  bgClass = 'bg-white',
  children,
}) => {
  const isVerso = side === 'verso';
  const isMobileDisplay = useMobileDisplayMode();

  return (
    <div
      className={`relative flex h-[842px] min-h-0 flex-col justify-between overflow-hidden ${bgClass} ${
        isMobileDisplay
          ? 'px-5 py-5'
          : `py-6 ${isVerso ? 'pl-8 pr-12' : 'pl-12 pr-8'}`
      }`}
    >
      {/* Physical Binding Spine Crease Shadow */}
      <div
        aria-hidden="true"
        className={`${
          isVerso ? 'spine-verso-shadow right-0' : 'spine-recto-shadow left-0'
        } pointer-events-none absolute inset-y-0 block ${isMobileDisplay ? 'w-5 opacity-45' : 'w-14'}`}
      />

      {/* Optional Print Safe-Zone Guide (14mm outer / 18mm inner spine gutter) */}
      {showSafeZones && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-4 bottom-4 border border-dashed border-[var(--metallic-soft)]/70 ${
            isMobileDisplay
              ? 'inset-x-3'
              : isVerso
                ? 'left-4 right-8'
                : 'left-8 right-4'
          }`}
        />
      )}

      {/* Leaf Running Header */}
      <div className="relative z-10 mb-2.5 shrink-0">
        <RunningHeader
          sectionId={sectionId}
          categoryLabel={categoryLabel}
          pageLabel={pageLabel}
          rightContext={rightContext}
          onSectionClick={onSectionClick}
        />
      </div>

      {/* Leaf Main Safe Zone Content */}
      <div className="relative z-10 flex min-h-0 flex-1 flex-col justify-start overflow-hidden">
        {children}
      </div>

      {/* Leaf Outer Folio Footer */}
      <div className="relative z-10 mt-2.5 shrink-0 flex items-center justify-between border-t border-[#E5E3DC] pt-2 font-mono text-[10.5px] text-[#55524B] tabular-nums">
        <span>{footerLeft}</span>
        <span>{footerRight}</span>
      </div>
    </div>
  );
};

export const SpreadPages: React.FC<SpreadPagesProps> = React.memo(({
  pageIndex,
  totalSpreads,
  garments,
  navMap,
  demoMode = false,
  meta,
  metallicTheme,
  editMode,
  isWorkbench,
  paperbackMode,
  shortlist,
  coverCustomImage,
  showSafeZones = false,
  side = 'full',
  isPreviewLayer = false,
  onGoToPage,
  onChangeMetallicTheme,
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
  onExportCsv,
  onExportJson,
  onTriggerImportCsv,
  onTriggerImportJson,
  onOpenFabricColorPicker,
}) => {
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const [coverDragging, setCoverDragging] = useState(false);
  const isMobileDisplay = useMobileDisplayMode();
  const displayMediaUrl = useDisplayMediaUrl();
  const { lang } = useLanguage();
  const isVi = lang === 'vi';
  const showGuides = Boolean(showSafeZones && isWorkbench);
  const canInteract = !paperbackMode && !isPreviewLayer;

  const effectiveNavMap =
    navMap ?? buildCatalogueNavigationMap(garments, demoMode, fabricColorImages);
  const orderedGarments = effectiveNavMap.orderedGarments;
  const swatchPrograms = effectiveNavMap.orderedFabrics;
  const swatchSpreadCount = swatchPrograms.length;
  const productOffset = effectiveNavMap.productOffset;
  const fabricOffset = effectiveNavMap.fabricOffset;
  const effectiveTotalSpreads = totalSpreads || effectiveNavMap.totalSpreads;
  const menItems = orderedGarments.filter((g) => g.gender === 'Men');
  const womenItems = orderedGarments.filter((g) => g.gender === 'Women');

  const handleCoverDropFiles = async (files: FileList | null) => {
    if (isPreviewLayer || !isWorkbench || !files || files.length === 0) return;
    const file = files[0];
    if (!file.type.startsWith('image/')) return;
    const dataUrl = await readImageFileAsDataUrl(file);
    onDropCoverImage(dataUrl);
  };

  const renderSpreadPair = (verso: React.ReactNode, recto: React.ReactNode) => {
    if (side === 'verso') return verso;
    if (side === 'recto') return recto;
    return (
      <div className="relative grid h-full grid-cols-1 bg-white lg:grid-cols-2">
        {verso}
        {recto}
        <div
          aria-hidden="true"
          className="book-spine-crease pointer-events-none absolute inset-y-0 left-1/2 hidden w-1.5 -translate-x-1/2 lg:block"
        />
      </div>
    );
  };

  /* ========================================================================
     SPREAD 01: COVER & CM / OEM / ODM CAPABILITY OVERVIEW
     ======================================================================== */
  if (pageIndex === 0) {
    const activeCoverSrc = coverCustomImage || COVER_ATELIER_ILLUSTRATION;
    const pillars = isVi
      ? PILLARS_VI.map((viP, idx) => ({ ...CM_OEM_ODM_PILLARS[idx], ...viP }))
      : CM_OEM_ODM_PILLARS;

    const coverVerso = (
      <LeafShell
        side="verso"
        showSafeZones={showGuides}
        sectionId="introduction"
        categoryLabel={isVi ? 'TỔNG QUAN' : 'OVERVIEW'}
        pageLabel="P.01A"
        rightContext="CM · OEM · ODM"
        footerLeft="P. 01A"
        footerRight={isVi ? 'PHẠM VI SẢN XUẤT' : 'MANUFACTURING SCOPE'}
      >
        <div className="flex min-h-0 flex-1 flex-col justify-between py-0.5">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-[var(--metallic-strong)]">
                  {isVi ? 'Hồ Sơ Năng Lực May Mặc & Chất Liệu B2B' : 'B2B Apparel & Textile Portfolio'}
                </p>
                <h1 className="mt-1 font-serif text-4xl font-normal tracking-tight text-[#0A0A0A] sm:text-[40px] lg:leading-[1.02]">
                  Dream Tomorrow
                </h1>
              </div>
              <img
                src={BRAND_LOGO_PATH}
                alt="Dream Tomorrow DT Monogram"
                className="mt-1 h-9 w-auto shrink-0 object-contain opacity-90"
              />
            </div>

            <div className="mt-2.5 flex items-center gap-3">
              <div className="h-px w-14 metallic-rule" />
              <p className="font-mono text-[10px] tracking-wide text-[#525252]">
                {meta.edition}
              </p>
            </div>

            <p className="mt-2 max-w-[60ch] text-[11.5px] leading-[1.48] text-[#404040]">
              {meta.subtitle}
            </p>

            {/* Illustrated CM / OEM / ODM Manufacturing Engagement Models */}
            <div className="mt-3.5 border-t border-[#E6E4DE] pt-3">
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <h2 className="font-serif text-[17px] font-normal tracking-tight text-[#141412]">
                  {isVi ? 'Ba Mô Hình Hợp Tác Sản Xuất' : 'Three Manufacturing Models'}
                </h2>
                <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#737373]">
                  CM · OEM · ODM
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3.5">
                {pillars.map((p) => (
                  <article key={p.code} className="flex flex-col">
                    <div className="aspect-[16/10] w-full overflow-hidden border border-[#E6E4DE] bg-[#FAF9F5]">
                      <CataloguePhoto
                        src={displayMediaUrl(p.illustration, 'small')}
                        fullSrc={p.illustration}
                        alt={`${p.code} — ${p.title}`}
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className={`h-full w-full object-cover ${p.cropScaleClass}`}
                      />
                    </div>

                    <div className="mt-2 flex items-baseline justify-between gap-1 border-b border-[#EFECE6] pb-1">
                      <span className="font-mono text-[10px] font-semibold tracking-wide text-[#0A0A0A]">
                        {p.index} · {p.code}
                      </span>
                      <span className="truncate font-mono text-[8px] text-[var(--metallic-strong)]">
                        {p.subtitle}
                      </span>
                    </div>

                    <h3 className="mt-1 font-sans text-[11.5px] font-semibold tracking-tight text-[#0A0A0A]">
                      {p.title}
                    </h3>
                    <p className="mt-0.5 text-[10px] leading-[1.42] text-[#525252]">
                      {p.detail}
                    </p>

                    <dl className="mt-auto space-y-0.5 border-t border-[#EFECE6] pt-1.5 text-[9.5px] leading-snug">
                      <div>
                        <dt className="inline font-mono text-[8.5px] uppercase tracking-wider text-[#737373]">
                          {isVi ? 'Đối tác:' : 'Client:'}{' '}
                        </dt>
                        <dd className="inline text-[#292824]">{p.buyerSupplies}</dd>
                      </div>
                      <div>
                        <dt className="inline font-mono text-[8.5px] uppercase tracking-wider text-[#737373]">
                          DT:{' '}
                        </dt>
                        <dd className="inline font-medium text-[#0A0A0A]">{p.dtDelivers}</dd>
                      </div>
                    </dl>
                  </article>
                ))}
              </div>
            </div>

            {/* Order Minimums (MOQ) Ledger */}
            <div className="mt-3.5 border-t border-[#E6E4DE] pt-2.5">
              <div className="mb-1.5 flex items-baseline justify-between gap-2">
                <h2 className="font-serif text-[16px] font-normal tracking-[0.005em] text-[#141412]">
                  {isVi ? 'Số Lượng Đặt Hàng Tối Thiểu (MOQ)' : 'Order Minimums (MOQ)'}
                </h2>
                <span className="font-mono text-[8px] uppercase tracking-[0.14em] text-[#737373]">
                  {isVi ? 'THEO NGUỒN VẢI' : 'BY FABRIC SOURCING'}
                </span>
              </div>
              <table className="w-full table-fixed border-collapse text-left text-[10px] leading-[1.45] tracking-[0.005em]">
                <colgroup>
                  <col className="w-[38%]" />
                  <col className="w-[62%]" />
                </colgroup>
                <thead>
                  <tr className="border-b border-[#D8D5CD] font-mono text-[8px] uppercase tracking-[0.12em] text-[#6E6B64]">
                    <th className="pt-0.5 pb-1 pr-5 font-medium">{isVi ? 'Trường Hợp' : 'Case'}</th>
                    <th className="pt-0.5 pb-1 font-medium">{isVi ? 'Tối Thiểu' : 'Minimum'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE6]">
                  {(isVi ? ORDER_MINIMUMS_VI : ORDER_MINIMUMS).map((row) => (
                    <tr key={row.caseLabel}>
                      <td className="py-1.5 pr-5 align-top font-medium text-[#141413] break-words">
                        {row.caseLabel}
                      </td>
                      <td className="py-1.5 align-top text-[#404040] tabular-nums break-words">
                        {row.minimum}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {(!paperbackMode || isWorkbench) && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#EAE8E3] pt-3">
              {isWorkbench && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="mr-1 text-[11px] text-[#737373]">
                    {isVi ? 'Sắc độ:' : 'Finish:'}
                  </span>
                  {METALLIC_THEMES.map((theme) => (
                    <button
                      key={theme.id}
                      type="button"
                      disabled={isPreviewLayer}
                      onClick={() => onChangeMetallicTheme(theme.id)}
                      className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                        metallicTheme === theme.id
                          ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white'
                          : 'border-[#E5E5E5] bg-white text-[#404040] hover:border-[#0A0A0A]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 border border-black/15"
                        style={{ backgroundColor: theme.swatch }}
                      />
                      <span>{translateMetallicThemeLabel(theme.id, lang)}</span>
                    </button>
                  ))}
                </div>
              )}

              {canInteract && (
                <div className="ml-auto flex flex-wrap items-center gap-3">
                  {!isWorkbench && (
                    <div className="flex items-center gap-3 text-[11px] text-[#55534E]">
                      <button
                        type="button"
                        onClick={() => onGoToPage(fabricOffset)}
                        className="underline decoration-[#D4D1CA] underline-offset-4 hover:text-[#0A0A0A] hover:decoration-[#0A0A0A] cursor-pointer"
                      >
                        {isVi ? 'Thư Viện Vải' : 'Fabrics'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onGoToPage(
                            effectiveNavMap.sections.find((s) => s.id === 'men')?.startSpreadPage ?? productOffset
                          )
                        }
                        className="underline decoration-[#D4D1CA] underline-offset-4 hover:text-[#0A0A0A] hover:decoration-[#0A0A0A] cursor-pointer"
                      >
                        {isVi ? 'Trang Phục Nam' : "Men's"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onGoToPage(
                            effectiveNavMap.sections.find((s) => s.id === 'women')?.startSpreadPage ?? productOffset
                          )
                        }
                        className="underline decoration-[#D4D1CA] underline-offset-4 hover:text-[#0A0A0A] hover:decoration-[#0A0A0A] cursor-pointer"
                      >
                        {isVi ? 'Trang Phục Nữ' : "Women's"}
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => onGoToPage(1)}
                    className="inline-flex items-center gap-2 bg-[#0A0A0A] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#262626] whitespace-nowrap cursor-pointer"
                  >
                    <span>{isVi ? 'Mở Mục Lục' : 'Open Table of Contents'}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </LeafShell>
    );

    const coverRecto = (
      <LeafShell
        side="recto"
        bgClass="bg-[#FAF9F5]"
        showSafeZones={showGuides}
        sectionId="introduction"
        categoryLabel={isVi ? 'BÌA TẬP SAN' : 'COVER FOLIO'}
        pageLabel="P.01B"
        rightContext={
          isVi
            ? `${orderedGarments.length} MẪU · ${swatchPrograms.length} DÒNG VẢI`
            : `${orderedGarments.length} STYLES · ${swatchPrograms.length} FABRICS`
        }
        footerLeft={isVi ? 'CHUYÊN SAN ATELIER' : 'ATELIER MONOGRAPH'}
        footerRight="P. 01B"
      >
        <div className="flex min-h-0 flex-1 flex-col justify-between gap-3">
          <div
            role={isPreviewLayer || !isWorkbench ? undefined : 'button'}
            tabIndex={isPreviewLayer || !isWorkbench ? undefined : 0}
            onClick={isPreviewLayer || !isWorkbench ? undefined : () => coverInputRef.current?.click()}
            onKeyDown={
              isPreviewLayer || !isWorkbench
                ? undefined
                : (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      coverInputRef.current?.click();
                    }
                  }
            }
            onDragOver={
              isPreviewLayer || !isWorkbench
                ? undefined
                : (e) => {
                    e.preventDefault();
                    setCoverDragging(true);
                  }
            }
            onDragLeave={isPreviewLayer || !isWorkbench ? undefined : () => setCoverDragging(false)}
            onDrop={
              isPreviewLayer || !isWorkbench
                ? undefined
                : (e) => {
                    e.preventDefault();
                    setCoverDragging(false);
                    handleCoverDropFiles(e.dataTransfer.files);
                  }
            }
            className={`group relative flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden border transition-colors ${
              isPreviewLayer || !isWorkbench ? '' : 'cursor-pointer'
            } ${
              coverDragging
                ? 'border-[#0A0A0A] bg-[#F0EFEA]'
                : isWorkbench
                  ? 'border-[#E6E4DE] bg-[#F7F6F1] hover:border-[var(--metallic)]'
                  : 'border-[#E6E4DE] bg-[#F7F6F1]'
            }`}
          >
            {!isPreviewLayer && isWorkbench && (
              <input
                ref={coverInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  handleCoverDropFiles(e.target.files);
                  e.target.value = '';
                }}
              />
            )}

            <CataloguePhoto
              src={displayMediaUrl(activeCoverSrc)}
              fullSrc={activeCoverSrc}
              alt={
                coverCustomImage
                  ? 'Dream Tomorrow Custom Cover'
                  : 'Dream Tomorrow Knitwear & Woven Atelier Monograph Illustration'
              }
              decoding="async"
              referrerPolicy="no-referrer"
              className={`relative z-[1] h-full w-full object-cover object-center ${
                coverCustomImage ? '' : 'scale-[1.12]'
              }`}
            />

            {/* Architectural Corner Framing Ticks Inside Illustration Plate */}
            <span aria-hidden="true" className="pointer-events-none absolute top-2.5 left-2.5 z-10 h-2.5 w-2.5 border-t border-l border-[#141413]/35" />
            <span aria-hidden="true" className="pointer-events-none absolute top-2.5 right-2.5 z-10 h-2.5 w-2.5 border-t border-r border-[#141413]/35" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 h-2.5 w-2.5 border-b border-l border-[#141413]/35" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-2.5 right-2.5 z-10 h-2.5 w-2.5 border-b border-r border-[#141413]/35" />

            {/* Top Brand Masthead Overlay Overlapping Upper Corners */}
            <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 px-4 pt-3.5">
              <div className={`flex items-center gap-2.5 px-2 py-1 ${isMobileDisplay ? 'bg-[#FAF9F5]/94' : 'bg-[#FAF9F5]/82 backdrop-blur-[2px]'}`}>
                <img
                  src={BRAND_LOGO_PATH}
                  alt="DT"
                  className="h-5 w-auto object-contain"
                />
                <span aria-hidden="true" className="h-4 w-px bg-[#141413]/25" />
                <div className="leading-none">
                  <span className="block font-sans text-[9.5px] font-extrabold uppercase tracking-[0.28em] text-[#141413]">
                    D . T &nbsp; A P P A R E L
                  </span>
                  <span className="mt-1 block font-mono text-[7.5px] uppercase tracking-[0.16em] text-[#5F5C55]">
                    {isVi ? 'Chuyên San Atelier' : 'Atelier Monograph'}
                  </span>
                </div>
              </div>

              <div className={`px-2 py-1 text-right font-mono leading-none ${isMobileDisplay ? 'bg-[#FAF9F5]/94' : 'bg-[#FAF9F5]/82 backdrop-blur-[2px]'}`}>
                <span className="block text-[8.5px] font-semibold uppercase tracking-[0.18em] text-[#141413]">
                  {isVi ? 'BỘ SƯU TẬP 01' : 'SERIES 01'}
                </span>
                <span className="mt-1 block text-[7.5px] uppercase tracking-[0.14em] text-[var(--metallic-strong)]">
                  CM · OEM · ODM
                </span>
              </div>
            </div>

            {/* Left Margin Vertical Atelier Callout */}
            {!coverCustomImage && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 z-10 flex -translate-y-1/2 select-none flex-col items-center gap-2"
              >
                <span className="h-8 w-px bg-[#141413]/25" />
                <span
                  className="bg-[#FAF9F5]/75 px-0.5 py-1 font-mono text-[7px] uppercase tracking-[0.24em] text-[#57544D]"
                  style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                >
                  {isVi ? 'HỆ THỐNG ĐỒNG PHỤC MAY ĐO' : 'TAILORED UNIFORM SYSTEMS'}
                </span>
                <span className="h-8 w-px bg-[#141413]/25" />
              </div>
            )}

            {/* Right Margin Editorial Stamp Seal */}
            {!coverCustomImage && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-[44%] right-3.5 z-10 flex -translate-y-1/2 select-none flex-col items-end text-right"
              >
                <div className={`border-r-2 border-[var(--metallic-strong)] py-1 pl-2 pr-2 ${isMobileDisplay ? 'bg-[#FAF9F5]/94' : 'bg-[#FAF9F5]/80 backdrop-blur-[1px]'}`}>
                  <span className="block font-serif text-xl italic leading-none text-[#141413]">
                    DT
                  </span>
                  <span className="mt-1 block font-mono text-[6.5px] font-semibold uppercase tracking-[0.2em] text-[#55534E]">
                    Work your shift
                  </span>
                  <span className="block font-mono text-[6.5px] font-semibold uppercase tracking-[0.2em] text-[#141413]">
                    Own your style
                  </span>
                </div>
              </div>
            )}

            {/* Bottom Editorial Typography Display Lockup Overlapping Lower Corners */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-4 px-4 pb-3.5">
              <div className={`px-2.5 py-1 ${isMobileDisplay ? 'bg-[#FAF9F5]/94' : 'bg-[#FAF9F5]/84 backdrop-blur-[2px]'}`}>
                <p className="font-serif text-[27px] italic leading-[0.95] tracking-tight text-[#141413]">
                  Dream Tomorrow
                </p>
                <p className="mt-1 font-sans text-[8.5px] font-bold uppercase tracking-[0.34em] text-[#2F2E2A]">
                  {isVi ? 'DI SẢN DỆT KIM & VẢI TÂY' : 'KNITWEAR & WOVEN ARCHIVE'}
                </p>
              </div>
              <div className={`px-2 py-1 text-right font-mono leading-tight ${isMobileDisplay ? 'bg-[#FAF9F5]/94' : 'bg-[#FAF9F5]/84 backdrop-blur-[2px]'}`}>
                <span className="block text-[8.5px] font-semibold uppercase tracking-[0.16em] text-[#141413] tabular-nums">
                  {isVi
                    ? `${orderedGarments.length} MẪU · ${swatchPrograms.length} VẢI`
                    : `${orderedGarments.length} STYLES · ${swatchPrograms.length} FABRICS`}
                </span>
                <span className="block text-[7.5px] uppercase tracking-[0.14em] text-[#5F5C55]">
                  {isVi ? 'HỒ SƠ B2B' : 'B2B PORTFOLIO'}
                </span>
              </div>
            </div>

            {isWorkbench && !isPreviewLayer && (
              <div className="pointer-events-none absolute inset-x-0 top-14 z-20 flex justify-center opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                <span className={`border border-[#0A0A0A]/20 px-3 py-1 font-mono text-[9.5px] tracking-wide text-white ${isMobileDisplay ? 'bg-[#0A0A0A]/90' : 'bg-[#0A0A0A]/80 backdrop-blur-xs'}`}>
                  {coverCustomImage
                    ? (isVi ? 'Ảnh bìa phiên đang bật · Kéo thả hoặc nhấn để đổi' : 'Session cover active · Drop or click to replace')
                    : (isVi ? 'Kéo thả hoặc nhấn để thay ảnh bìa' : 'Drop or click to swap cover artwork')}
                </span>
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-baseline justify-between gap-3 pt-0.5">
            <span className="font-serif text-sm italic text-[#404040]">
              {isVi
                ? 'Hình 00 — Chuyên San Sản Xuất Dệt Kim & Vải Tây'
                : 'Fig. 00 — Knitwear & Woven Manufacturing Monograph'}
            </span>
            <span className="font-mono text-[9.5px] text-[#737373] tabular-nums">
              DT Atelier
            </span>
          </div>

          <div className="grid grid-cols-3 gap-4 border-t border-[#E6E4DE] pt-3 text-center">
            <div>
              <p className="font-mono text-sm font-medium text-[#0A0A0A] tabular-nums">
                {menItems.length}
              </p>
              <p className="text-[11px] text-[#66645F]">
                {isVi ? "Nam (Men's)" : "Men's (Nam)"}
              </p>
            </div>
            <div>
              <p className="font-mono text-sm font-medium text-[#0A0A0A] tabular-nums">
                {womenItems.length}
              </p>
              <p className="text-[11px] text-[#66645F]">
                {isVi ? "Nữ (Women's)" : "Women's (Nữ)"}
              </p>
            </div>
            <div>
              <p className="font-mono text-sm font-medium text-[#0A0A0A] tabular-nums">
                {swatchPrograms.length}
              </p>
              <p className="text-[11px] text-[#66645F]">
                {isVi ? 'Dòng Vải' : 'Fabric Rolls'}
              </p>
            </div>
          </div>
        </div>
      </LeafShell>
    );

    return renderSpreadPair(coverVerso, coverRecto);
  }

  /* ========================================================================
     SPREAD 02: TABLE OF CONTENTS & PAGE JUMP DIRECTORY
     ======================================================================== */
  if (pageIndex === 1) {
    const tocVerso = (
      <LeafShell
        side="verso"
        showSafeZones={showGuides}
        sectionId="introduction"
        categoryLabel={isVi ? 'MỤC LỤC' : 'TABLE OF CONTENTS'}
        pageLabel="P.02A"
        rightContext={
          isVi
            ? `${orderedGarments.length} MẪU · 5 PHẦN`
            : `${orderedGarments.length} STYLES · 5 SECTIONS`
        }
        footerLeft="P. 02A"
        footerRight="DREAM TOMORROW"
      >
        <div className="flex min-h-0 flex-1 flex-col justify-between">
          <div>
            <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-[9.5px] font-medium uppercase tracking-[0.2em] text-[var(--metallic-strong)]">
                  {isVi ? 'Danh mục kiểu dáng & chất liệu' : 'Style & fabric index'}
                </p>
                <h2 className="mt-1 font-serif text-[34px] font-normal leading-none tracking-tight text-[#171715]">
                  {isVi ? 'Mục Lục' : 'Table of Contents'}
                </h2>
              </div>
              {demoMode && isWorkbench && (
                <span className="font-mono text-[8.5px] uppercase tracking-[0.12em] text-[#4C5D68]">
                  {isVi ? 'Chế độ Demo · Ưu tiên mẫu đầy đủ' : 'Demo Order · Showcase First'}
                </span>
              )}
            </div>

            {/* 5 Color-Coded Catalogue Sections */}
            <div className="mb-3 grid grid-cols-3 gap-x-3.5 gap-y-2 border-y border-[#EAE8E3] py-2.5">
              {effectiveNavMap.sections.map((sec) =>
                canInteract ? (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => onGoToPage(sec.startSpreadPage)}
                    className="flex items-center justify-between gap-2 text-left text-[10.5px] text-[#4A4843] transition-colors hover:text-[#111111] cursor-pointer"
                  >
                    <span className="flex min-w-0 items-center gap-1.5 truncate">
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-[2.5px] shrink-0"
                        style={{ backgroundColor: sec.markerColor }}
                      />
                      <span className="truncate font-medium">
                        {translateSectionLabel(sec.id, lang, sec.shortLabel, true)}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-[9.5px] text-[#6B6860] tabular-nums">
                      P.{String(sec.startSpreadPage + 1).padStart(2, '0')}
                    </span>
                  </button>
                ) : (
                  <div
                    key={sec.id}
                    className="flex items-center justify-between gap-2 text-left text-[10.5px] text-[#4A4843]"
                  >
                    <span className="flex min-w-0 items-center gap-1.5 truncate">
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-[2.5px] shrink-0"
                        style={{ backgroundColor: sec.markerColor }}
                      />
                      <span className="truncate font-medium">
                        {translateSectionLabel(sec.id, lang, sec.shortLabel, true)}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-[9.5px] text-[#6B6860] tabular-nums">
                      P.{String(sec.startSpreadPage + 1).padStart(2, '0')}
                    </span>
                  </div>
                )
              )}
            </div>

            {/* Garment Categories */}
            <div className="divide-y divide-[#EEECE7]">
              {effectiveNavMap.categoryRanges.map((c) => {
                const catLabel = translateCategory(c.name, lang);
                const countText = `${c.count} ${isVi ? 'mẫu' : 'styles'}`;
                return canInteract ? (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => onGoToPage(c.firstPage)}
                    className="group flex w-full items-center justify-between gap-3 py-2 text-left transition-colors hover:bg-[#F8F7F4] cursor-pointer"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="font-serif text-xl italic text-[var(--metallic-strong)]">{c.numeral}</span>
                      <span className="truncate text-[12px] font-medium text-[#22211E]">{catLabel}</span>
                      <span className="shrink-0 text-[9.5px] text-[#6B6860]">{countText}</span>
                    </span>
                    <span className="shrink-0 font-mono text-[9.5px] text-[#6B6860] tabular-nums group-hover:text-[#171715]">
                      {c.label}
                    </span>
                  </button>
                ) : (
                  <div
                    key={c.name}
                    className="flex w-full items-center justify-between gap-3 py-2 text-left"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="font-serif text-xl italic text-[var(--metallic-strong)]">{c.numeral}</span>
                      <span className="truncate text-[12px] font-medium text-[#22211E]">{catLabel}</span>
                      <span className="shrink-0 text-[9.5px] text-[#6B6860]">{countText}</span>
                    </span>
                    <span className="shrink-0 font-mono text-[9.5px] text-[#6B6860] tabular-nums">
                      {c.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Men's Collection Index: Scaled cleanly across bottom half */}
          <div className="mt-3 border-t border-[#EAE8E3] pt-2.5">
            <h3 className="mb-2 flex items-baseline justify-between gap-2">
              <span className="font-serif text-[20px] leading-none text-[#171715]">
                {isVi ? 'Trang Phục Nam' : "Men's Collection"}
              </span>
              <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#77736D]">
                Nam · {menItems.length} {isVi ? 'mẫu' : 'styles'}
              </span>
            </h3>
            <div className="grid grid-cols-2 gap-x-4">
              {menItems.map((item) => {
                const targetSpread = effectiveNavMap.garmentPageById.get(item.id) ?? productOffset;
                const locTitle = getLocalizedGarmentCopy(item, lang).title;
                const rowTitle = !isWorkbench ? displayBuyerProductTitle(locTitle) : locTitle;
                return canInteract ? (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onGoToPage(targetSpread)}
                    className="group grid w-full grid-cols-[18px_minmax(0,1fr)_34px] items-baseline gap-1.5 border-b border-[#F2F0EB] py-[4.5px] text-left transition-colors hover:bg-[#F8F7F4] cursor-pointer"
                  >
                    <span className="font-mono text-[9px] text-[#6B6860] tabular-nums">
                      {String(item.index).padStart(2, '0')}
                    </span>
                    <span className="truncate text-[10.5px] font-medium text-[#171715]">
                      {rowTitle}
                    </span>
                    <span className="text-right font-mono text-[9.5px] text-[#55534E] tabular-nums group-hover:text-[#0A0A0A]">
                      p.{String(targetSpread + 1).padStart(2, '0')}
                    </span>
                  </button>
                ) : (
                  <div
                    key={item.id}
                    className="grid w-full grid-cols-[18px_minmax(0,1fr)_34px] items-baseline gap-1.5 border-b border-[#F2F0EB] py-[4.5px] text-left"
                  >
                    <span className="font-mono text-[9px] text-[#6B6860] tabular-nums">
                      {String(item.index).padStart(2, '0')}
                    </span>
                    <span className="truncate text-[10.5px] font-medium text-[#171715]">
                      {rowTitle}
                    </span>
                    <span className="text-right font-mono text-[9.5px] text-[#55534E] tabular-nums">
                      p.{String(targetSpread + 1).padStart(2, '0')}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </LeafShell>
    );

    const tocRecto = (
      <LeafShell
        side="recto"
        showSafeZones={showGuides}
        sectionId="introduction"
        categoryLabel={isVi ? 'TRANG PHỤC NỮ' : "WOMEN'S COLLECTION"}
        pageLabel="P.02B"
        rightContext={isVi ? `NỮ · ${womenItems.length} MẪU` : `NỮ · ${womenItems.length} STYLES`}
        footerLeft="DREAM TOMORROW · DT"
        footerRight="P. 02B"
      >
        <div className="flex min-h-0 flex-1 flex-col justify-between">
          <div>
            <div className="mb-3 border-b border-[#EAE8E3] pb-2.5">
              <p className="text-[9.5px] font-medium uppercase tracking-[0.2em] text-[var(--metallic-strong)]">
                {isVi ? 'Tra cứu nhanh mã thiết kế' : 'Quick-reference style directory'}
              </p>
              <h3 className="mt-1 font-serif text-[34px] font-normal leading-none tracking-tight text-[#171715]">
                {isVi ? 'Trang Phục Nữ' : "Women's Collection"}
                <span className="text-[var(--metallic-strong)]">.</span>
              </h3>
              <p className="mt-1.5 text-[11px] leading-relaxed text-[#6E6B64]">
                {isVi
                  ? `${womenItems.length} mẫu thiết kế kèm mã xưởng và số trang tương ứng.`
                  : `${womenItems.length} styles indexed with factory style codes and exact folio spreads.`}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-x-4 border-b border-[#EAE8E3] pb-1">
              {womenItems.map((item) => {
                const targetSpread = effectiveNavMap.garmentPageById.get(item.id) ?? productOffset;
                const locTitle = getLocalizedGarmentCopy(item, lang).title;
                const rowTitle = !isWorkbench ? displayBuyerProductTitle(locTitle) : locTitle;
                return canInteract ? (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onGoToPage(targetSpread)}
                    className="group grid w-full grid-cols-[18px_minmax(0,1fr)_34px] items-baseline gap-1.5 border-b border-[#F2F0EB] py-[6.5px] text-left transition-colors hover:bg-[#F8F7F4] cursor-pointer"
                  >
                    <span className="font-mono text-[9.5px] text-[#6B6860] tabular-nums">
                      {String(item.index).padStart(2, '0')}
                    </span>
                    <span className="truncate font-sans text-[11px] font-medium text-[#171715]">
                      {rowTitle}
                    </span>
                    <span className="text-right font-mono text-[9.5px] text-[#55534E] tabular-nums group-hover:text-[#0A0A0A]">
                      p.{String(targetSpread + 1).padStart(2, '0')}
                    </span>
                  </button>
                ) : (
                  <div
                    key={item.id}
                    className="grid w-full grid-cols-[18px_minmax(0,1fr)_34px] items-baseline gap-1.5 border-b border-[#F2F0EB] py-[6.5px] text-left"
                  >
                    <span className="font-mono text-[9.5px] text-[#6B6860] tabular-nums">
                      {String(item.index).padStart(2, '0')}
                    </span>
                    <span className="truncate font-sans text-[11px] font-medium text-[#171715]">
                      {rowTitle}
                    </span>
                    <span className="text-right font-mono text-[9.5px] text-[#55534E] tabular-nums">
                      p.{String(targetSpread + 1).padStart(2, '0')}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 border-t border-[#EAE8E3] pt-3">
            <div className="mb-2.5 flex items-baseline justify-between gap-2">
              <h4 className="font-mono text-[clamp(9.5px,1.6vw,10.5px)] font-semibold uppercase tracking-[0.14em] text-[#44423D]">
                {isVi ? 'Danh Mục Thư Viện Vải' : 'Fabric Library Directory'}
              </h4>
              <span className="shrink-0 whitespace-nowrap font-mono text-[clamp(9px,1.5vw,9.5px)] text-[#6B6860] tabular-nums">
                {swatchPrograms.length} {isVi ? 'chất liệu' : 'textiles'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-x-3.5 gap-y-1.5">
              {swatchPrograms.map((prog) => {
                const targetPage = effectiveNavMap.fabricPageByCode.get(prog.fabricCode) ?? fabricOffset;
                return canInteract ? (
                  <button
                    key={prog.fabricCode}
                    type="button"
                    title={prog.fabricCode}
                    onClick={() => onGoToPage(targetPage)}
                    className="group flex min-w-0 items-baseline justify-between gap-1.5 border-b border-[#F2F0EB] py-[6px] text-left transition-colors hover:border-[#111111] cursor-pointer"
                  >
                    <span className="min-w-0 truncate whitespace-nowrap font-mono text-[clamp(9.5px,1.6vw,10px)] font-semibold text-[#171715]">
                      {prog.fabricCode}
                    </span>
                    <span className="shrink-0 whitespace-nowrap font-mono text-[clamp(9px,1.5vw,9.5px)] text-[#6E6B64] tabular-nums group-hover:text-[#0A0A0A]">
                      p.{String(targetPage + 1).padStart(2, '0')}
                    </span>
                  </button>
                ) : (
                  <div
                    key={prog.fabricCode}
                    title={prog.fabricCode}
                    className="flex min-w-0 items-baseline justify-between gap-1.5 border-b border-[#F2F0EB] py-[6px] text-left"
                  >
                    <span className="min-w-0 truncate whitespace-nowrap font-mono text-[clamp(9.5px,1.6vw,10px)] font-semibold text-[#171715]">
                      {prog.fabricCode}
                    </span>
                    <span className="shrink-0 whitespace-nowrap font-mono text-[clamp(9px,1.5vw,9.5px)] text-[#6E6B64] tabular-nums">
                      p.{String(targetPage + 1).padStart(2, '0')}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </LeafShell>
    );

    return renderSpreadPair(tocVerso, tocRecto);
  }

  /* ========================================================================
     PRODUCT SPREADS (MEN'S & WOMEN'S COLLECTIONS)
     ======================================================================== */
  if (pageIndex >= productOffset && pageIndex < productOffset + orderedGarments.length) {
    const product = orderedGarments[pageIndex - productOffset];
    return (
      <GarmentSpread
        garment={product}
        allGarments={orderedGarments}
        spreadNumber={pageIndex + 1}
        navMap={effectiveNavMap}
        editMode={editMode}
        isWorkbench={isWorkbench}
        paperbackMode={paperbackMode}
        isShortlisted={shortlist.includes(product.id)}
        embeddedInFlipbook
        side={side}
        showSafeZones={showGuides}
        isPreviewLayer={isPreviewLayer}
        onPrev={() => onGoToPage(pageIndex <= 0 ? effectiveTotalSpreads - 1 : pageIndex - 1)}
        onNext={() => onGoToPage(pageIndex >= effectiveTotalSpreads - 1 ? 0 : pageIndex + 1)}
        onJumpToIndex={(idx) => {
          const match = orderedGarments.find((g) => g.index === idx);
          if (match) {
            onGoToPage(effectiveNavMap.garmentPageById.get(match.id) ?? productOffset);
          } else {
            onGoToPage(productOffset + idx - 1);
          }
        }}
        onJumpToGarmentId={(garmentId) =>
          onGoToPage(effectiveNavMap.garmentPageById.get(garmentId) ?? productOffset)
        }
        onJumpToSpread={onGoToPage}
        onToggleShortlist={onToggleShortlist}
        onReplaceFile={onReplaceFile}
        onUpdateCrop={onUpdateCrop}
        onInspectMedia={onInspectMedia}
        onOpenEditor={(focusSlot) => onOpenEditor(product.index, focusSlot)}
        onOpenVideo={onOpenVideo}
        onExportCurrentPdf={() => onExportCurrentPdf(product.index)}
        onSelectFabricCode={onSelectFabricCode}
        onOpenFabricColorPicker={onOpenFabricColorPicker}
      />
    );
  }

  /* ========================================================================
     FABRIC LIBRARY: ONE TWO-PAGE EDITORIAL MILL SPREAD PER FABRIC FAMILY
     (AFTER MEN'S & WOMEN'S COLLECTIONS, BEFORE TECHNICAL INFORMATION)
     ======================================================================== */
  if (pageIndex >= fabricOffset && pageIndex < fabricOffset + swatchSpreadCount) {
    const swatchSpreadNum = pageIndex - fabricOffset + 1;
    const program = swatchPrograms[pageIndex - fabricOffset];
    if (!program) return null;

    const spreadPadded = String(pageIndex + 1).padStart(2, '0');

    const renderFabricLeaf = (leafSide: 'verso' | 'recto') => (
      <LeafShell
        side={leafSide}
        bgClass="bg-[#F7F6F2]"
        showSafeZones={showGuides}
        sectionId="fabrics"
        categoryLabel={
          leafSide === 'verso'
            ? isVi
              ? `${program.fabricCode} · MẪU VẢI THỰC TẾ`
              : `${program.fabricCode} · TEXTILE SPECIMEN`
            : isVi
              ? `${program.fabricCode} · BẢNG MÀU & MẪU ÁO`
              : `${program.fabricCode} · SHADES & STYLES`
        }
        pageLabel={`P.${spreadPadded}${leafSide === 'verso' ? 'A' : 'B'}`}
        rightContext={
          leafSide === 'verso'
            ? isVi
              ? `THẺ VẢI ${String(swatchSpreadNum).padStart(2, '0')}/${String(swatchSpreadCount).padStart(2, '0')}`
              : `MILL CARD ${String(swatchSpreadNum).padStart(2, '0')}/${String(swatchSpreadCount).padStart(2, '0')}`
            : isVi
              ? 'LƯU TRỮ MẪU VẢI NGUYÊN BẢN'
              : 'MEASURED SWATCH ARCHIVE'
        }
        onSectionClick={canInteract ? () => onGoToPage(fabricOffset) : undefined}
        footerLeft={`P. ${spreadPadded}${leafSide === 'verso' ? 'A' : 'B'}`}
        footerRight={
          leafSide === 'verso'
            ? isVi
              ? 'MẪU THÔ · KHÔNG CHỈNH SỬA'
              : 'RAW SWATCH · ZERO RETOUCH'
            : isVi
              ? 'THANG MÀU & MẪU ỨNG DỤNG'
              : 'SHADE LADDER & USED BY'
        }
      >
        {leafSide === 'verso' ? (
          <FabricEditorialVersoBody
            program={program}
            garments={orderedGarments}
            navMap={effectiveNavMap}
            fabricColorImages={fabricColorImages}
            isWorkbench={isWorkbench}
            isMobileDisplay={isMobileDisplay}
            canInteract={canInteract}
            onGoToPage={onGoToPage}
            onInspectFabric={onInspectFabric}
          />
        ) : (
          <FabricEditorialRectoBody
            program={program}
            garments={orderedGarments}
            navMap={effectiveNavMap}
            fabricColorImages={fabricColorImages}
            isWorkbench={isWorkbench}
            isMobileDisplay={isMobileDisplay}
            canInteract={canInteract}
            onGoToPage={onGoToPage}
            onInspectFabric={onInspectFabric}
          />
        )}
      </LeafShell>
    );

    return renderSpreadPair(renderFabricLeaf('verso'), renderFabricLeaf('recto'));
  }

  /* ========================================================================
     PENULTIMATE SPREAD: WOMEN'S & MEN'S SIZE CHARTS (TECHNICAL INFORMATION)
     ======================================================================== */
  const sizeChartSpreadIndex = effectiveTotalSpreads - 2;
  const sizeChartPadded = String(sizeChartSpreadIndex + 1).padStart(2, '0');

  if (pageIndex === sizeChartSpreadIndex) {
    const sizeChartVerso = (
      <LeafShell
        side="verso"
        showSafeZones={showGuides}
        sectionId="technical"
        categoryLabel={isVi ? 'BẢNG SIZE NỮ' : "WOMEN'S SIZE CHART"}
        pageLabel={`P.${sizeChartPadded}A`}
        rightContext={isVi ? 'THÔNG SỐ ÁO & QUẦN' : 'TOPS & BOTTOMS FIT'}
        footerLeft={`P. ${sizeChartPadded}A`}
        footerRight={isVi ? 'HƯỚNG DẪN CHỌN SIZE' : 'CASUALWEAR FIT GUIDE'}
      >
        <SizeChartLeafBody gender="Women" />
      </LeafShell>
    );

    const sizeChartRecto = (
      <LeafShell
        side="recto"
        showSafeZones={showGuides}
        sectionId="technical"
        categoryLabel={isVi ? 'BẢNG SIZE NAM' : "MEN'S SIZE CHART"}
        pageLabel={`P.${sizeChartPadded}B`}
        rightContext={isVi ? 'THÔNG SỐ ÁO & QUẦN' : 'TOPS & BOTTOMS FIT'}
        footerLeft={isVi ? 'THÔNG SỐ SIZE · CM / KG' : 'SIZE SPEC · CM / KG'}
        footerRight={`P. ${sizeChartPadded}B`}
      >
        <SizeChartLeafBody gender="Men" />
      </LeafShell>
    );

    return renderSpreadPair(sizeChartVerso, sizeChartRecto);
  }

  /* ========================================================================
     FINAL SPREAD: STUDIO TOOLS / ARCHIVAL COLOPHON + THANK YOU / CONTACT US
     ======================================================================== */
  const techPadded = String(effectiveTotalSpreads).padStart(2, '0');

  const backVerso = (
    <LeafShell
      side="verso"
      showSafeZones={showGuides}
      sectionId="technical"
      categoryLabel={
        !isWorkbench
          ? isVi ? 'NĂNG LỰC & THÔNG TIN' : 'CAPABILITY & COLOPHON'
          : isVi ? 'CÔNG CỤ STUDIO' : 'STUDIO PRODUCTION TOOLS'
      }
      pageLabel={`P.${techPadded}A`}
      rightContext={
        !isWorkbench
          ? 'CM · OEM · ODM'
          : isVi ? 'CHUẨN IN & ĐỒNG BỘ DỮ LIỆU' : 'PRE-PRESS & DATA SWAP'
      }
      footerLeft={!isWorkbench ? 'DREAM TOMORROW · DT' : `P. ${techPadded}A`}
      footerRight={
        !isWorkbench
          ? 'CM · OEM · ODM'
          : isVi ? 'CHUẨN IN 300 DPI & CMYK' : '300 DPI & CMYK READY'
      }
    >
      {!isWorkbench ? (
        <ColophonLeafBody meta={meta} />
      ) : (
        <div className="space-y-4">
          <div>
            <div className="flex items-center gap-2 text-[var(--metallic-strong)]">
              <HardDrive className="h-4 w-4" />
              <span className="font-mono text-xs">Studio Pre-Press &amp; Asset Pipeline</span>
            </div>
            <h2 className="mt-1 font-sans text-lg font-semibold tracking-tight text-[#0A0A0A]">
              Print Production Spec &amp; Data Blueprint
            </h2>
          </div>

          <div className="border border-[#E5E5E5] bg-[#FAFAFA] p-3.5 space-y-2 text-[10.5px]">
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold text-[#0A0A0A]">
              <Layers className="h-3.5 w-3.5 text-[var(--metallic-strong)]" />
              <span>MODULAR PRINT PRODUCTION PROFILE</span>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 border-t border-[#E5E5E5] pt-2">
              <div>
                <span className="text-[#737373] block text-[9px]">Format &amp; Binding</span>
                <span className="font-mono text-[#0A0A0A]">
                  {PRINT_PRODUCTION_SPEC.pageFormat} · {PRINT_PRODUCTION_SPEC.bindingMethod}
                </span>
              </div>
              <div>
                <span className="text-[#737373] block text-[9px]">Raster &amp; Color Target</span>
                <span className="font-mono text-[#0A0A0A]">
                  {PRINT_PRODUCTION_SPEC.targetDpi} DPI · {PRINT_PRODUCTION_SPEC.colorProfile}
                </span>
              </div>
              <div>
                <span className="text-[#737373] block text-[9px]">Gutter / Outer Safe</span>
                <span className="font-mono text-[#0A0A0A] tabular-nums">
                  {PRINT_PRODUCTION_SPEC.innerGutterMm}mm spine · {PRINT_PRODUCTION_SPEC.outerMarginMm}mm outer
                </span>
              </div>
              <div>
                <span className="text-[#737373] block text-[9px]">Trim / Bleed Spec</span>
                <span className="font-mono text-[#0A0A0A] tabular-nums">
                  {PRINT_PRODUCTION_SPEC.trimMarginMm}mm trim · {PRINT_PRODUCTION_SPEC.bleedMm}mm bleed
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 border-t border-[#EFEFEF] pt-3">
            <div className="flex items-center gap-2 text-[var(--metallic-strong)]">
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span className="font-mono text-[10.5px] font-semibold text-[#0A0A0A]">
                LIVE 43-STYLE CSV / JSON BLUEPRINT SWAP
              </span>
            </div>
            <p className="text-[11px] leading-relaxed text-[#525252]">
              Export or import structured CSV/JSON line-sheet data and crop/zoom presets to sync updates across the team or commit to GitHub.
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                disabled={isPreviewLayer}
                onClick={onExportCsv}
                className="inline-flex items-center justify-center gap-1.5 border border-[#0A0A0A] bg-[#0A0A0A] px-3 py-2 text-[11px] font-medium text-white hover:bg-[#262626] cursor-pointer"
              >
                <Download className="h-3 w-3" />
                <span>Download CSV</span>
              </button>
              <button
                type="button"
                disabled={isPreviewLayer}
                onClick={onTriggerImportCsv}
                className="inline-flex items-center justify-center gap-1.5 border border-[#0A0A0A] bg-white px-3 py-2 text-[11px] font-medium text-[#0A0A0A] hover:bg-[#FAFAFA] cursor-pointer"
              >
                <Upload className="h-3 w-3" />
                <span>Import CSV</span>
              </button>
              <button
                type="button"
                disabled={isPreviewLayer}
                onClick={onExportJson}
                className="inline-flex items-center justify-center gap-1.5 border border-[#E5E5E5] bg-white px-3 py-2 text-[11px] font-medium text-[#404040] hover:border-[#0A0A0A] hover:text-[#0A0A0A] cursor-pointer"
              >
                <Download className="h-3 w-3" />
                <span>Export JSON</span>
              </button>
              <button
                type="button"
                disabled={isPreviewLayer}
                onClick={onTriggerImportJson}
                className="inline-flex items-center justify-center gap-1.5 border border-[#E5E5E5] bg-white px-3 py-2 text-[11px] font-medium text-[#404040] hover:border-[#0A0A0A] hover:text-[#0A0A0A] cursor-pointer"
              >
                <Upload className="h-3 w-3" />
                <span>Load JSON</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </LeafShell>
  );

  const backRecto = (
    <LeafShell
      side="recto"
      showSafeZones={showGuides}
      sectionId="technical"
      categoryLabel={isVi ? 'TRANG KẾT & LIÊN HỆ' : 'CLOSING FOLIO & CONTACT'}
      pageLabel={`P.${techPadded}B`}
      rightContext="D.T APPAREL"
      footerLeft={meta.season}
      footerRight={`P. ${techPadded}B`}
    >
      <ThankYouLeafBody meta={meta} canInteract={canInteract} />
    </LeafShell>
  );

  return renderSpreadPair(backVerso, backRecto);
});
