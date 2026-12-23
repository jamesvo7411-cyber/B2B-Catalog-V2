import React, { useState } from 'react';
import { getColorSwatchHex } from '../data/garments';
import { getFactoryFabricColors, getSwatchDisplayScale } from '../data/factoryFabricColors';
import {
  getMeasuredSwatchColor,
  type MeasuredSwatchColorStats,
} from '../data/measuredSwatchColors';
import { getDenseColorwayColumns } from '../utils/detailGalleryLayout';
import { getBuyerVisibleValue } from '../utils/productDisplay';
import { useLanguage } from '../i18n/LanguageContext';
import { translateColorName } from '../i18n/catalogueVi';

interface ColorSwatchListProps {
  colorways: string[];
  fabricCode?: string;
  compact?: boolean;
  editorial?: boolean;
  dense?: boolean;
  showPendingColorways?: boolean;
}

export interface SwatchChipProps {
  fabricCode?: string;
  swatchImageUrl?: string;
  measured?: MeasuredSwatchColorStats;
  fallbackHex: string | null;
  showPendingHatch?: boolean;
  className?: string;
}

function getRgbDistance(hexA: string, hexB: string): number {
  const parse = (h: string): [number, number, number] | null => {
    const clean = h.replace('#', '');
    if (clean.length !== 6) return null;
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? null : [r, g, b];
  };
  const a = parse(hexA);
  const b = parse(hexB);
  if (!a || !b) return 0;
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

export const SwatchChip: React.FC<SwatchChipProps> = ({
  fabricCode,
  swatchImageUrl,
  measured,
  fallbackHex,
  showPendingHatch = false,
  className = 'h-3.5 w-5',
}) => {
  const [imgBroken, setImgBroken] = useState(false);
  const scale =
    fabricCode && swatchImageUrl ? getSwatchDisplayScale(fabricCode, swatchImageUrl) : 1;
  const isFlatMacroScan = Boolean(swatchImageUrl && scale === 1);
  const showPhoto = Boolean(swatchImageUrl && !imgBroken);
  const hasVisibleYarnMix = Boolean(
    measured && getRgbDistance(measured.yarnDarkHex, measured.yarnLightHex) >= 22
  );

  // Use measured sRGB averages/yarn splits only for flat macro scans so shadowed drapes stay true to hue.
  const fallbackStyle: React.CSSProperties =
    measured && (!swatchImageUrl || isFlatMacroScan)
      ? hasVisibleYarnMix
        ? {
            backgroundImage: `linear-gradient(135deg, ${measured.yarnDarkHex} 0%, ${measured.avgHex} 50%, ${measured.yarnLightHex} 100%)`,
          }
        : { backgroundColor: measured.avgHex }
      : fallbackHex
        ? { backgroundColor: fallbackHex }
        : showPendingHatch
          ? {
              backgroundImage:
                'repeating-linear-gradient(45deg, #F0F0F0, #F0F0F0 3px, #FFFFFF 3px, #FFFFFF 6px)',
            }
          : { backgroundColor: '#E8E6E0' };

  return (
    <span
      aria-hidden="true"
      className={`relative block shrink-0 overflow-hidden border border-black/15 ${className}`}
      style={fallbackStyle}
    >
      {showPhoto && (
        <img
          src={swatchImageUrl}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgBroken(true)}
          className="h-full w-full object-cover"
          style={
            scale > 1
              ? { transform: `scale(${scale})`, transformOrigin: 'center center' }
              : undefined
          }
        />
      )}
    </span>
  );
};

function splitColorCode(raw: string): { name: string; code: string | null; isPending: boolean } {
  const isPending = raw.toLowerCase().includes('pending');
  const match = raw.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  if (match) {
    const leadingValue = match[1].trim();
    const parentheticalValue = match[2].trim();
    if (/^[A-Z]{1,2}\d{2,4}$/i.test(leadingValue) && !/^(TCX|Chart)\b/i.test(parentheticalValue)) {
      return { name: parentheticalValue, code: leadingValue, isPending };
    }
    return { name: match[1].trim(), code: match[2].trim(), isPending };
  }
  return { name: raw.trim(), code: null, isPending };
}

function normalizeRefToken(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

function isRedundantShadeRef(ref: string, label: string): boolean {
  const normRef = normalizeRefToken(ref);
  if (!normRef) return true;
  return normalizeRefToken(label).includes(normRef);
}

function getBalancedColorGridClass(count: number, dense = false): string {
  if (dense) {
    const cols = getDenseColorwayColumns(count);
    if (cols === 2) return 'grid-cols-2';
    if (cols === 3) return 'grid-cols-2 sm:grid-cols-3';
    return 'grid-cols-2 sm:grid-cols-4';
  }
  if (count <= 2) return 'grid-cols-2';
  if (count === 3 || count === 5 || count === 6 || count === 9) {
    return 'grid-cols-2 sm:grid-cols-3';
  }
  return 'grid-cols-2 sm:grid-cols-4';
}

export const ColorSwatchList: React.FC<ColorSwatchListProps> = ({
  colorways,
  fabricCode,
  compact = false,
  editorial = false,
  dense = false,
  showPendingColorways = false,
}) => {
  const { lang } = useLanguage();
  const isVi = lang === 'vi';
  const factoryColors = fabricCode ? getFactoryFabricColors(fabricCode) : [];
  const visibleColorways = showPendingColorways
    ? colorways
    : colorways.filter(
        (color) =>
          getBuyerVisibleValue(color) &&
          !color.toLowerCase().includes('pending')
      );

  if (visibleColorways.length === 0) {
    return (
      <p className="border border-dashed border-[#E0DDD5] bg-[#FAF9F5] px-2.5 py-1.5 font-mono text-[9px] text-[#77756F]">
        {isVi ? 'Bảng màu đang chờ duyệt mẫu' : 'Colorways pending sample sign-off'}
      </p>
    );
  }

  return (
    <div
      className={`grid ${dense ? 'gap-x-2.5 gap-y-1' : 'gap-2'} ${getBalancedColorGridClass(
        visibleColorways.length,
        dense
      )}`}
    >
      {visibleColorways.map((color, idx) => {
        const hex = getColorSwatchHex(color);
        const { name, code, isPending } = splitColorCode(color);
        const displayName = translateColorName(name, lang);
        const matchedFactory = factoryColors.find(
          (fc) =>
            fc.colorName.toLowerCase() === name.toLowerCase() ||
            color.toLowerCase().includes(fc.colorName.toLowerCase())
        );
        const measured =
          fabricCode && matchedFactory
            ? getMeasuredSwatchColor(fabricCode, matchedFactory.colorName)
            : undefined;
        const swatchTooltip =
          measured && getRgbDistance(measured.yarnDarkHex, measured.yarnLightHex) >= 22
            ? `${displayName} · ${measured.avgHex} (${measured.yarnDarkHex} / ${measured.yarnLightHex})`
            : measured
              ? `${displayName} · ${measured.avgHex}`
              : displayName;
        const matchedShadeCode = getBuyerVisibleValue(matchedFactory?.shadeCode);
        const rawShortRef =
          getBuyerVisibleValue(code) ||
          getBuyerVisibleValue(matchedFactory?.reference) ||
          (matchedShadeCode &&
          matchedFactory &&
          matchedFactory.shadeCode.toLowerCase() !== name.toLowerCase() &&
          matchedFactory.shadeCode !== code
            ? matchedShadeCode
            : null);
        const shortRef =
          rawShortRef && !isRedundantShadeRef(rawShortRef, name) ? rawShortRef : null;
        const isLongRef = Boolean(shortRef && shortRef.length > 5);

        if (dense) {
          return (
            <div
              key={`${color}-${idx}`}
              className="flex min-w-0 items-center gap-1.5 leading-none"
              title={rawShortRef ? `${swatchTooltip} · ${rawShortRef}` : swatchTooltip}
            >
              <SwatchChip
                fabricCode={fabricCode}
                swatchImageUrl={matchedFactory?.swatchImageUrl}
                measured={measured}
                fallbackHex={hex}
                showPendingHatch={showPendingColorways}
                className="h-3.5 w-5"
              />
              <span
                className={`truncate text-[11px] font-medium text-[#0A0A0A] ${
                  isLongRef ? 'shrink-0 max-w-[58%]' : 'min-w-0'
                }`}
              >
                {displayName}
              </span>
              {shortRef && (
                <span
                  className={`font-mono font-normal text-[#7A7770] ${
                    isLongRef
                      ? 'min-w-0 truncate text-[7.5px]'
                      : 'shrink-0 text-[8.5px]'
                  }`}
                >
                  {shortRef}
                </span>
              )}
            </div>
          );
        }

        const subline = [
          getBuyerVisibleValue(code) || getBuyerVisibleValue(matchedFactory?.reference) || null,
          matchedShadeCode &&
          matchedFactory &&
          matchedFactory.shadeCode.toLowerCase() !== name.toLowerCase() &&
          matchedFactory.shadeCode !== code
            ? matchedShadeCode
            : null,
        ]
          .filter(Boolean)
          .join(' · ');

        return (
          <div
            key={`${color}-${idx}`}
            className={`flex min-w-0 items-center gap-2 ${
              editorial
                ? 'border-0 bg-transparent px-0 py-0'
                : `border px-2.5 py-1.5 ${
                    isPending
                      ? 'border-dashed border-[#B0B0B0] bg-[#FAFAFA]'
                      : 'border-[#E8E8E8] bg-white'
                  }`
            }`}
            title={swatchTooltip}
          >
            <SwatchChip
              fabricCode={fabricCode}
              swatchImageUrl={matchedFactory?.swatchImageUrl}
              measured={measured}
              fallbackHex={hex}
              showPendingHatch={showPendingColorways}
              className={
                editorial
                  ? compact
                    ? 'h-3.5 w-5'
                    : 'h-4 w-5.5'
                  : 'h-5 w-7'
              }
            />
            <div className="min-w-0 leading-tight">
              <p
                className={`truncate font-medium text-[#0A0A0A] ${
                  editorial ? 'text-[11.5px]' : 'text-[11.5px]'
                }`}
                title={displayName}
              >
                {displayName}
              </p>
              {subline && (
                <p
                  className={`truncate font-mono text-[#45423C] ${
                    editorial ? 'text-[9.5px]' : 'text-[9.5px]'
                  }`}
                >
                  {subline}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
