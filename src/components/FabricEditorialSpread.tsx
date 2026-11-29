import React, { useId } from 'react';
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
import { resolveMobileDisplayUrl } from '../utils/mobileMedia';
import {
  displayBuyerProductTitle,
  getBuyerVisibleValue,
  hasIncompleteFabricComposition,
} from '../utils/productDisplay';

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
}

export const FabricEditorialVersoBody: React.FC<FabricEditorialProps> = ({
  program,
  garments,
  fabricColorImages,
  isWorkbench,
  isMobileDisplay,
}) => {
  const uid = useId().replace(/:/g, '');
  const clipId = `drape-mask-${uid}`;

  const heroImage = getPreferredFactoryFabricImage(program.fabricCode, fabricColorImages);
  const rawHeroUrl = heroImage
    ? resolveMobileDisplayUrl(heroImage.imageUrl, isMobileDisplay)
    : '';
  const isLegacyFloating = isLegacyFloatingSwatchProgram(program.fabricCode);
  const baseScale = heroImage
    ? getSwatchDisplayScale(program.fabricCode, heroImage.imageUrl)
    : 1;

  const linkedProducts = program.linkedIndices.flatMap((styleIndex) => {
    const garment = garments.find((item) => item.index === styleIndex);
    return garment ? [garment] : [];
  });
  const programGenders = Array.from(new Set(linkedProducts.map((g) => g.gender))).join(' / ');
  const fabricFamilyName = getFabricFamilyName(program.fabricCode);

  const compositionIsIncomplete = hasIncompleteFabricComposition(program.dataFlags);
  const composition = compositionIsIncomplete
    ? isWorkbench
      ? program.composition || 'Not listed'
      : 'Mill blend on file'
    : getBuyerVisibleValue(program.composition) || program.composition || 'Not listed';
  const weight = getBuyerVisibleValue(program.weightGsm) || program.weightGsm || '—';
  const width = getBuyerVisibleValue(program.fabricWidth) || program.fabricWidth || '—';

  const stretchProfile = deriveStretchProfile(
    program.fabricCode,
    composition,
    program.stretchFeelNote
  );
  const tactileOneLiner = deriveTactileOneLiner(
    getBuyerVisibleValue(program.stretchFeelNote) || program.stretchFeelNote,
    composition,
    stretchProfile.label
  );
  const handfeelTag = deriveHandfeelTag(
    program.fabricCode,
    composition,
    program.stretchFeelNote
  );
  const careList = deriveCareInstructions(composition, weight);
  const isLongCode = program.fabricCode.length > 14;

  return (
    <div
      className={`flex min-h-0 flex-1 flex-col justify-between gap-2.5 bg-[#F7F6F2] font-mono text-[#171614] ${
        isMobileDisplay ? 'p-2' : 'p-3'
      }`}
    >
      {/* 1. Editorial Serif Display Header */}
      <header className="shrink-0 border-b border-[#DCDAD2] pb-2">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[10px] uppercase tracking-[0.14em] text-[#45423C]">
            TEXTILE SPECIMEN · {fabricFamilyName}
          </span>
          {programGenders && (
            <span className="shrink-0 text-[10px] uppercase tracking-[0.12em] text-[#45423C]">
              {programGenders}
            </span>
          )}
        </div>
        <div className="mt-1 flex items-baseline justify-between gap-3">
          <h2
            className={`font-serif font-normal leading-[0.96] tracking-tight text-[#111110] ${
              isLongCode ? 'text-[28px]' : 'text-[38px]'
            }`}
          >
            {program.fabricCode}
          </h2>
          <span className="shrink-0 text-[10.5px] font-medium uppercase tracking-[0.1em] text-[#2B2926] tabular-nums">
            {program.colorCount} SHADES
          </span>
        </div>
      </header>

      {/* 2. Dominant Swatch Specimen Grid (Zero filters/gradients/overlays on photos) */}
      <div className="grid min-h-0 flex-1 grid-cols-[1.58fr_1fr] gap-2.5">
        {/* Large Oversized Macro Swatch */}
        <div className="flex min-h-0 flex-col">
          <div className="relative min-h-0 flex-1 overflow-hidden border border-[#DCDAD2] bg-[#F1F0EC]">
            {rawHeroUrl ? (
              <img
                src={rawHeroUrl}
                alt={`${program.fabricCode} unretouched macro swatch`}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
                style={
                  baseScale > 1
                    ? { transform: `scale(${baseScale})`, transformOrigin: 'center center' }
                    : undefined
                }
              />
            ) : (
              <div className="flex h-full items-center justify-center p-4 text-center font-serif text-xl text-[#5B5852]">
                {program.fabricCode}
              </div>
            )}
          </div>
          <div className="mt-1 flex shrink-0 items-baseline justify-between gap-2 text-[9px] uppercase tracking-[0.08em] text-[#3B3935]">
            <span className="truncate">MACRO SWATCH · {heroImage?.colorName ?? 'PRIMARY'}</span>
            <span className="shrink-0">UNRETOUCHED</span>
          </div>
        </div>

        {/* Right Column: 1:1 Actual Size + Masked Drape Silhouette */}
        <div className="flex min-h-0 flex-col gap-2.5">
          {/* 1:1 Crop with External 1 cm Scale Ruler */}
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 overflow-hidden border border-[#DCDAD2] bg-[#F1F0EC]">
              {rawHeroUrl ? (
                <img
                  src={rawHeroUrl}
                  alt={`${program.fabricCode} 1:1 weave grain`}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                  style={{
                    transform: `scale(${isLegacyFloating ? 2.6 : 2.15})`,
                    transformOrigin: 'center center',
                  }}
                />
              ) : (
                <div className="flex h-full items-center justify-center text-[9.5px] text-[#5B5852]">
                  1:1 crop pending
                </div>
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
              <div className="mt-0.5 flex items-baseline justify-between text-[9px] font-medium tracking-[0.04em] text-[#2B2926] tabular-nums">
                <span>0</span>
                <span>0.5</span>
                <span>1 CM · 1:1*</span>
              </div>
            </div>
          </div>

          {/* Draped / Folded Mask Shape Only (No fake lighting, shadows, or overlays) */}
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden border border-[#E5E3DC] bg-[#F3F2EE] p-1">
              {rawHeroUrl ? (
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
              ) : (
                <span className="text-[8px] text-[#77746D]">Mask silhouette</span>
              )}
            </div>
            <div className="mt-1 flex shrink-0 items-baseline justify-between text-[9px] uppercase tracking-[0.06em] text-[#3B3935]">
              <span>FOLD MASK</span>
              <span>NO RETOUCH</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Tactile Cues: 1-Line Handfeel + Stretch Indicator + Care Icon Row */}
      <section className="shrink-0 border-t border-[#DCDAD2] pt-2">
        <p className="font-serif text-[15.5px] italic leading-[1.32] text-[#111110]">
          &ldquo;{tactileOneLiner}&rdquo;
        </p>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-y border-[#E6E4DC] py-1.5">
          {/* Stretch Indicator */}
          <div className="flex items-center gap-2">
            <div aria-hidden="true" className="flex items-center gap-0.5">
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
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#111110]">
              {stretchProfile.label}
            </span>
            <span className="text-[9.5px] text-[#45423C]">· {stretchProfile.axisNote}</span>
          </div>

          {/* Care Icon Row */}
          <div className="flex items-center gap-2.5" aria-label="Care instructions">
            {careList.map((care) => (
              <div
                key={care.id}
                title={care.detail}
                className="flex flex-col items-center leading-none"
              >
                <CareIconSvg id={care.id} />
                <span className="mt-0.5 text-[8px] font-medium uppercase tracking-[0.03em] text-[#3B3935]">
                  {care.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Quiet Subordinate Mill Specs Grid */}
      <dl className="grid shrink-0 grid-cols-12 gap-x-3 gap-y-1.5 text-[10px]">
        <div className="col-span-5">
          <dt className="text-[8.5px] uppercase tracking-[0.1em] text-[#55524B]">Content</dt>
          <dd className="mt-0.5 text-[11px] font-medium leading-snug text-[#111110]">{composition}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-[8.5px] uppercase tracking-[0.1em] text-[#55524B]">Weight</dt>
          <dd className="mt-0.5 text-[11px] font-medium leading-snug text-[#111110] tabular-nums">
            {weight}
          </dd>
        </div>
        <div className="col-span-2">
          <dt className="text-[8.5px] uppercase tracking-[0.1em] text-[#55524B]">Width</dt>
          <dd className="mt-0.5 text-[11px] font-medium leading-snug text-[#111110] tabular-nums">
            {width}
          </dd>
        </div>
        <div className="col-span-3">
          <dt className="text-[8.5px] uppercase tracking-[0.1em] text-[#55524B]">Handfeel</dt>
          <dd className="mt-0.5 text-[10.5px] font-medium leading-snug text-[#111110]">
            {handfeelTag}
          </dd>
        </div>
      </dl>

      {/* 5. Assumption / Measurement Transparency Line */}
      <p className="shrink-0 border-t border-[#E6E4DC] pt-1 text-[9px] leading-snug text-[#45423C]">
        *1 cm scale uncalibrated (no DPI in scan EXIF). Hex values measured directly from swatch files.
        {isLegacyFloating ? ' PQ 4 CHIEU uses legacy studio cloth render (flat scan pending).' : ''}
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
}) => {
  const shadeCount = program.factoryColors.length;
  const linkedProducts = program.linkedIndices.flatMap((styleIndex, idx) => {
    const garment = garments.find((item) => item.index === styleIndex);
    return garment ? [{ garment, sku: program.linkedSkus[idx] ?? garment.sku }] : [];
  });

  const gridColsClass = shadeCount <= 2 ? 'grid-cols-1' : 'grid-cols-2';
  const compactTile = shadeCount >= 7;
  const isDenseLinks = linkedProducts.length > 4;

  return (
    <div
      className={`flex min-h-0 flex-1 flex-col justify-between gap-2 bg-[#F7F6F2] font-mono text-[#171614] ${
        isMobileDisplay ? 'p-2' : 'p-3'
      }`}
    >
      {/* 1. Recto Header */}
      <header className="shrink-0 flex items-baseline justify-between gap-3 border-b border-[#DCDAD2] pb-1.5">
        <div className="min-w-0">
          <span className="block text-[9.5px] uppercase tracking-[0.14em] text-[#45423C]">
            SHADE LADDER &amp; MEASURED YARN TONES
          </span>
          <h2 className="mt-0.5 font-serif text-[26px] font-normal leading-none tracking-tight text-[#111110]">
            {program.fabricCode} Palette
          </h2>
        </div>
        <span className="shrink-0 text-[10px] font-medium uppercase tracking-[0.1em] text-[#2B2926] tabular-nums">
          {shadeCount} {shadeCount === 1 ? 'SHADE' : 'SHADES'}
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
            const rawUrl = resolveMobileDisplayUrl(
              fabricColorImages[imageKey] || color.swatchImageUrl || '',
              isMobileDisplay
            );
            const measured = getMeasuredSwatchColor(program.fabricCode, color.colorName);
            const fallbackHex = measured?.avgHex ?? getColorSwatchHex(color.colorName) ?? '#D6D4CC';
            const scale = getSwatchDisplayScale(program.fabricCode, rawUrl);
            const ladderLabel = color.shadeCode?.trim() || getDisplayColorName(color);

            return (
              <div
                key={`ladder-${color.colorName}-${idx}`}
                className="flex min-w-0 flex-col border-r border-[#DCDAD2] last:border-r-0"
              >
                <div className="h-7 w-full overflow-hidden bg-[#ECEAE4]">
                  {rawUrl ? (
                    <img
                      src={rawUrl}
                      alt={getDisplayColorName(color)}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                      style={
                        scale > 1
                          ? { transform: `scale(${scale})`, transformOrigin: 'center center' }
                          : undefined
                      }
                    />
                  ) : (
                    <div className="h-full w-full" style={{ backgroundColor: fallbackHex }} />
                  )}
                </div>
                <span className="flex min-h-[20px] items-center justify-center border-t border-[#DCDAD2] bg-[#FAFAF7] px-0.5 py-0.5 text-center text-[8px] font-medium leading-[1.08] uppercase tracking-[0.02em] text-[#1D1C1A] break-words">
                  {ladderLabel}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Measured Colour Blocks Per Shade */}
      <section className={`grid min-h-0 flex-1 gap-1.5 ${gridColsClass} auto-rows-fr`}>
        {program.factoryColors.map((color: FactoryFabricColor, idx: number) => {
          const imageKey = getFactoryColorImageKey(program.fabricCode, color.colorName);
          const rawUrl = resolveMobileDisplayUrl(
            fabricColorImages[imageKey] || color.swatchImageUrl || '',
            isMobileDisplay
          );
          const measured = getMeasuredSwatchColor(program.fabricCode, color.colorName);
          const avgHex = measured?.avgHex ?? getColorSwatchHex(color.colorName) ?? '#B8B6B0';
          const yarnDark = measured?.yarnDarkHex ?? avgHex;
          const yarnLight = measured?.yarnLightHex ?? avgHex;
          const pantoneLabel = formatPantoneOrPending(color);
          const scale = getSwatchDisplayScale(program.fabricCode, rawUrl);

          return (
            <article
              key={`${program.fabricCode}-${color.colorName}-${idx}`}
              className="flex min-h-0 min-w-0 overflow-hidden border border-[#DCDAD2] bg-[#FAFAF7]"
            >
              {/* Unretouched Cropped Swatch Strip */}
              <div
                className={`shrink-0 overflow-hidden border-r border-[#E4E2DA] bg-[#F1F0EC] ${
                  compactTile ? 'w-12' : shadeCount <= 2 ? 'w-32' : 'w-16'
                }`}
              >
                {rawUrl ? (
                  <img
                    src={rawUrl}
                    alt={`${program.fabricCode} ${getDisplayColorName(color)} swatch`}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                    style={
                      scale > 1
                        ? { transform: `scale(${scale})`, transformOrigin: 'center center' }
                        : undefined
                    }
                  />
                ) : (
                  <div className="h-full w-full" style={{ backgroundColor: avgHex }} />
                )}
              </div>

              {/* Typography & Measured Color Readout (Full shade names without truncation) */}
              <div
                className={`flex min-w-0 flex-1 flex-col justify-between ${
                  compactTile ? 'px-2 py-1' : 'px-2.5 py-1.5'
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-1.5">
                    <h3
                      className={`min-w-0 font-serif font-normal leading-[1.12] text-[#111110] break-words ${
                        compactTile
                          ? 'text-[15px]'
                          : shadeCount <= 2
                            ? 'text-[22px]'
                            : 'text-[17.5px]'
                      }`}
                    >
                      {getDisplayColorName(color)}
                    </h3>
                    {color.shadeCode && (
                      <span className="shrink-0 text-[8.5px] font-medium uppercase tracking-[0.04em] text-[#45423C]">
                        {color.shadeCode}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[9px] uppercase tracking-[0.04em] text-[#45423C]">
                    {pantoneLabel}
                  </p>
                </div>

                {/* Measured Avg Hex + 2 Supporting Yarn Tones */}
                <div className="mt-1 space-y-0.5 border-t border-[#ECEAE2] pt-1 text-[9px] tabular-nums">
                  <div className="flex items-center gap-1.5 font-medium text-[#171614]">
                    <span
                      aria-hidden="true"
                      className="inline-block h-2.5 w-2.5 shrink-0 border border-black/15"
                      style={{ backgroundColor: avgHex }}
                    />
                    <span>AVG {avgHex}</span>
                  </div>
                  <div className="flex items-center gap-1 text-[#3B3935]">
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
                    <span className="whitespace-nowrap">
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
          <h3 className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#171614]">
            SEE STYLES IN THIS FABRIC
          </h3>
          <span className="text-[9px] font-medium text-[#3B3935] tabular-nums">
            {linkedProducts.length} {linkedProducts.length === 1 ? 'STYLE' : 'STYLES'}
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
            const thumbUrl = resolveMobileDisplayUrl(
              garment.media.hero.url || garment.media.hero.fallbackUrl || '',
              isMobileDisplay
            );
            const titleText = !isWorkbench
              ? displayBuyerProductTitle(garment.title)
              : garment.title;
            const folioCode = `P.${String(targetPage + 1).padStart(2, '0')}`;

            const inner = (
              <div className="flex min-w-0 items-center gap-1.5 border border-[#DFDDD5] bg-[#FAFAF7] p-1 transition-colors group-hover:border-[#171614]">
                <div
                  className={`shrink-0 overflow-hidden bg-[#ECEAE4] ${
                    isDenseLinks ? 'h-8 w-6' : 'h-10 w-8'
                  }`}
                >
                  {thumbUrl ? (
                    <img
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
                  <div className="flex items-baseline justify-between gap-1">
                    <span className="truncate text-[9px] font-semibold text-[#111110]">
                      {sku}
                    </span>
                    <span className="shrink-0 text-[8.5px] font-medium text-[#2B2926] tabular-nums group-hover:text-[#111110]">
                      {folioCode} →
                    </span>
                  </div>
                  <p className="mt-0.5 truncate font-serif text-[11.5px] italic text-[#2B2926]">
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
