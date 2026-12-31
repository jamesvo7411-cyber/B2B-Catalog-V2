import React, { useEffect, useId, useState } from 'react';
import { Search } from 'lucide-react';
import { CataloguePhoto } from './CataloguePhoto';
import type {
  FabricSwatchProgram,
  FactoryFabricColor,
  GarmentItem,
} from '../types/catalogue';
import {
  getFactoryColorImageKey,
  getPreferredFactoryFabricImage,
  getSwatchDisplayScale,
} from '../data/factoryFabricColors';
import { getMeasuredSwatchColor } from '../data/measuredSwatchColors';
import { getColorSwatchHex } from '../data/garments';
import { getFabricFamilyName, type CatalogueNavigationMap } from '../utils/catalogueOrder';
import { getDisplayColorName } from '../utils/fabricDisplay';
import {
  deriveCareInstructions,
  deriveHandfeelTag,
  deriveStretchProfile,
  deriveTactileOneLiner,
  formatPantoneOrPending,
  isLegacyFloatingSwatchProgram,
  type CareSymbolSpec,
} from '../utils/fabricEditorial';
import { useDisplayMediaUrl } from '../utils/mobileMedia';
import {
  displayBuyerProductTitle,
  getBuyerVisibleValue,
  hasIncompleteFabricComposition,
} from '../utils/productDisplay';
import { useLanguage } from '../i18n/LanguageContext';
import {
  translateCareSpec,
  translateColorName,
  translateComposition,
  translateFabricFamilyName,
  translateGender,
  translateHandfeelTag,
  translateStretchProfile,
  translateTactileFallback,
} from '../i18n/catalogueVi';
import { getLocalizedGarmentCopy } from '../i18n/garmentsVi';

const CareIconSvg: React.FC<{ id: CareSymbolSpec['id'] }> = ({ id }) => {
  switch (id) {
    case 'wash':
      return (
        <svg viewBox="0 0 24 20" className="h-3.5 w-4 stroke-[#262522]" fill="none" strokeWidth="1.3">
          <path d="M2 5l2.5 11h15L22 5" />
          <path d="M3.2 8.5c2 1.2 4 1.2 5.8 0 1.8-1.2 3.8-1.2 5.8 0 2 1.2 4 1.2 5.8 0" />
          <text x="12" y="14.5" textAnchor="middle" fill="#262522" stroke="none" fontSize="6" fontFamily="monospace">
            30
          </text>
        </svg>
      );
    case 'bleach':
      return (
        <svg viewBox="0 0 24 20" className="h-3.5 w-4 stroke-[#262522]" fill="none" strokeWidth="1.3">
          <polygon points="12,3 21,17 3,17" />
          <line x1="5" y1="4" x2="19" y2="18" />
          <line x1="19" y1="4" x2="5" y2="18" />
        </svg>
      );
    case 'iron':
      return (
        <svg viewBox="0 0 24 20" className="h-3.5 w-4 stroke-[#262522]" fill="none" strokeWidth="1.3">
          <path d="M6 6h9l4 10H4c0-3.5 2-6 6-6h7" />
          <circle cx="11.5" cy="13" r="0.9" fill="#262522" stroke="none" />
        </svg>
      );
    case 'dry':
      return (
        <svg viewBox="0 0 24 20" className="h-3.5 w-4 stroke-[#262522]" fill="none" strokeWidth="1.3">
          <rect x="4" y="3" width="16" height="14" />
          <line x1="8" y1="6" x2="8" y2="14" />
          <line x1="12" y1="6" x2="12" y2="14" />
          <line x1="4.5" y1="8.5" x2="10" y2="3.5" />
        </svg>
      );
    case 'tumble':
      return (
        <svg viewBox="0 0 24 20" className="h-3.5 w-4 stroke-[#262522]" fill="none" strokeWidth="1.3">
          <rect x="4" y="3" width="16" height="14" />
          <circle cx="12" cy="10" r="4.5" />
          <line x1="4" y1="3" x2="20" y2="17" />
          <line x1="20" y1="3" x2="4" y2="17" />
        </svg>
      );
  }
};

interface FabricEditorialProps {
  program: FabricSwatchProgram;
  garments: GarmentItem[];
  navMap: CatalogueNavigationMap;
  fabricColorImages: Record<string, string>;
  isWorkbench: boolean;
  isMobileDisplay: boolean;
  canInteract: boolean;
  onGoToPage: (pageIndex: number) => void;
  onInspectFabric?: (program: FabricSwatchProgram, colorName?: string) => void;
}

export const FabricEditorialVersoBody: React.FC<FabricEditorialProps> = ({
  program,
  garments,
  fabricColorImages,
  isWorkbench,
  isMobileDisplay,
  canInteract,
  onInspectFabric,
}) => {
  const { lang } = useLanguage();
  const isVi = lang === 'vi';
  const displayMediaUrl = useDisplayMediaUrl();
  const uid = useId().replace(/:/g, '');
  const clipId = `drape-mask-${uid}`;

  const heroImage = getPreferredFactoryFabricImage(program.fabricCode, fabricColorImages);
  const rawHeroUrl = heroImage
    ? displayMediaUrl(heroImage.imageUrl)
    : '';
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  useEffect(() => {
    setHeroImgFailed(false);
  }, [rawHeroUrl]);

  const hasHeroImg = Boolean(rawHeroUrl && !heroImgFailed);
  const isLegacyFloating = isLegacyFloatingSwatchProgram(program.fabricCode);
  const baseScale = heroImage
    ? getSwatchDisplayScale(program.fabricCode, heroImage.imageUrl)
    : 1;

  const linkedProducts = program.linkedIndices.flatMap((styleIndex) => {
    const garment = garments.find((item) => item.index === styleIndex);
    return garment ? [garment] : [];
  });
  const programGenders = Array.from(
    new Set(linkedProducts.map((g) => translateGender(g.gender, lang)))
  ).join(' / ');
  const fabricFamilyName = isVi
    ? translateFabricFamilyName(program.fabricCode, 'vi')
    : getFabricFamilyName(program.fabricCode);

  const compositionIsIncomplete = hasIncompleteFabricComposition(program.dataFlags);
  const rawComposition = compositionIsIncomplete
    ? isWorkbench
      ? program.composition || (isVi ? 'Chưa niêm yết' : 'Not listed')
      : isVi
        ? 'Thành phần chuẩn nhà máy đã lưu hồ sơ'
        : 'Mill blend on file'
    : getBuyerVisibleValue(program.composition) ||
      program.composition ||
      (isVi ? 'Chưa niêm yết' : 'Not listed');
  const composition = translateComposition(rawComposition, lang);
  const weight = getBuyerVisibleValue(program.weightGsm) || program.weightGsm || '—';
  const width = getBuyerVisibleValue(program.fabricWidth) || program.fabricWidth || '—';

  const rawStretchProfile = deriveStretchProfile(
    program.fabricCode,
    rawComposition,
    program.stretchFeelNote
  );
  const stretchProfileText = translateStretchProfile(
    rawStretchProfile.label,
    rawStretchProfile.axisNote,
    lang
  );
  const stretchProfile = {
    ...rawStretchProfile,
    ...stretchProfileText,
  };
  const buyerFeelNote = getBuyerVisibleValue(program.stretchFeelNote) || program.stretchFeelNote;
  const firstLinkedGarment = linkedProducts[0];
  const viLinkedFeel =
    isVi && firstLinkedGarment
      ? getLocalizedGarmentCopy(firstLinkedGarment, 'vi').stretchFeelNote
      : '';
  const tactileOneLiner = isVi
    ? viLinkedFeel ||
      translateTactileFallback(rawComposition, rawStretchProfile.label, 'vi') ||
      deriveTactileOneLiner(buyerFeelNote, rawComposition, rawStretchProfile.label)
    : deriveTactileOneLiner(buyerFeelNote, rawComposition, rawStretchProfile.label);
  const handfeelTag = translateHandfeelTag(
    deriveHandfeelTag(program.fabricCode, rawComposition, program.stretchFeelNote),
    lang
  );
  const careList = deriveCareInstructions(rawComposition, weight).map((spec) =>
    translateCareSpec(spec, lang)
  );
  const isLongCode = program.fabricCode.length > 14;

  return (
    <div
      className={`flex min-h-0 flex-1 flex-col justify-between gap-2.5 bg-[#F7F6F2] font-mono text-[#171614] ${
        isMobileDisplay ? 'p-2' : 'p-3'
      }`}
    >
      {/* 1. Editorial Serif Display Header */}
      <header className="shrink-0 border-b border-[#DCDAD2] pb-2">
        <div className="flex min-w-0 items-baseline justify-between gap-2">
          <span className="min-w-0 truncate whitespace-nowrap text-[clamp(9.5px,1.6vw,10.5px)] uppercase tracking-[0.14em] text-[#45423C]">
            {isVi ? 'MẪU VẢI THỰC TẾ' : 'TEXTILE SPECIMEN'} · {fabricFamilyName}
          </span>
          {programGenders && (
            <span className="shrink-0 whitespace-nowrap text-[clamp(9.5px,1.6vw,10.5px)] uppercase tracking-[0.12em] text-[#45423C]">
              {programGenders}
            </span>
          )}
        </div>
        <div className="mt-1 flex min-w-0 items-baseline justify-between gap-3">
          <h2
            title={program.fabricCode}
            className={`min-w-0 truncate whitespace-nowrap font-serif font-normal leading-[1.06] tracking-tight text-[#111110] ${
              isLongCode
                ? 'text-[clamp(1.375rem,3.8vw,1.875rem)]'
                : 'text-[clamp(1.75rem,4.8vw,2.375rem)]'
            }`}
          >
            {program.fabricCode}
          </h2>
          <span className="shrink-0 whitespace-nowrap text-[clamp(10px,1.6vw,11px)] font-medium uppercase tracking-[0.1em] text-[#2B2926] tabular-nums">
            {program.colorCount} {isVi ? 'MÀU' : 'SHADES'}
          </span>
        </div>
      </header>

      {/* 2. Dominant Swatch Specimen Grid (Zero filters/gradients/overlays on photos) */}
      <div className="grid min-h-0 flex-1 grid-cols-[1.58fr_1fr] gap-2.5">
        {/* Large Oversized Macro Swatch */}
        <div className="flex min-h-0 flex-col">
          <div
            role={canInteract && hasHeroImg && onInspectFabric ? 'button' : undefined}
            tabIndex={canInteract && hasHeroImg && onInspectFabric ? 0 : undefined}
            aria-label={
              canInteract && hasHeroImg && onInspectFabric
                ? isVi
                  ? `Soi kính lúp thớ vải ${program.fabricCode}`
                  : `Inspect ${program.fabricCode} weave with magnifier`
                : undefined
            }
            onClick={
              canInteract && hasHeroImg && onInspectFabric
                ? () => onInspectFabric(program, heroImage?.colorName)
                : undefined
            }
            onKeyDown={
              canInteract && hasHeroImg && onInspectFabric
                ? (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onInspectFabric(program, heroImage?.colorName);
                    }
                  }
                : undefined
            }
            className={`group relative min-h-0 flex-1 overflow-hidden border border-[#DCDAD2] bg-[#F1F0EC] ${
              canInteract && hasHeroImg && onInspectFabric ? 'cursor-zoom-in' : ''
            }`}
          >
            {hasHeroImg ? (
              <CataloguePhoto
                src={rawHeroUrl}
                fullSrc={heroImage?.imageUrl}
                alt={`${program.fabricCode} unretouched macro swatch`}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="h-full w-full object-cover"
                style={
                  baseScale > 1
                    ? { transform: `scale(${baseScale})`, transformOrigin: 'center center' }
                    : undefined
                }
              />
            ) : (
              <div
                role="img"
                aria-label={`${program.fabricCode} woven texture pattern`}
                className="fabric-weave-fallback h-full w-full"
              />
            )}
            {canInteract && hasHeroImg && onInspectFabric && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-2 top-2 inline-flex items-center gap-1 border border-white/60 bg-[#171614]/75 px-1.5 py-0.5 font-mono text-[8.5px] uppercase tracking-wider text-[#F7F6F2] opacity-0 transition-opacity group-hover:opacity-100"
              >
                <Search className="h-2.5 w-2.5" />
                {isVi ? 'Soi vải' : 'Inspect'}
              </span>
            )}
          </div>
          <div className="mt-1 flex min-w-0 shrink-0 items-baseline justify-between gap-2 text-[clamp(9px,1.5vw,10px)] uppercase tracking-[0.08em] text-[#3B3935]">
            <span className="min-w-0 truncate whitespace-nowrap">
              {isVi ? 'CẬN THỚ VẢI' : 'MACRO SWATCH'} ·{' '}
              {heroImage?.colorName ? translateColorName(heroImage.colorName, lang) : isVi ? 'MÀU CHỦ ĐẠO' : 'PRIMARY'}
            </span>
            <span className="shrink-0 whitespace-nowrap">
              {isVi ? 'ẢNH NGUYÊN BẢN' : 'UNRETOUCHED'}
            </span>
          </div>
        </div>

        {/* Right Column: 1:1 Actual Size + Masked Drape Silhouette */}
        <div className="flex min-h-0 flex-col gap-2.5">
          {/* 1:1 Crop with External 1 cm Scale Ruler */}
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 overflow-hidden border border-[#DCDAD2] bg-[#F1F0EC]">
              {hasHeroImg ? (
                <CataloguePhoto
                  src={rawHeroUrl}
                  fullSrc={heroImage?.imageUrl}
                  alt={`${program.fabricCode} 1:1 weave grain`}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="h-full w-full object-cover"
                  style={{
                    transform: `scale(${isLegacyFloating ? 2.6 : 2.15})`,
                    transformOrigin: 'center center',
                  }}
                />
              ) : (
                <div
                  role="img"
                  aria-label={`${program.fabricCode} 1:1 weave pattern`}
                  className="fabric-weave-fallback h-full w-full"
                />
              )}
            </div>
            {/* Architectural 1 cm Scale Ruler Bar (Outside photo) */}
            <div className="mt-1 shrink-0">
              <div className="flex h-2 items-end justify-between border-b border-[#2B2926] px-0.5">
                <span className="h-2 w-px bg-[#2B2926]" />
                <span className="h-1 w-px bg-[#6B6861]" />
                <span className="h-1.5 w-px bg-[#2B2926]" />
                <span className="h-1 w-px bg-[#6B6861]" />
                <span className="h-2 w-px bg-[#2B2926]" />
              </div>
              <div className="mt-0.5 flex items-baseline justify-between text-[clamp(8.5px,1.4vw,9.5px)] font-medium tracking-[0.04em] text-[#2B2926] tabular-nums">
                <span>0</span>
                <span>0.5</span>
                <span>1 CM · 1:1*</span>
              </div>
            </div>
          </div>

          {/* Draped / Folded Mask Shape Only (No fake lighting, shadows, or overlays) */}
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden border border-[#E5E3DC] bg-[#F3F2EE]">
              {hasHeroImg ? (
                <div className="flex h-full w-full items-center justify-center p-1">
                  <svg
                    viewBox="0 0 220 140"
                    className="h-full w-full"
                    role="img"
                    aria-label={`${program.fabricCode} folded mask silhouette`}
                  >
                    <defs>
                      <clipPath id={clipId}>
                        <path d="M18,22 C65,8 112,34 156,18 C184,8 202,18 208,34 L194,118 C154,132 114,102 68,120 C42,130 22,122 12,106 Z" />
                      </clipPath>
                    </defs>
                    <image
                      href={rawHeroUrl}
                      x="0"
                      y="0"
                      width="220"
                      height="140"
                      preserveAspectRatio="xMidYMid slice"
                      clipPath={`url(#${clipId})`}
                    />
                    <path
                      d="M18,22 C65,8 112,34 156,18 C184,8 202,18 208,34 L194,118 C154,132 114,102 68,120 C42,130 22,122 12,106 Z"
                      fill="none"
                      stroke="#CFCCC2"
                      strokeWidth="0.9"
                    />
                  </svg>
                </div>
              ) : (
                <div
                  role="img"
                  aria-label={`${program.fabricCode} fold weave pattern`}
                  className="fabric-weave-fallback h-full w-full"
                />
              )}
            </div>
            <div className="mt-1 flex shrink-0 items-baseline justify-between text-[clamp(9px,1.5vw,10px)] uppercase tracking-[0.06em] text-[#3B3935]">
              <span>{isVi ? 'NẾP RỦ VẢI' : 'FOLD MASK'}</span>
              <span>{isVi ? 'NGUYÊN MẪU' : 'NO RETOUCH'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Tactile Cues: 1-Line Handfeel + Stretch Indicator + Care Icon Row */}
      <section className="shrink-0 border-t border-[#DCDAD2] pt-2">
        <p className="font-serif text-[clamp(14.5px,2.3vw,16px)] italic leading-[1.32] text-[#111110]">
          &ldquo;{tactileOneLiner}&rdquo;
        </p>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-y border-[#E6E4DC] py-1.5">
          {/* Stretch Indicator */}
          <div className="flex min-w-0 items-center gap-2">
            <div aria-hidden="true" className="flex shrink-0 items-center gap-0.5">
              {[1, 2, 3, 4].map((step) => (
                <span
                  key={step}
                  className={`h-2.5 w-2.5 ${
                    step <= stretchProfile.level
                      ? 'bg-[#1D1C1A]'
                      : 'border border-[#CBC8BE] bg-transparent'
                  }`}
                />
              ))}
            </div>
            <span className="whitespace-nowrap text-[clamp(9.5px,1.6vw,10.5px)] font-semibold uppercase tracking-[0.08em] text-[#111110]">
              {stretchProfile.label}
            </span>
            <span className="truncate whitespace-nowrap text-[clamp(9px,1.5vw,10px)] text-[#45423C]">
              · {stretchProfile.axisNote}
            </span>
          </div>

          {/* Care Icon Row */}
          <div className="flex shrink-0 items-center gap-2.5" aria-label="Care instructions">
            {careList.map((care) => (
              <div
                key={care.id}
                title={care.detail}
                className="flex flex-col items-center leading-none"
              >
                <CareIconSvg id={care.id} />
                <span className="mt-0.5 whitespace-nowrap text-[clamp(8px,1.3vw,9px)] font-medium uppercase tracking-[0.03em] text-[#3B3935]">
                  {care.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Quiet Subordinate Mill Specs Grid */}
      <dl className="grid shrink-0 grid-cols-12 gap-x-3 gap-y-1.5 text-[clamp(10px,1.6vw,11px)]">
        <div className="col-span-5">
          <dt className="text-[clamp(8.5px,1.4vw,9.5px)] uppercase tracking-[0.1em] text-[#55524B]">
            {isVi ? 'Thành phần' : 'Content'}
          </dt>
          <dd className="mt-0.5 text-[clamp(10.5px,1.7vw,11.5px)] font-medium leading-snug text-[#111110]">
            {composition}
          </dd>
        </div>
        <div className="col-span-2">
          <dt className="text-[clamp(8.5px,1.4vw,9.5px)] uppercase tracking-[0.1em] text-[#55524B]">
            {isVi ? 'Định lượng' : 'Weight'}
          </dt>
          <dd className="mt-0.5 text-[clamp(10.5px,1.7vw,11.5px)] font-medium leading-snug text-[#111110] tabular-nums">
            {weight}
          </dd>
        </div>
        <div className="col-span-2">
          <dt className="text-[clamp(8.5px,1.4vw,9.5px)] uppercase tracking-[0.1em] text-[#55524B]">
            {isVi ? 'Khổ vải' : 'Width'}
          </dt>
          <dd className="mt-0.5 text-[clamp(10.5px,1.7vw,11.5px)] font-medium leading-snug text-[#111110] tabular-nums">
            {width}
          </dd>
        </div>
        <div className="col-span-3">
          <dt className="text-[clamp(8.5px,1.4vw,9.5px)] uppercase tracking-[0.1em] text-[#55524B]">
            {isVi ? 'Cảm giác tay' : 'Handfeel'}
          </dt>
          <dd className="mt-0.5 text-[clamp(10px,1.6vw,11px)] font-medium leading-snug text-[#111110]">
            {handfeelTag}
          </dd>
        </div>
      </dl>

      {/* 5. Assumption / Measurement Transparency Line */}
      <p className="shrink-0 border-t border-[#E6E4DC] pt-1 text-[clamp(8.5px,1.4vw,9.5px)] leading-snug text-[#45423C]">
        {isVi
          ? '*Thước 1 cm mang tính minh họa tỷ lệ sợi. Mã màu Hex đo trực tiếp từ tệp mẫu vải thực tế.'
          : '*1 cm scale uncalibrated (no DPI in scan EXIF). Hex values measured directly from swatch files.'}
        {isLegacyFloating
          ? isVi
            ? ' PQ 4 CHIEU dùng ảnh mẫu dệt studio (đang bổ sung bản quét phẳng).'
            : ' PQ 4 CHIEU uses legacy studio cloth render (flat scan pending).'
          : ''}
      </p>
    </div>
  );
};

export const FabricEditorialRectoBody: React.FC<FabricEditorialProps> = ({
  program,
  garments,
  navMap,
  fabricColorImages,
  isWorkbench,
  isMobileDisplay,
  canInteract,
  onGoToPage,
  onInspectFabric,
}) => {
  const { lang } = useLanguage();
  const displayMediaUrl = useDisplayMediaUrl();
  const isVi = lang === 'vi';
  const shadeCount = program.factoryColors.length;
  const [brokenKeys, setBrokenKeys] = useState<Record<string, boolean>>({});
  useEffect(() => {
    setBrokenKeys({});
  }, [program.fabricCode, fabricColorImages]);

  const linkedProducts = program.linkedIndices.flatMap((styleIndex, idx) => {
    const garment = garments.find((item) => item.index === styleIndex);
    return garment ? [{ garment, sku: program.linkedSkus[idx] ?? garment.sku }] : [];
  });

  const isThreeCol = shadeCount === 9;
  const gridColsClass = shadeCount <= 2 ? 'grid-cols-1' : isThreeCol ? 'grid-cols-3' : 'grid-cols-2';
  const hasOddLastCard = !isThreeCol && shadeCount >= 3 && shadeCount % 2 === 1;
  const compactTile = shadeCount >= 7;
  const isDenseLinks = linkedProducts.length > 4;

  return (
    <div
      className={`flex min-h-0 flex-1 flex-col justify-between gap-2 bg-[#F7F6F2] font-mono text-[#171614] ${
        isMobileDisplay ? 'p-2' : 'p-3'
      }`}
    >
      {/* 1. Recto Header */}
      <header className="shrink-0 flex min-w-0 items-baseline justify-between gap-3 border-b border-[#DCDAD2] pb-1.5">
        <div className="min-w-0 flex-1">
          <span className="block truncate whitespace-nowrap text-[clamp(9px,1.5vw,10px)] uppercase tracking-[0.14em] text-[#45423C]">
            {isVi ? 'THANG MÀU & SẮC ĐỘ SỢI ĐO THỰC TẾ' : 'SHADE LADDER & MEASURED YARN TONES'}
          </span>
          <h2
            title={`${program.fabricCode} Palette`}
            className="mt-0.5 truncate whitespace-nowrap font-serif text-[clamp(1.375rem,3.6vw,1.65rem)] font-normal leading-[1.08] tracking-tight text-[#111110]"
          >
            {isVi ? `Bảng Màu ${program.fabricCode}` : `${program.fabricCode} Palette`}
          </h2>
        </div>
        <span className="shrink-0 whitespace-nowrap text-[clamp(9.5px,1.6vw,10.5px)] font-medium uppercase tracking-[0.1em] text-[#2B2926] tabular-nums">
          {shadeCount} {isVi ? 'MÀU' : shadeCount === 1 ? 'SHADE' : 'SHADES'}
        </span>
      </header>

      {/* 2. Aligned Shade Ladder Strip (Instant Side-by-Side Comparison) */}
      <section aria-label="Shade comparison ladder" className="shrink-0">
        <div
          className="grid overflow-hidden border border-[#DCDAD2] bg-[#F1F0EC]"
          style={{ gridTemplateColumns: `repeat(${Math.max(1, shadeCount)}, minmax(0, 1fr))` }}
        >
          {program.factoryColors.map((color, idx) => {
            const imageKey = getFactoryColorImageKey(program.fabricCode, color.colorName);
            const fullUrl = fabricColorImages[imageKey] || color.swatchImageUrl || '';
            const rawUrl = displayMediaUrl(fullUrl);
            const showPhoto = Boolean(rawUrl && !brokenKeys[imageKey]);
            const scale = getSwatchDisplayScale(program.fabricCode, rawUrl);
            const ladderLabel = color.shadeCode?.trim() || getDisplayColorName(color);

            return (
              <button
                key={`ladder-${color.colorName}-${idx}`}
                type="button"
                disabled={!canInteract || !onInspectFabric || !showPhoto}
                onClick={() => onInspectFabric?.(program, color.colorName)}
                title={
                  canInteract && onInspectFabric && showPhoto
                    ? isVi
                      ? `Soi chi tiết ${getDisplayColorName(color)}`
                      : `Inspect ${getDisplayColorName(color)}`
                    : ladderLabel
                }
                className={`flex min-w-0 flex-col border-r border-[#DCDAD2] text-left last:border-r-0 ${
                  canInteract && onInspectFabric && showPhoto
                    ? 'cursor-zoom-in transition-opacity hover:opacity-85'
                    : ''
                }`}
              >
                <div className="h-7 w-full overflow-hidden bg-[#ECEAE4]">
                  {showPhoto ? (
                    <CataloguePhoto
                      src={rawUrl}
                      fullSrc={fullUrl}
                      alt={getDisplayColorName(color)}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenKeys((prev) => (prev[imageKey] ? prev : { ...prev, [imageKey]: true }))
                      }
                      className="h-full w-full object-cover"
                      style={
                        scale > 1
                          ? { transform: `scale(${scale})`, transformOrigin: 'center center' }
                          : undefined
                      }
                    />
                  ) : (
                    <div
                      role="img"
                      aria-label={`${getDisplayColorName(color)} weave placeholder`}
                      className="fabric-weave-fallback h-full w-full"
                    />
                  )}
                </div>
                <span
                  title={ladderLabel}
                  className={`block w-full truncate whitespace-nowrap border-t border-[#DCDAD2] bg-[#FAFAF7] px-0.5 py-1 text-center font-medium leading-[1.2] uppercase tracking-[0.02em] text-[#1D1C1A] ${
                    shadeCount >= 8 ? 'text-[7.5px]' : 'text-[clamp(8px,1.3vw,9px)]'
                  }`}
                >
                  {ladderLabel}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Measured Colour Blocks Per Shade */}
      <section className={`grid min-h-0 flex-1 gap-1.5 ${gridColsClass} auto-rows-fr`}>
        {program.factoryColors.map((color: FactoryFabricColor, idx: number) => {
          const imageKey = getFactoryColorImageKey(program.fabricCode, color.colorName);
          const fullUrl = fabricColorImages[imageKey] || color.swatchImageUrl || '';
          const rawUrl = displayMediaUrl(fullUrl);
          const showPhoto = Boolean(rawUrl && !brokenKeys[imageKey]);
          const measured = getMeasuredSwatchColor(program.fabricCode, color.colorName);
          const avgHex = measured?.avgHex ?? getColorSwatchHex(color.colorName) ?? '#B8B6B0';
          const yarnDark = measured?.yarnDarkHex ?? avgHex;
          const yarnLight = measured?.yarnLightHex ?? avgHex;
          const rawPantoneLabel = formatPantoneOrPending(color);
          const pantoneLabel =
            isVi && rawPantoneLabel === 'TCX pending' ? 'Đang cập nhật TCX' : rawPantoneLabel;
          const localizedColorName = translateColorName(getDisplayColorName(color), lang);
          const scale = getSwatchDisplayScale(program.fabricCode, rawUrl);

          return (
            <article
              key={`${program.fabricCode}-${color.colorName}-${idx}`}
              onClick={
                canInteract && onInspectFabric && showPhoto
                  ? () => onInspectFabric(program, color.colorName)
                  : undefined
              }
              role={canInteract && onInspectFabric && showPhoto ? 'button' : undefined}
              tabIndex={canInteract && onInspectFabric && showPhoto ? 0 : undefined}
              onKeyDown={
                canInteract && onInspectFabric && showPhoto
                  ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onInspectFabric(program, color.colorName);
                      }
                    }
                  : undefined
              }
              aria-label={
                canInteract && onInspectFabric && showPhoto
                  ? isVi
                    ? `Soi chi tiết ${localizedColorName} · ${program.fabricCode}`
                    : `Inspect ${localizedColorName} · ${program.fabricCode}`
                  : undefined
              }
              className={`group flex min-h-0 min-w-0 overflow-hidden border border-[#DCDAD2] bg-[#FAFAF7] transition-colors ${
                canInteract && onInspectFabric && showPhoto
                  ? 'cursor-zoom-in hover:border-[#171614]'
                  : ''
              } ${hasOddLastCard && idx === shadeCount - 1 ? 'col-span-2' : ''}`}
            >
              {/* Unretouched Cropped Swatch Strip */}
              <div
                className={`relative shrink-0 overflow-hidden border-r border-[#E4E2DA] bg-[#F1F0EC] ${
                  isThreeCol ? 'w-10' : compactTile ? 'w-12' : shadeCount <= 2 ? 'w-32' : 'w-16'
                }`}
              >
                {showPhoto ? (
                  <CataloguePhoto
                    src={rawUrl}
                    fullSrc={fullUrl}
                    alt={`${program.fabricCode} ${localizedColorName}`}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setBrokenKeys((prev) => (prev[imageKey] ? prev : { ...prev, [imageKey]: true }))
                    }
                    className="h-full w-full object-cover"
                    style={
                      scale > 1
                        ? { transform: `scale(${scale})`, transformOrigin: 'center center' }
                        : undefined
                    }
                  />
                ) : (
                  <div
                    role="img"
                    aria-label={`${program.fabricCode} ${localizedColorName}`}
                    className="fabric-weave-fallback h-full w-full"
                  />
                )}
              </div>

              {/* Typography & Measured Color Readout */}
              <div
                className={`flex min-w-0 flex-1 flex-col justify-between ${
                  compactTile ? 'px-2 py-1' : 'px-2.5 py-1.5'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex min-w-0 items-baseline justify-between gap-1">
                    <h3
                      title={localizedColorName}
                      className={`min-w-0 flex-1 truncate whitespace-nowrap font-serif font-normal leading-[1.15] text-[#111110] ${
                        isThreeCol
                          ? 'text-[13px]'
                          : compactTile
                            ? 'text-[14px]'
                            : shadeCount <= 2
                              ? 'text-[clamp(19px,3.2vw,22px)]'
                              : 'text-[clamp(16px,2.7vw,18px)]'
                      }`}
                    >
                      {localizedColorName}
                    </h3>
                    {color.shadeCode && (
                      <span className="shrink-0 whitespace-nowrap text-[8px] font-medium uppercase tracking-[0.03em] text-[#45423C]">
                        {color.shadeCode}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate whitespace-nowrap text-[8px] uppercase tracking-[0.03em] text-[#45423C]">
                    {pantoneLabel}
                  </p>
                </div>

                {/* Measured Avg Hex + 2 Supporting Yarn Tones */}
                <div
                  className={`mt-1 space-y-0.5 border-t border-[#ECEAE2] pt-1 tabular-nums ${
                    isThreeCol ? 'text-[8px] tracking-[-0.01em]' : 'text-[clamp(8.5px,1.4vw,9.5px)]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-1.5 font-medium text-[#171614]">
                    <span
                      aria-hidden="true"
                      className="inline-block h-2.5 w-2.5 shrink-0 border border-black/15"
                      style={{ backgroundColor: avgHex }}
                    />
                    <span className="truncate whitespace-nowrap">
                      {isVi ? 'MÃ HEX' : 'AVG'} {avgHex}
                    </span>
                  </div>
                  <div className="flex min-w-0 items-center gap-1 text-[#3B3935]">
                    <span
                      aria-hidden="true"
                      className="inline-block h-2.5 w-2.5 shrink-0 border border-black/15"
                      style={{ backgroundColor: yarnDark }}
                    />
                    <span
                      aria-hidden="true"
                      className="inline-block h-2.5 w-2.5 shrink-0 border border-black/15"
                      style={{ backgroundColor: yarnLight }}
                    />
                    <span className="truncate whitespace-nowrap">
                      {yarnDark} / {yarnLight}
                    </span>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      {/* 4. Used By — Cross-Links with Small Studio Hero Thumbnails */}
      <section className="shrink-0 border-t border-[#DCDAD2] pt-2">
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <h3 className="truncate whitespace-nowrap text-[clamp(9.5px,1.5vw,10px)] font-semibold uppercase tracking-[0.12em] text-[#171614]">
            {isVi ? 'MẪU THIẾT KẾ SỬ DỤNG CHẤT LIỆU NÀY' : 'SEE STYLES IN THIS FABRIC'}
          </h3>
          <span className="shrink-0 whitespace-nowrap text-[clamp(9px,1.4vw,9.5px)] font-medium text-[#3B3935] tabular-nums">
            {linkedProducts.length} {isVi ? 'MẪU' : linkedProducts.length === 1 ? 'STYLE' : 'STYLES'}
          </span>
        </div>

        <div
          className={`grid gap-1.5 ${
            linkedProducts.length <= 4 ? 'grid-cols-2' : 'grid-cols-3'
          }`}
        >
          {linkedProducts.map(({ garment, sku }) => {
            const targetPage =
              navMap.garmentPageById.get(garment.id) ?? navMap.productOffset;
            const thumbUrl = displayMediaUrl(
              garment.media.hero.url || garment.media.hero.fallbackUrl || '',
              'small'
            );
            const locTitle = getLocalizedGarmentCopy(garment, lang).title;
            const titleText = !isWorkbench
              ? displayBuyerProductTitle(locTitle)
              : locTitle;
            const folioCode = `P.${String(targetPage + 1).padStart(2, '0')}`;

            const inner = (
              <div className="flex min-w-0 items-center gap-1.5 border border-[#DFDDD5] bg-[#FAFAF7] p-1 transition-colors group-hover:border-[#171614]">
                <div
                  className={`shrink-0 overflow-hidden bg-[#ECEAE4] ${
                    isDenseLinks ? 'h-8 w-6' : 'h-10 w-8'
                  }`}
                >
                  {thumbUrl ? (
                    <CataloguePhoto
                      src={thumbUrl}
                      alt={titleText}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[8px] text-[#55524B]">
                      {String(garment.index).padStart(2, '0')}
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1 text-left leading-tight">
                  <div className="flex min-w-0 items-baseline justify-between gap-1">
                    <span className="min-w-0 truncate whitespace-nowrap text-[clamp(9px,1.4vw,9.5px)] font-semibold text-[#111110]">
                      {sku}
                    </span>
                    <span className="shrink-0 whitespace-nowrap text-[clamp(8.5px,1.4vw,9px)] font-medium text-[#2B2926] tabular-nums group-hover:text-[#111110]">
                      {folioCode} →
                    </span>
                  </div>
                  <p className="mt-0.5 truncate whitespace-nowrap font-serif text-[clamp(11px,1.8vw,12px)] italic text-[#2B2926]">
                    {titleText}
                  </p>
                </div>
              </div>
            );

            return canInteract ? (
              <button
                key={garment.id}
                type="button"
                onClick={() => onGoToPage(targetPage)}
                className="group min-w-0 text-left cursor-pointer"
              >
                {inner}
              </button>
            ) : (
              <div key={garment.id} className="min-w-0 text-left">
                {inner}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
