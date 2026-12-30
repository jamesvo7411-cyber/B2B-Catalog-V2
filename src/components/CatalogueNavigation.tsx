import React from 'react';
import { Maximize, Menu, Minimize, Sparkles } from 'lucide-react';
import type { GarmentCategory } from '../types/catalogue';
import {
  SECTION_THEME,
  getActiveSectionForSpread,
  type CatalogueNavigationMap,
  type SectionId,
} from '../utils/catalogueOrder';
import { useLanguage } from '../i18n/LanguageContext';
import {
  translateCategory,
  translateSectionLabel,
  translateShortCategory,
} from '../i18n/catalogueVi';
import { useAutoHideBar } from '../hooks/useAutoHideBar';

interface RunningHeaderProps {
  sectionId: SectionId;
  categoryLabel: string;
  pageLabel: string;
  rightContext?: React.ReactNode;
  overImage?: boolean;
  onSectionClick?: () => void;
  onCategoryClick?: () => void;
}

export const RunningHeader: React.FC<RunningHeaderProps> = ({
  sectionId,
  categoryLabel,
  pageLabel,
  rightContext,
  overImage = false,
  onSectionClick,
  onCategoryClick,
}) => {
  const { lang } = useLanguage();
  const section = SECTION_THEME[sectionId];
  const sectionLabel = translateSectionLabel(sectionId, lang, section.label);

  return (
    <div
      className={`flex min-w-0 items-center justify-between gap-2 pb-2 ${
        overImage
          ? 'border-b border-[#111111]/18 [text-shadow:0_1px_10px_rgba(247,246,242,0.92)]'
          : 'border-b border-[#E8E6E0]'
      }`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-1.5 font-mono leading-none">
        <span
          aria-hidden="true"
          className="h-2.5 w-[3px] shrink-0"
          style={{ backgroundColor: section.markerColor }}
        />
        {onSectionClick ? (
          <button
            type="button"
            onClick={onSectionClick}
            className="shrink-0 whitespace-nowrap text-[clamp(9px,1.5vw,9.5px)] font-semibold uppercase tracking-[0.13em] text-[#111111] underline decoration-transparent underline-offset-2 transition-colors hover:decoration-[#111111] cursor-pointer"
          >
            {sectionLabel}
          </button>
        ) : (
          <span className="shrink-0 whitespace-nowrap text-[clamp(9px,1.5vw,9.5px)] font-semibold uppercase tracking-[0.13em] text-[#111111]">
            {sectionLabel}
          </span>
        )}
        <span aria-hidden="true" className="shrink-0 text-[clamp(9px,1.5vw,9.5px)] text-[#6B6860]">
          /
        </span>
        {onCategoryClick ? (
          <button
            type="button"
            onClick={onCategoryClick}
            title={categoryLabel}
            className="min-w-0 truncate whitespace-nowrap text-[clamp(9px,1.5vw,9.5px)] font-medium uppercase tracking-[0.11em] text-[#3B3935] underline decoration-transparent underline-offset-2 transition-colors hover:text-[#111111] hover:decoration-[#3B3935] cursor-pointer"
          >
            {categoryLabel}
          </button>
        ) : (
          <span
            title={categoryLabel}
            className="min-w-0 truncate whitespace-nowrap text-[clamp(9px,1.5vw,9.5px)] font-medium uppercase tracking-[0.11em] text-[#3B3935]"
          >
            {categoryLabel}
          </span>
        )}
        <span aria-hidden="true" className="shrink-0 text-[clamp(9px,1.5vw,9.5px)] text-[#6B6860]">
          /
        </span>
        <span className="shrink-0 whitespace-nowrap text-[clamp(9.5px,1.6vw,10px)] font-bold tracking-[0.06em] text-[#0A0A0A] tabular-nums">
          {pageLabel}
        </span>
      </div>
      {rightContext && (
        <span
          title={typeof rightContext === 'string' ? rightContext : undefined}
          className="max-w-[44%] shrink-0 truncate whitespace-nowrap font-mono text-[clamp(9px,1.5vw,9.5px)] font-medium uppercase tracking-[0.11em] text-[#3B3935] tabular-nums"
        >
          {rightContext}
        </span>
      )}
    </div>
  );
};

interface SectionWayfinderBarProps {
  activeSection: SectionId;
  activeCategory?: GarmentCategory | null;
  navMap: CatalogueNavigationMap;
  demoMode?: boolean;
  showSections?: boolean;
  onToggleDemoMode?: () => void;
  onSelectSpread: (pageIndex: number) => void;
}

export const SectionWayfinderBar: React.FC<SectionWayfinderBarProps> = ({
  activeSection,
  activeCategory,
  navMap,
  demoMode = false,
  showSections = true,
  onToggleDemoMode,
  onSelectSpread,
}) => {
  const { lang } = useLanguage();
  const isVi = lang === 'vi';

  return (
    <div
      aria-label={
        showSections
          ? isVi
            ? 'Điều hướng chương và danh mục'
            : 'Section and category navigation'
          : isVi
            ? 'Chuyển nhanh theo danh mục'
            : 'Category quick-jump'
      }
      className={`${
        showSections
          ? 'mb-3 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 border-b border-[#E2E0DA] pb-2.5 text-[11px] [@media(max-height:480px)]:mb-0 [@media(max-height:480px)]:gap-y-0.5 [@media(max-height:480px)]:border-b-0 [@media(max-height:480px)]:pb-1'
          : 'flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 pb-2 text-[11px]'
      }`}
    >
      {/* Optional 5 Understated Color-Coded Sections */}
      {showSections && (
        <nav aria-label={isVi ? 'Các chương catalogue' : 'Catalogue sections'} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 [@media(max-height:480px)]:gap-x-2.5">
          {navMap.sections.map((section) => {
            const isActive = activeSection === section.id;
            const secLabel = translateSectionLabel(section.id, lang, section.label);
            return (
              <button
                key={section.id}
                type="button"
                onClick={() => onSelectSpread(section.startSpreadPage)}
                aria-current={isActive ? 'location' : undefined}
                className={`group relative inline-flex items-center gap-1.5 py-1 transition-colors whitespace-nowrap cursor-pointer ${
                  isActive ? 'font-semibold text-[#0A0A0A]' : 'text-[#66645F] hover:text-[#0A0A0A]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-2.5 w-[2.5px] shrink-0 transition-opacity ${
                    isActive ? 'opacity-100' : 'opacity-45 group-hover:opacity-90'
                  }`}
                  style={{ backgroundColor: section.markerColor }}
                />
                <span>{secLabel}</span>
                <span className="font-mono text-[9px] text-[#6B6860] tabular-nums">
                  {String(section.startSpreadPage + 1).padStart(2, '0')}
                </span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-0 -bottom-[11px] left-0 h-[1.5px]"
                    style={{ backgroundColor: section.markerColor }}
                  />
                )}
              </button>
            );
          })}
        </nav>
      )}

      {/* Category Quick Jump + Optional Demo Mode Toggle */}
      <div
        className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 ${
          !showSections ? 'w-full justify-between' : ''
        }`}
      >
        <div
          role="navigation"
          aria-label={isVi ? 'Danh mục sản phẩm' : 'Garment categories'}
          className={`flex flex-wrap items-center gap-3 ${
            showSections && onToggleDemoMode ? 'border-r border-[#E2E0DA] pr-4' : ''
          }`}
        >
          <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#6B6860]">
            {isVi ? 'Danh mục' : 'Categories'}
          </span>
          {navMap.categoryRanges.map((cat) => {
            const isCatActive = activeCategory === cat.name;
            const catDisplay = translateCategory(cat.name, lang);
            return (
              <button
                key={cat.name}
                type="button"
                title={
                  isVi
                    ? `${catDisplay} (${cat.count} mẫu · ${cat.label})`
                    : `${cat.name} (${cat.count} styles · ${cat.label})`
                }
                onClick={() => onSelectSpread(cat.firstPage)}
                className={`border-b py-0.5 text-[11px] transition-colors whitespace-nowrap cursor-pointer ${
                  isCatActive
                    ? 'border-[#0A0A0A] font-semibold text-[#0A0A0A]'
                    : 'border-transparent text-[#66645F] hover:border-[#BDBAB2] hover:text-[#0A0A0A]'
                }`}
              >
                {translateShortCategory(cat.name, lang)}
              </button>
            );
          })}
        </div>

        {onToggleDemoMode && (
          <button
            type="button"
            onClick={onToggleDemoMode}
            aria-pressed={demoMode}
            title={
              isVi
                ? 'Chế độ Demo ưu tiên hiển thị các trang đã đủ bộ ảnh sản phẩm và bảng vải lên đầu'
                : 'Demo Mode prioritizes image-complete fabric and product pages, then places pages with missing images last'
            }
            className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-[10.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              demoMode
                ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white'
                : 'border-[#DCDAD3] bg-white text-[#4A4843] hover:border-[#0A0A0A] hover:text-[#0A0A0A]'
            }`}
          >
            <Sparkles className="h-3 w-3" />
            <span>
              {isVi
                ? demoMode
                  ? 'Chế độ Demo: Bật'
                  : 'Chế độ Demo'
                : demoMode
                  ? 'Demo Mode: On'
                  : 'Demo Mode'}
            </span>
          </button>
        )}
      </div>
    </div>
  );
};

interface BookThumbIndexRailProps {
  activeSection: SectionId;
  navMap: CatalogueNavigationMap;
  onSelectSpread: (pageIndex: number) => void;
}

export const BookThumbIndexRail: React.FC<BookThumbIndexRailProps> = ({
  activeSection,
  navMap,
  onSelectSpread,
}) => {
  const { lang } = useLanguage();
  const isVi = lang === 'vi';

  return (
    <aside
      aria-label={isVi ? 'Thanh chỉ mục chương' : 'Thumb index navigation'}
      className="hidden xl:flex flex-col justify-start gap-1 pt-5 select-none"
    >
      {navMap.sections.map((section, idx) => {
        const isActive = activeSection === section.id;
        const secFull = translateSectionLabel(section.id, lang, section.label);
        const railLabel = isVi
          ? translateSectionLabel(section.id, lang, section.shortLabel, true)
          : section.shortLabel === 'Tech Info'
            ? 'Technical'
            : section.label.replace(' Collection', '');
        return (
          <button
            key={section.id}
            type="button"
            onClick={() => onSelectSpread(section.startSpreadPage)}
            aria-current={isActive ? 'location' : undefined}
            title={
              isVi
                ? `${secFull} · Bắt đầu từ P.${String(section.startSpreadPage + 1).padStart(2, '0')}`
                : `${section.label} · Starts on P.${String(section.startSpreadPage + 1).padStart(2, '0')}`
            }
            className={`group relative flex w-[76px] flex-col items-start border-y border-r px-2 py-2 text-left transition-all cursor-pointer ${
              isActive
                ? '-ml-px z-10 border-[#CFCBC2] bg-white text-[#0A0A0A] shadow-[4px_4px_14px_rgba(0,0,0,0.05)]'
                : 'border-[#E6E4DE] bg-[#FAF9F5]/90 text-[#6B6860] hover:bg-white hover:text-[#0A0A0A]'
            }`}
          >
            <span
              aria-hidden="true"
              className={`absolute inset-y-0 left-0 transition-all ${
                isActive ? 'w-[3px]' : 'w-[2px] opacity-60 group-hover:opacity-100'
              }`}
              style={{ backgroundColor: section.markerColor }}
            />
            <span className="pl-1 font-mono text-[8px] tracking-[0.1em] text-[#6B6860] tabular-nums">
              0{idx + 1}·P{String(section.startSpreadPage + 1).padStart(2, '0')}
            </span>
            <span className="mt-0.5 pl-1 text-[9.5px] font-medium leading-tight">
              {railLabel}
            </span>
          </button>
        );
      })}
    </aside>
  );
};

interface CatalogueProgressSliderProps {
  bookPage: number;
  totalSpreads: number;
  activeSection: SectionId;
  navMap: CatalogueNavigationMap;
  spreadLabel: string;
  paperback?: boolean;
  demoMode?: boolean;
  onToggleDemoMode?: () => void;
  onSelectSpread: (pageIndex: number) => void;
  getSpreadLabel?: (pageIndex: number) => string;
  compact?: boolean;
  /** Rest as a thin line that takes almost no height, and slide the full bar up over the page on demand */
  autoHide?: boolean;
  viewControls?: React.ReactNode;
  onOpenMenu?: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

export const CatalogueProgressSlider: React.FC<CatalogueProgressSliderProps> = ({
  bookPage,
  totalSpreads,
  activeSection,
  navMap,
  spreadLabel,
  paperback = false,
  demoMode = false,
  onToggleDemoMode,
  onSelectSpread,
  getSpreadLabel,
  compact = false,
  autoHide = false,
  viewControls,
  onOpenMenu,
  isFullscreen = false,
  onToggleFullscreen,
}) => {
  const { lang } = useLanguage();
  const isVi = lang === 'vi';
  const [hoverPage, setHoverPage] = React.useState<number | null>(null);
  const [hoverPct, setHoverPct] = React.useState<number | null>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const { isOpen, handlers: autoHideHandlers } = useAutoHideBar(autoHide, isDragging);

  const maxIndex = Math.max(1, totalSpreads - 1);
  const progressPct = Math.max(0, Math.min(100, (bookPage / maxIndex) * 100));
  const activeSecObj = navMap.sections.find((s) => s.id === activeSection) ?? navMap.sections[0];

  const getSectionDisplayName = (id: SectionId, label: string): string => {
    if (id === 'technical' && paperback) return isVi ? 'Trang Kết' : 'Colophon';
    if (isVi) return translateSectionLabel(id, lang, label);
    return label.replace(' Collection', '');
  };

  const handleTrackPointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setHoverPct(ratio * 100);
    setHoverPage(Math.round(ratio * maxIndex));
  };

  const previewPage = isDragging ? bookPage : hoverPage;
  const previewPct = isDragging ? progressPct : hoverPct;
  // By page content, not by range: men's and women's pages are interleaved, so their ranges overlap
  const previewSectionId =
    previewPage !== null ? getActiveSectionForSpread(previewPage, navMap) : activeSection;
  const previewSection = navMap.sections.find((s) => s.id === previewSectionId) ?? activeSecObj;

  const trackBg = paperback ? 'bg-[#D6D0C4]' : 'bg-[#E5E3DD]';

  if (compact && !autoHide) {
    return (
      <div
        aria-label={isVi ? 'Thanh tiến trình trang thu gọn' : 'Compact catalogue progress slider'}
        className={`flex select-none items-center gap-2.5 border-t ${
          onOpenMenu ? 'pt-0.5 pb-[max(0.125rem,env(safe-area-inset-bottom))]' : 'mt-0.5 pt-1 pb-0.5'
        } ${
          paperback ? 'border-[#DCD7CC]' : 'border-[#E6E4DD]'
        }`}
      >
        {onOpenMenu && (
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label={isVi ? 'Mở menu điều khiển phía trên' : 'Open top catalogue menu'}
            className="flex h-9 shrink-0 items-center gap-1.5 border border-[#DCDAD3] bg-white px-3 text-xs font-medium text-[#111111] active:bg-[#F3F2EE]"
          >
            <Menu className="h-4 w-4" />
            <span className="hidden sm:inline">Menu</span>
          </button>
        )}

        {/* Active Chapter & Spread Readout */}
        <div className="hidden max-w-[210px] shrink-0 items-center gap-1.5 sm:flex lg:max-w-[280px]">
          <span
            aria-hidden="true"
            className="h-2.5 w-[2.5px] shrink-0"
            style={{ backgroundColor: activeSecObj?.markerColor ?? '#0A0A0A' }}
          />
          <span className="truncate font-mono text-[10px] leading-none text-[#171715]">
            {spreadLabel}
          </span>
        </div>

        {/* Sleek Single-Line Continuous Slider Track */}
        <div
          className={`relative flex min-w-0 flex-1 items-center ${onOpenMenu ? 'h-9' : 'h-4'}`}
          onMouseMove={handleTrackPointerMove}
          onMouseLeave={() => {
            setHoverPage(null);
            setHoverPct(null);
          }}
        >
          {previewPage !== null && previewPct !== null && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-8 z-30 -translate-x-1/2 whitespace-nowrap border border-[#111111]/20 bg-[#111111] px-2.5 py-0.5 text-[10px] text-white shadow-md"
              style={{ left: `${Math.max(8, Math.min(92, previewPct))}%` }}
            >
              <span className="font-mono font-semibold tabular-nums">
                P.{String(previewPage + 1).padStart(2, '0')}
              </span>
              <span className="mx-1.5 text-white/45">·</span>
              <span className="text-white/80">
                {getSectionDisplayName(previewSection.id, previewSection.label)}
              </span>
              {getSpreadLabel && (
                <>
                  <span className="mx-1.5 text-white/45">·</span>
                  <span className="inline-block max-w-[220px] truncate align-bottom text-white/95">
                    {getSpreadLabel(previewPage).replace(/^P\.\d+\s*·\s*/, '')}
                  </span>
                </>
              )}
            </div>
          )}

          <div className={`relative h-[3px] w-full ${trackBg}`}>
            <div
              className="absolute inset-y-0 left-0 transition-[width] duration-100 ease-out"
              style={{
                width: `${progressPct}%`,
                backgroundColor: activeSecObj?.markerColor ?? '#0A0A0A',
              }}
            />

            {navMap.sections.map((sec) => {
              const pct = (sec.startSpreadPage / maxIndex) * 100;
              const isPastOrCurrent = bookPage >= sec.startSpreadPage;
              return (
                <span
                  key={`tick-${sec.id}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 h-2 w-[2px] -translate-x-1/2 -translate-y-1/2"
                  style={{
                    left: `${pct}%`,
                    backgroundColor: isPastOrCurrent ? sec.markerColor : '#B5B1A7',
                  }}
                />
              );
            })}

            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 transition-transform duration-150 ${
                isDragging ? 'h-3.5 w-2 scale-110' : 'h-3 w-1.5'
              } bg-[#0A0A0A] shadow-[0_1px_2px_rgba(0,0,0,0.28)]`}
              style={{ left: `${progressPct}%` }}
            />
          </div>

          <input
            type="range"
            min={0}
            max={totalSpreads - 1}
            step={1}
            value={bookPage}
            aria-label={isVi ? 'Kéo chọn trang catalogue' : 'Scrub catalogue spreads'}
            aria-valuetext={spreadLabel}
            onPointerDown={() => setIsDragging(true)}
            onPointerUp={() => setIsDragging(false)}
            onPointerCancel={() => setIsDragging(false)}
            onBlur={() => setIsDragging(false)}
            onChange={(e) => onSelectSpread(Number(e.target.value))}
            className="absolute inset-0 z-20 h-full w-full cursor-pointer opacity-0"
          />
        </div>

        {/* Compact Demo Toggle + Spread Counter */}
        <div className="flex shrink-0 items-center gap-2 font-mono text-[10px] tabular-nums">
          {!paperback && onToggleDemoMode && (
            <button
              type="button"
              onClick={onToggleDemoMode}
              aria-pressed={demoMode}
              title={
                isVi
                  ? 'Bật/tắt Thứ Tự Demo (ưu tiên trang đủ ảnh lên trước)'
                  : 'Toggle Demo Order (image-complete pages first; pages missing images last)'
              }
              className={`hidden sm:inline-flex items-center gap-1 border px-1.5 py-0.5 font-sans text-[9.5px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                demoMode
                  ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white'
                  : 'border-[#DCDAD3] bg-white text-[#4A4843] hover:border-[#0A0A0A] hover:text-[#0A0A0A]'
              }`}
            >
              <Sparkles className="h-2.5 w-2.5" />
              <span>
                {isVi
                  ? demoMode
                    ? 'Demo: Bật'
                    : 'Demo: Tắt'
                  : `Demo: ${demoMode ? 'On' : 'Off'}`}
              </span>
            </button>
          )}
          <span className="font-semibold text-[#171715]">
            {String(bookPage + 1).padStart(2, '0')} / {String(totalSpreads).padStart(2, '0')}
          </span>
          {viewControls}
          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-label={
                isFullscreen
                  ? isVi ? 'Thoát toàn màn hình' : 'Exit Fullscreen'
                  : isVi ? 'Vào chế độ toàn màn hình' : 'Enter Fullscreen'
              }
              className="flex h-9 w-9 items-center justify-center border border-[#DCDAD3] bg-white text-[#111111] active:bg-[#F3F2EE]"
            >
              {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
            </button>
          )}
        </div>
      </div>
    );
  }

  // Chapter (section) strip
  const chapterStrip = (
    <div className="mb-0.5 grid grid-cols-5 items-end gap-1.5 sm:gap-2.5">
      {navMap.sections.map((sec, idx) => {
        const isActive = activeSection === sec.id;
        const chapterLabel = getSectionDisplayName(sec.id, sec.label);
        const content = (
          <>
            <span
              aria-hidden="true"
              className={`mb-0.5 block h-[2px] w-full transition-opacity duration-200 ${
                isActive ? 'opacity-100' : 'opacity-30 group-hover/chap:opacity-75'
              }`}
              style={{ backgroundColor: sec.markerColor }}
            />
            <span className="flex items-baseline justify-between gap-1">
              <span
                className={`truncate text-[10.5px] leading-tight transition-colors ${
                  isActive
                    ? 'font-semibold text-[#0A0A0A]'
                    : paperback
                      ? 'font-normal text-[#6B675E] group-hover/chap:text-[#0A0A0A]'
                      : 'font-medium text-[#6B6860] group-hover/chap:text-[#0A0A0A]'
                }`}
              >
                <span className="mr-1 font-mono text-[9px] text-[#6B6860] tabular-nums">
                  0{idx + 1}
                </span>
                {chapterLabel}
              </span>
              <span className="hidden font-mono text-[9px] text-[#6B6860] tabular-nums sm:inline">
                P.{String(sec.startSpreadPage + 1).padStart(2, '0')}
              </span>
            </span>
          </>
        );

        return (
          <button
            key={sec.id}
            type="button"
            onClick={() => onSelectSpread(sec.startSpreadPage)}
            aria-current={isActive ? 'location' : undefined}
            title={
              isVi
                ? `Chuyển tới ${chapterLabel} (P.${String(sec.startSpreadPage + 1).padStart(2, '0')})`
                : `Jump to ${paperback ? chapterLabel : sec.label} (P.${String(sec.startSpreadPage + 1).padStart(2, '0')})`
            }
            className="group/chap min-w-0 text-left transition-opacity cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A0A0A]"
          >
            {content}
          </button>
        );
      })}
    </div>
  );

  // Page name under the pointer, while hovering or dragging the slider
  const pagePreview = previewPage !== null && previewPct !== null && (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute z-30 -translate-x-1/2 whitespace-nowrap border border-[#111111]/20 bg-[#111111] px-2.5 py-1 text-[10px] text-white shadow-md ${
        autoHide ? 'bottom-full mb-1.5' : '-top-9'
      }`}
      style={{ left: `${Math.max(8, Math.min(92, previewPct))}%` }}
    >
      <span className="font-mono font-semibold tabular-nums">
        P.{String(previewPage + 1).padStart(2, '0')}
      </span>
      <span className="mx-1.5 text-white/45">·</span>
      <span className="text-white/80">
        {getSectionDisplayName(previewSection.id, previewSection.label)}
      </span>
      {getSpreadLabel && (
        <>
          <span className="mx-1.5 text-white/45">·</span>
          <span className="inline-block max-w-[220px] truncate align-bottom text-white/95">
            {getSpreadLabel(previewPage).replace(/^P\.\d+\s*·\s*/, '')}
          </span>
        </>
      )}
    </div>
  );

  const sliderTrack = (
    <>
      {/* Track rail with progress fill and proportional chapter ticks */}
      <div
        className={`relative w-full transition-[height] duration-150 ${
          autoHide && !isOpen ? 'h-[3px]' : 'h-[4px]'
        } ${trackBg}`}
      >
        {/* Active Progress Fill */}
        <div
          className="absolute inset-y-0 left-0 transition-[width] duration-100 ease-out"
          style={{
            width: `${progressPct}%`,
            backgroundColor: activeSecObj?.markerColor ?? '#0A0A0A',
          }}
        />

        {/* Proportional Chapter Start Ticks Along Track */}
        {navMap.sections.map((sec) => {
          const pct = (sec.startSpreadPage / maxIndex) * 100;
          const isPastOrCurrent = bookPage >= sec.startSpreadPage;
          return (
            <span
              key={`tick-${sec.id}`}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 h-2.5 w-[2px] -translate-x-1/2 -translate-y-1/2 transition-opacity"
              style={{
                left: `${pct}%`,
                backgroundColor: isPastOrCurrent ? sec.markerColor : '#B5B1A7',
              }}
            />
          );
        })}

        {/* Crisp Tactile Scrubber Thumb */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 transition-transform duration-150 ${
            autoHide
              ? isOpen ? 'h-3 w-2' : 'h-2.5 w-1.5'
              : isDragging ? 'h-4 w-2.5 scale-110' : 'h-3.5 w-2'
          } bg-[#0A0A0A] shadow-[0_1px_3px_rgba(0,0,0,0.28)]`}
          style={{ left: `${progressPct}%` }}
        />
      </div>

      {/* Accessible Full-Width Range Input */}
      <input
        type="range"
        min={0}
        max={totalSpreads - 1}
        step={1}
        value={bookPage}
        aria-label={isVi ? 'Kéo chọn trang catalogue' : 'Scrub catalogue spreads'}
        aria-valuetext={spreadLabel}
        onPointerDown={() => setIsDragging(true)}
        onPointerUp={() => setIsDragging(false)}
        onPointerCancel={() => setIsDragging(false)}
        onBlur={() => setIsDragging(false)}
        onChange={(e) => onSelectSpread(Number(e.target.value))}
        className="absolute inset-0 z-20 h-full w-full cursor-pointer opacity-0"
      />
    </>
  );

  // Current page, scroll hint and page count
  const readout = (
    <div
      className={`flex items-center justify-between gap-3 text-[10.5px] leading-none ${
        paperback ? 'text-[#6B675E]' : 'text-[#6F6C65]'
      }`}
    >
      <div className="flex min-w-0 items-center gap-2">
        <span
          aria-hidden="true"
          className="h-2.5 w-[2.5px] shrink-0"
          style={{ backgroundColor: activeSecObj?.markerColor ?? '#0A0A0A' }}
        />
        <span className="truncate font-mono text-[#171715]">{spreadLabel}</span>
      </div>

      <div className="flex shrink-0 items-center gap-3 font-mono text-[10px] tabular-nums">
        {!paperback && onToggleDemoMode && (
          <button
            type="button"
            onClick={onToggleDemoMode}
            aria-pressed={demoMode}
            title={
              isVi
                ? 'Bật/tắt Thứ Tự Demo (ưu tiên trang đủ ảnh lên trước)'
                : 'Toggle Demo Order (image-complete pages first; pages missing images last)'
            }
            className={`inline-flex items-center gap-1 border px-2 py-0.5 font-sans text-[10px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
              demoMode
                ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white'
                : 'border-[#DCDAD3] bg-white text-[#4A4843] hover:border-[#0A0A0A] hover:text-[#0A0A0A]'
            }`}
          >
            <Sparkles className="h-2.5 w-2.5" />
            <span>
              {isVi
                ? demoMode
                  ? 'Demo: Bật'
                  : 'Demo: Tắt'
                : `Demo: ${demoMode ? 'On' : 'Off'}`}
            </span>
          </button>
        )}
        <span className="hidden lg:inline">
          {isVi ? 'Cuộn trong trang sách để lật trang' : 'Scroll inside book to turn pages'}
        </span>
        <span className="font-semibold text-[#171715]">
          {String(bookPage + 1).padStart(2, '0')} / {String(totalSpreads).padStart(2, '0')}
        </span>
      </div>
    </div>
  );

  const sliderHoverHandlers = {
    onMouseMove: handleTrackPointerMove,
    onMouseLeave: () => {
      setHoverPage(null);
      setHoverPct(null);
    },
  };
  const barLabel = isVi ? 'Thanh tiến trình và điều hướng chương' : 'Catalogue progress and chapter navigation';

  if (autoHide) {
    return (
      <div
        role="group"
        aria-label={barLabel}
        className="relative z-[35] h-3 select-none"
        {...autoHideHandlers}
      >
        {/* Slides up over the page, so the book never resizes. Stays focusable while tucked away. */}
        <div
          className={`absolute -inset-x-1.5 bottom-0 border border-b-0 px-1.5 pt-2.5 pb-[22px] transition-[translate,opacity] duration-200 ease-out ${
            paperback
              ? 'border-[#D4CFC3] bg-[#FAF8F3] shadow-[0_-10px_28px_rgba(28,25,20,0.10)]'
              : 'border-[#DCDAD3] bg-white shadow-[0_-10px_28px_rgba(0,0,0,0.08)]'
          } ${isOpen ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-full opacity-0'}`}
        >
          {pagePreview}
          {readout}
          <div className="mt-2.5">{chapterStrip}</div>
        </div>

        <div
          className={`absolute inset-x-0 bottom-0 flex items-end pb-[5px] ${isOpen ? 'h-5' : 'h-3.5'}`}
          {...sliderHoverHandlers}
        >
          {sliderTrack}
        </div>
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label={barLabel}
      className={`mt-1 select-none border-t pt-1.5 ${
        paperback ? 'border-[#DCD7CC]' : 'border-[#E6E4DD]'
      }`}
    >
      {chapterStrip}
      <div className="relative flex h-5 items-center" {...sliderHoverHandlers}>
        {pagePreview}
        {sliderTrack}
      </div>
      {readout}
    </div>
  );
};
