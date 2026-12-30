import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { CataloguePhoto } from './CataloguePhoto';
import type { FabricSwatchProgram, FactoryFabricColor } from '../types/catalogue';
import {
  getFactoryColorImageKey,
  getSwatchDisplayScale,
} from '../data/factoryFabricColors';
import { getMeasuredSwatchColor } from '../data/measuredSwatchColors';
import { getColorSwatchHex } from '../data/garments';
import { getDisplayColorName } from '../utils/fabricDisplay';
import { formatPantoneOrPending, isLegacyFloatingSwatchProgram } from '../utils/fabricEditorial';
import { getFabricFamilyName } from '../utils/catalogueOrder';
import { getBuyerVisibleValue, hasIncompleteFabricComposition } from '../utils/productDisplay';
import { useLanguage } from '../i18n/LanguageContext';
import {
  translateColorName,
  translateComposition,
  translateFabricFamilyName,
} from '../i18n/catalogueVi';

export interface FabricInspectTarget {
  program: FabricSwatchProgram;
  colorName?: string;
}

interface FabricInspectModalProps {
  target: FabricInspectTarget | null;
  fabricColorImages: Record<string, string>;
  onClose: () => void;
  onSelectColor?: (colorName: string) => void;
}

const LOUPE_SIZE = 200;
const LOUPE_RADIUS = LOUPE_SIZE / 2;
const ZOOM_LEVELS = [2, 3, 4] as const;

export const FabricInspectModal: React.FC<FabricInspectModalProps> = ({
  target,
  fabricColorImages,
  onClose,
  onSelectColor,
}) => {
  const { lang } = useLanguage();
  const isVi = lang === 'vi';
  const stageRef = useRef<HTMLDivElement | null>(null);

  const [loupeEnabled, setLoupeEnabled] = useState(true);
  const [zoom, setZoom] = useState<(typeof ZOOM_LEVELS)[number]>(3);
  const [cursor, setCursor] = useState<{
    x: number;
    y: number;
    w: number;
    h: number;
  } | null>(null);
  const [tapZoomed, setTapZoomed] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [imgBroken, setImgBroken] = useState(false);

  const colors = target?.program.factoryColors ?? [];

  useEffect(() => {
    if (!target) return;
    const matchIdx = target.colorName
      ? target.program.factoryColors.findIndex(
          (c) => c.colorName.toLowerCase() === target.colorName?.toLowerCase()
        )
      : -1;
    setActiveIndex(matchIdx >= 0 ? matchIdx : 0);
    setTapZoomed(false);
    setCursor(null);
    setImgBroken(false);
  }, [target]);

  const activeColor: FactoryFabricColor | undefined = colors[activeIndex];

  useEffect(() => {
    setImgBroken(false);
    setTapZoomed(false);
  }, [activeColor?.colorName, target?.program.fabricCode]);

  useEffect(() => {
    if (!target) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight' && colors.length > 1) {
        e.preventDefault();
        setActiveIndex((prev) => {
          const next = (prev + 1) % colors.length;
          onSelectColor?.(colors[next].colorName);
          return next;
        });
      } else if (e.key === 'ArrowLeft' && colors.length > 1) {
        e.preventDefault();
        setActiveIndex((prev) => {
          const next = (prev - 1 + colors.length) % colors.length;
          onSelectColor?.(colors[next].colorName);
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [target, colors, onClose, onSelectColor]);

  const activeUrl = useMemo(() => {
    if (!target || !activeColor) return '';
    const key = getFactoryColorImageKey(target.program.fabricCode, activeColor.colorName);
    return fabricColorImages[key] || activeColor.swatchImageUrl || '';
  }, [target, activeColor, fabricColorImages]);

  if (!target || !activeColor) return null;

  const { program } = target;
  const baseScale = getSwatchDisplayScale(program.fabricCode, activeUrl);
  const isFlatMacroScan = Boolean(activeUrl && baseScale === 1);
  const isLegacyFloating = isLegacyFloatingSwatchProgram(program.fabricCode);
  const measured =
    isFlatMacroScan || !isLegacyFloating
      ? getMeasuredSwatchColor(program.fabricCode, activeColor.colorName)
      : undefined;
  const avgHex = measured?.avgHex ?? getColorSwatchHex(activeColor.colorName) ?? '#B8B6B0';
  const yarnDark = measured?.yarnDarkHex ?? avgHex;
  const yarnLight = measured?.yarnLightHex ?? avgHex;
  const hasYarnSplit = yarnDark !== yarnLight;

  const colorName = translateColorName(getDisplayColorName(activeColor), lang);
  const familyName = isVi
    ? translateFabricFamilyName(program.fabricCode, 'vi')
    : getFabricFamilyName(program.fabricCode);
  const rawPantone = formatPantoneOrPending(activeColor);
  const pantoneLabel =
    isVi && rawPantone === 'TCX pending' ? 'Đang cập nhật TCX' : rawPantone;
  const compositionIncomplete = hasIncompleteFabricComposition(program.dataFlags);
  const rawComposition = compositionIncomplete
    ? program.composition || (isVi ? 'Chưa niêm yết' : 'Not listed')
    : getBuyerVisibleValue(program.composition) || program.composition || '—';
  const composition = translateComposition(rawComposition, lang);
  const showImage = Boolean(activeUrl && !imgBroken);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!loupeEnabled || !showImage || e.pointerType !== 'mouse') return;
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
    setCursor({ x, y, w: rect.width, h: rect.height });
  };

  const handleStep = (dir: -1 | 1) => {
    if (colors.length <= 1) return;
    setActiveIndex((prev) => {
      const next = (prev + dir + colors.length) % colors.length;
      onSelectColor?.(colors[next].colorName);
      return next;
    });
  };

  // Exact loupe background math accounting for baseScale (centered zoom on draped renders)
  const loupeStyle: React.CSSProperties | undefined =
    cursor && loupeEnabled && showImage
      ? (() => {
          const { x, y, w, h } = cursor;
          const totalScale = baseScale * zoom;
          const bgW = w * totalScale;
          const bgH = h * totalScale;
          const rawX = (x + (w * (baseScale - 1)) / 2) / baseScale;
          const rawY = (y + (h * (baseScale - 1)) / 2) / baseScale;
          const bgX = LOUPE_RADIUS - rawX * totalScale;
          const bgY = LOUPE_RADIUS - rawY * totalScale;
          return {
            width: `${LOUPE_SIZE}px`,
            height: `${LOUPE_SIZE}px`,
            left: `${x - LOUPE_RADIUS}px`,
            top: `${y - LOUPE_RADIUS}px`,
            backgroundImage: `url("${activeUrl}")`,
            backgroundRepeat: 'no-repeat',
            backgroundSize: `${bgW}px ${bgH}px`,
            backgroundPosition: `${bgX}px ${bgY}px`,
          };
        })()
      : undefined;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-0 sm:bg-black/80 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={
        isVi
          ? `Kiểm tra thớ vải: ${colorName} · ${program.fabricCode}`
          : `Inspect fabric texture: ${colorName} · ${program.fabricCode}`
      }
      onClick={onClose}
    >
      <div
        className="relative flex h-full max-h-[100dvh] w-full flex-col border border-[#262626] bg-[#F7F6F2] text-[#171614] sm:h-auto sm:max-h-[92vh] sm:max-w-5xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[#DCDAD2] px-4 py-3 sm:px-6 sm:py-3.5">
          <div className="min-w-0">
            <p className="truncate font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#55534E] sm:text-[10.5px]">
              {isVi ? 'KIỂM TRA THỚ VẢI' : 'TEXTILE INSPECTOR'} · {program.fabricCode}
              {activeColor.shadeCode ? ` · ${activeColor.shadeCode}` : ''}
            </p>
            <div className="mt-0.5 flex min-w-0 items-baseline gap-2.5">
              <h3 className="truncate font-serif text-xl font-normal leading-tight text-[#111110] sm:text-2xl">
                {colorName}
              </h3>
              <span className="hidden shrink-0 font-mono text-[10px] uppercase tracking-[0.08em] text-[#55534E] sm:inline">
                {pantoneLabel}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Magnification selector (desktop loupe) */}
            <div className="hidden items-center border border-[#D4D1C7] bg-white sm:inline-flex">
              <button
                type="button"
                onClick={() => setLoupeEnabled((v) => !v)}
                aria-pressed={loupeEnabled}
                className={`inline-flex items-center gap-1 border-r border-[#E2DFD7] px-2.5 py-1.5 font-mono text-[10px] font-medium uppercase tracking-wider transition-colors cursor-pointer ${
                  loupeEnabled
                    ? 'bg-[#171614] text-[#F7F6F2]'
                    : 'bg-white text-[#55534E] hover:text-[#171614]'
                }`}
              >
                <Search className="h-3 w-3" />
                {isVi ? 'Kính lúp' : 'Loupe'}
              </button>
              {ZOOM_LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => {
                    setLoupeEnabled(true);
                    setZoom(lvl);
                  }}
                  className={`px-2 py-1.5 font-mono text-[10px] tabular-nums transition-colors cursor-pointer ${
                    loupeEnabled && zoom === lvl
                      ? 'bg-[#EAE7DF] font-semibold text-[#111110]'
                      : 'text-[#66635C] hover:text-[#111110]'
                  }`}
                >
                  {lvl}×
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={isVi ? 'Đóng cửa sổ kiểm tra vải' : 'Close fabric inspector'}
              className="shrink-0 border border-transparent p-1.5 text-[#525252] transition-colors hover:border-[#D4D1C7] hover:bg-white hover:text-[#0A0A0A] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Main Body: Large Swatch Stage + Info Rail */}
        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto md:grid-cols-[minmax(0,1fr)_280px] md:overflow-hidden">
          {/* Interactive Magnifier Stage */}
          <div className="relative flex flex-col items-center justify-center bg-[#ECEAE4] p-4 sm:p-6">
            <div className="relative flex w-full max-w-[min(62vh,520px)] items-center justify-center">
              {colors.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleStep(-1)}
                  aria-label={isVi ? 'Màu trước' : 'Previous shade'}
                  className="absolute -left-2 z-20 inline-flex h-8 w-8 items-center justify-center border border-[#D4D1C7] bg-[#FAF9F5]/95 text-[#171614] transition-colors hover:border-[#171614] cursor-pointer sm:-left-11"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              )}

              <div
                ref={stageRef}
                onPointerMove={handlePointerMove}
                onPointerLeave={() => setCursor(null)}
                onClick={() => {
                  if (!showImage) return;
                  if (window.matchMedia('(hover: none)').matches) {
                    setTapZoomed((z) => !z);
                  } else {
                    setZoom((prev) =>
                      prev === 2 ? 3 : prev === 3 ? 4 : 2
                    );
                    setLoupeEnabled(true);
                  }
                }}
                className={`relative aspect-square w-full overflow-hidden border border-[#CFCBC1] bg-[#E5E2DA] select-none ${
                  showImage
                    ? loupeEnabled
                      ? 'md:cursor-none cursor-zoom-in'
                      : 'cursor-zoom-in'
                    : ''
                }`}
              >
                {showImage ? (
                  <CataloguePhoto
                    src={activeUrl}
                    alt={`${program.fabricCode} ${colorName}`}
                    draggable={false}
                    referrerPolicy="no-referrer"
                    onError={() => setImgBroken(true)}
                    className="h-full w-full object-cover transition-transform duration-200 ease-out"
                    style={{
                      transform: `scale(${baseScale * (tapZoomed ? 2.25 : 1)})`,
                      transformOrigin: 'center center',
                    }}
                  />
                ) : (
                  <div className="fabric-weave-fallback flex h-full w-full items-center justify-center">
                    <span className="border border-[#CFCBC1] bg-[#FAF9F5]/95 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[#55534E]">
                      {isVi ? 'Chưa có ảnh mẫu vải' : 'Swatch image pending'}
                    </span>
                  </div>
                )}

                {/* Optical Hover Magnifier Loupe */}
                {loupeStyle && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute z-10 hidden rounded-full border border-white/90 shadow-[0_14px_38px_rgba(17,16,14,0.38),0_0_0_1px_rgba(17,16,14,0.45),inset_0_0_18px_rgba(255,255,255,0.18)] md:block"
                    style={loupeStyle}
                  >
                    <span className="absolute left-1/2 top-1/2 h-3 w-px -translate-x-1/2 -translate-y-1/2 bg-white/75 shadow-[0_0_2px_rgba(0,0,0,0.6)]" />
                    <span className="absolute left-1/2 top-1/2 h-px w-3 -translate-x-1/2 -translate-y-1/2 bg-white/75 shadow-[0_0_2px_rgba(0,0,0,0.6)]" />
                    <span className="absolute bottom-2.5 left-1/2 -translate-x-1/2 bg-[#171614]/80 px-1.5 py-0.5 font-mono text-[8.5px] font-medium tracking-wider text-[#F7F6F2] tabular-nums">
                      {zoom}×
                    </span>
                  </div>
                )}
              </div>

              {colors.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleStep(1)}
                  aria-label={isVi ? 'Màu tiếp theo' : 'Next shade'}
                  className="absolute -right-2 z-20 inline-flex h-8 w-8 items-center justify-center border border-[#D4D1C7] bg-[#FAF9F5]/95 text-[#171614] transition-colors hover:border-[#171614] cursor-pointer sm:-right-11"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </div>

            <p className="mt-3 text-center font-mono text-[9.5px] uppercase tracking-[0.1em] text-[#5B5852]">
              {isVi
                ? 'Rê chuột lên mặt vải để soi kính lúp · Nhấp để đổi độ phóng · ←/→ đổi màu'
                : 'Hover over weave to magnify · Click to cycle zoom · ←/→ switch shades'}
            </p>
          </div>

          {/* Spec & Shade Selector Rail */}
          <aside className="flex min-h-0 flex-col justify-between border-t border-[#DCDAD2] bg-[#FAF9F5] md:overflow-y-auto md:border-l md:border-t-0">
            <div className="space-y-4 p-4 sm:p-5">
              {/* Program Identity */}
              <div className="border-b border-[#E5E3DC] pb-3">
                <p className="font-mono text-[9px] uppercase tracking-[0.13em] text-[#66635C]">
                  {familyName}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#262522]">{composition}</p>
                <dl className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 font-mono text-[9.5px] tabular-nums">
                  <div>
                    <dt className="text-[8px] uppercase tracking-wider text-[#6B6860]">
                      {isVi ? 'Định lượng' : 'Weight'}
                    </dt>
                    <dd className="font-medium text-[#171614]">
                      {getBuyerVisibleValue(program.weightGsm) || program.weightGsm || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[8px] uppercase tracking-wider text-[#6B6860]">
                      {isVi ? 'Khổ vải' : 'Width'}
                    </dt>
                    <dd className="font-medium text-[#171614]">
                      {getBuyerVisibleValue(program.fabricWidth) || program.fabricWidth || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[8px] uppercase tracking-wider text-[#6B6860]">
                      {isVi ? 'Mã màu xưởng' : 'Shade Code'}
                    </dt>
                    <dd className="font-medium text-[#171614]">
                      {getBuyerVisibleValue(activeColor.shadeCode) || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[8px] uppercase tracking-wider text-[#6B6860]">
                      Pantone
                    </dt>
                    <dd className="font-medium text-[#171614]">{pantoneLabel}</dd>
                  </div>
                </dl>
              </div>

              {/* Measured Color & Supporting Yarn Breakdown */}
              <div className="border-b border-[#E5E3DC] pb-3">
                <p className="mb-2 font-mono text-[9px] font-semibold uppercase tracking-[0.13em] text-[#4E4C47]">
                  {isVi ? 'Phân tích sắc độ sợi' : 'Color & Yarn Readout'}
                </p>
                {measured ? (
                  <div className="space-y-2 font-mono text-[9.5px] tabular-nums">
                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="h-5 w-7 shrink-0 border border-black/15"
                        style={{ backgroundColor: avgHex }}
                      />
                      <div className="min-w-0 leading-tight">
                        <span className="block text-[8px] uppercase tracking-wider text-[#6B6860]">
                          {isVi ? 'Màu trung bình' : 'Average Tone'}
                        </span>
                        <span className="font-medium text-[#171614]">{avgHex}</span>
                      </div>
                    </div>
                    {hasYarnSplit && (
                      <div className="grid grid-cols-2 gap-2 pt-0.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            aria-hidden="true"
                            className="h-4 w-4 shrink-0 border border-black/15"
                            style={{ backgroundColor: yarnDark }}
                          />
                          <div className="min-w-0 leading-tight">
                            <span className="block text-[7.5px] uppercase text-[#6B6860]">
                              {isVi ? 'Sợi đậm' : 'Yarn Dark'}
                            </span>
                            <span className="text-[9px] text-[#2B2926]">{yarnDark}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span
                            aria-hidden="true"
                            className="h-4 w-4 shrink-0 border border-black/15"
                            style={{ backgroundColor: yarnLight }}
                          />
                          <div className="min-w-0 leading-tight">
                            <span className="block text-[7.5px] uppercase text-[#6B6860]">
                              {isVi ? 'Sợi sáng' : 'Yarn Light'}
                            </span>
                            <span className="text-[9px] text-[#2B2926]">{yarnLight}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="font-mono text-[9px] leading-relaxed text-[#66635C]">
                    {isVi
                      ? 'Ảnh phối cảnh vải rủ — đang chờ bản scan phẳng để đo sắc độ sợi chính xác.'
                      : 'Studio drape render — flat scan pending for calibrated yarn readout.'}
                  </p>
                )}
              </div>

              {/* All Shades Switcher */}
              <div>
                <div className="mb-2 flex items-baseline justify-between gap-2">
                  <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.13em] text-[#4E4C47]">
                    {isVi ? 'Tất cả màu trong dòng' : 'All Shades'}
                  </p>
                  <span className="font-mono text-[8.5px] text-[#6B6860] tabular-nums">
                    {activeIndex + 1} / {colors.length}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {colors.map((fc, idx) => {
                    const key = getFactoryColorImageKey(program.fabricCode, fc.colorName);
                    const thumbUrl = fabricColorImages[key] || fc.swatchImageUrl || '';
                    const thumbScale = getSwatchDisplayScale(program.fabricCode, thumbUrl);
                    const isActive = idx === activeIndex;
                    const label = translateColorName(getDisplayColorName(fc), lang);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          setActiveIndex(idx);
                          onSelectColor?.(fc.colorName);
                        }}
                        title={label}
                        className={`flex flex-col overflow-hidden border text-left transition-colors cursor-pointer ${
                          isActive
                            ? 'border-[#111110] ring-1 ring-[#111110]'
                            : 'border-[#DCDAD2] hover:border-[#77736D]'
                        }`}
                      >
                        <div className="h-9 w-full overflow-hidden bg-[#EAE7DF]">
                          {thumbUrl ? (
                            <CataloguePhoto
                              src={thumbUrl}
                              alt=""
                              loading="lazy"
                              className="h-full w-full object-cover"
                              style={
                                thumbScale > 1
                                  ? { transform: `scale(${thumbScale})`, transformOrigin: 'center center' }
                                  : undefined
                              }
                            />
                          ) : (
                            <div className="fabric-weave-fallback h-full w-full" />
                          )}
                        </div>
                        <span className="truncate bg-white px-1 py-0.5 font-mono text-[7.5px] text-[#262522]">
                          {fc.shadeCode || label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="shrink-0 border-t border-[#E5E3DC] px-4 py-2.5 font-mono text-[8.5px] uppercase tracking-[0.08em] text-[#66635C] sm:px-5">
              {isVi
                ? 'Ảnh mẫu vải nguyên bản · Không chỉnh màu'
                : 'Unretouched macro scan · True-to-swatch color'}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
