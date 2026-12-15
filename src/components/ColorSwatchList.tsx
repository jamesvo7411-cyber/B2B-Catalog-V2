import React from 'react';
import { getColorSwatchHex } from '../data/garments';
import { getFactoryFabricColors } from '../data/factoryFabricColors';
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
        const matchedShadeCode = getBuyerVisibleValue(matchedFactory?.shadeCode);
        const shortRef =
          getBuyerVisibleValue(code) ||
          getBuyerVisibleValue(matchedFactory?.reference) ||
          (matchedShadeCode &&
          matchedFactory &&
          matchedFactory.shadeCode.toLowerCase() !== name.toLowerCase() &&
          matchedFactory.shadeCode !== code
            ? matchedShadeCode
            : null);

        if (dense) {
          return (
            <div
              key={`${color}-${idx}`}
              className="flex min-w-0 items-center gap-1.5 leading-none"
              title={displayName}
            >
              <span
                aria-hidden="true"
                className="h-3 w-4 shrink-0 border border-black/15"
                style={
                  hex
                    ? { backgroundColor: hex }
                    : showPendingColorways
                      ? {
                          backgroundImage:
                            'repeating-linear-gradient(45deg, #F0F0F0, #F0F0F0 3px, #FFFFFF 3px, #FFFFFF 6px)',
                        }
                      : { backgroundColor: '#E8E6E0' }
                }
              />
              <span className="min-w-0 truncate text-[11px] font-medium text-[#0A0A0A]">
                {displayName}
              </span>
              {shortRef && (
                <span className="shrink-0 font-mono text-[8.5px] font-normal text-[#7A7770]">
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
          >
            <span
              aria-hidden="true"
              className={`shrink-0 border border-black/15 ${
                editorial
                  ? compact
                    ? 'h-3.5 w-4.5'
                    : 'h-4 w-5'
                  : 'h-5 w-7'
              }`}
              style={
                hex
                  ? { backgroundColor: hex }
                  : showPendingColorways
                    ? {
                        backgroundImage:
                          'repeating-linear-gradient(45deg, #F0F0F0, #F0F0F0 3px, #FFFFFF 3px, #FFFFFF 6px)',
                      }
                    : { backgroundColor: '#E8E6E0' }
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
