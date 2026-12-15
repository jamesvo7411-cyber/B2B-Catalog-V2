import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Bookmark, Check } from 'lucide-react';
import type { GarmentItem, MediaSlot, MediaSlotKey } from '../types/catalogue';
import {
  displayBuyerProductTitle,
  getBuyerVisibleValue,
} from '../utils/productDisplay';
import {
  formatSpreadPageCode,
  getFabricFamilyName,
  type CatalogueNavigationMap,
} from '../utils/catalogueOrder';
import { getSwatchDisplayScale } from '../data/factoryFabricColors';
import { RunningHeader, SectionWayfinderBar } from './CatalogueNavigation';
import { MediaPlate } from './MediaPlate';
import { ColorSwatchList } from './ColorSwatchList';
import { SizeRunChips } from './SizeRunChips';
import {
  displayFabricComposition,
  hasIncompleteFabricComposition,
} from '../utils/productDisplay';
import { useLanguage } from '../i18n/LanguageContext';
import {
  translateCategory,
  translateComposition,
  translateFabricFamilyName,
  translateSlotBadgeLabel,
} from '../i18n/catalogueVi';
import { getLocalizedGarmentCopy } from '../i18n/garmentsVi';

interface ProductShowcasePageProps {
  garment: GarmentItem;
  garments: GarmentItem[];
  navMap?: CatalogueNavigationMap;
  demoMode?: boolean;
  onToggleDemoMode?: () => void;
  shortlist?: string[];
  onToggleShortlist?: (id: string) => void;
  onSelectSpread?: (pageIndex: number) => void;
  onSelectGarment: (index: number) => void;
  onSelectFabricCode: (fabricCode: string) => void;
  onInspectMedia: (slot: MediaSlot, titleLabel: string, garmentTitle: string) => void;
}

function getBalancedDetailGrid(count: number): { gridClass: string; aspectClass: string } {
  if (count === 1) return { gridClass: 'grid-cols-1', aspectClass: 'aspect-[16/9] w-full bg-[#F5F4F0]' };
  if (count === 3) return { gridClass: 'grid-cols-3', aspectClass: 'aspect-[4/3] w-full bg-[#F5F4F0]' };
  return { gridClass: 'grid-cols-2', aspectClass: 'aspect-[16/10] w-full bg-[#F5F4F0]' };
}

export const ProductShowcasePage: React.FC<ProductShowcasePageProps> = ({
  garment,
  garments,
  navMap,
  demoMode = false,
  onToggleDemoMode,
  shortlist = [],
  onToggleShortlist,
  onSelectSpread,
  onSelectGarment,
  onSelectFabricCode,
  onInspectMedia,
}) => {
  const { lang } = useLanguage();
  const isVi = lang === 'vi';
  const locCopy = getLocalizedGarmentCopy(garment, lang);
  const displayTitle = displayBuyerProductTitle(locCopy.title);
  const orderedGarments = navMap?.orderedGarments ?? garments;
  const currentPos = Math.max(
    0,
    orderedGarments.findIndex((item) => item.id === garment.id)
  );
  const spreadIdx = navMap?.garmentPageById.get(garment.id);
  const spreadPadded =
    spreadIdx !== undefined
      ? String(spreadIdx + 1).padStart(2, '0')
      : String(garment.index).padStart(2, '0');
  const sectionId = garment.gender === 'Women' ? 'women' : 'men';
  const sectionStartPage = navMap?.sections.find((s) => s.id === sectionId)?.startSpreadPage;
  const categoryStartPage = navMap?.categoryRanges.find(
    (c) => c.name === garment.category
  )?.firstPage;
  const fabricSpreadIdx = navMap?.fabricPageByCode.get(garment.specs.fabricRollRef);
  const fabricPageLabel =
    fabricSpreadIdx !== undefined ? formatSpreadPageCode(fabricSpreadIdx) : undefined;
  const fabricFamilyName = isVi
    ? translateFabricFamilyName(garment.specs.fabricRollRef, 'vi')
    : getFabricFamilyName(garment.specs.fabricRollRef);
  const isShortlisted = shortlist.includes(garment.id);

  const paddedNumber = String(garment.index).padStart(2, '0');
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
  const detailLayout = getBalancedDetailGrid(visibleStudioDetailSlots.length);
  const hasHeroAsset =
    Boolean(garment.media.hero.url || garment.media.hero.fallbackUrl) &&
    !unavailableSlots.hero;
  const fabricSiblings = orderedGarments.filter(
    (item) =>
      item.id !== garment.id &&
      item.specs.fabricRollRef.toLowerCase() === garment.specs.fabricRollRef.toLowerCase()
  );
  const buyerColorways = garment.colorways.filter(
    (color) =>
      getBuyerVisibleValue(color) && !color.toLowerCase().includes('pending')
  );
  const prevGarment =
    orderedGarments[(currentPos - 1 + orderedGarments.length) % orderedGarments.length] ?? garment;
  const nextGarment =
    orderedGarments[(currentPos + 1) % orderedGarments.length] ?? garment;

  const visibleComposition =
    !hasIncompleteFabricComposition(garment.dataFlags) &&
    getBuyerVisibleValue(garment.specs.composition)
      ? displayFabricComposition(translateComposition(garment.specs.composition, lang))
      : '';

  const heroTopLockup = (
    <div className="space-y-2.5">
      <RunningHeader
        sectionId={sectionId}
        categoryLabel={translateCategory(garment.category, lang)}
        pageLabel={`P.${spreadPadded}A`}
        rightContext={garment.sku}
        overImage={hasHeroAsset}
        onSectionClick={
          onSelectSpread && sectionStartPage !== undefined
            ? () => onSelectSpread(sectionStartPage)
            : undefined
        }
        onCategoryClick={
          onSelectSpread && categoryStartPage !== undefined
            ? () => onSelectSpread(categoryStartPage)
            : undefined
        }
      />
      <div className="flex items-start justify-between gap-3 [text-shadow:0_1px_10px_rgba(247,246,242,0.92)]">
        <span className="block font-serif text-4xl font-light leading-[0.86] tracking-tight text-[#111111] tabular-nums sm:text-5xl">
          {paddedNumber}
        </span>
        {onToggleShortlist && (
          <button
            type="button"
            onClick={() => onToggleShortlist(garment.id)}
            className={`pointer-events-auto inline-flex items-center gap-1 border px-2 py-1 text-[9.5px] font-medium transition-colors cursor-pointer ${
              isShortlisted
                ? 'border-[#111111] bg-[#111111] text-white'
                : 'border-[#DCDAD3] bg-white/95 text-[#33322F] hover:border-[#111111] hover:text-[#111111]'
            }`}
          >
            {isShortlisted ? <Check className="h-2.5 w-2.5" /> : <Bookmark className="h-2.5 w-2.5" />}
            <span>{isShortlisted ? (isVi ? 'Đã lưu' : 'Saved') : isVi ? 'Lưu mẫu' : 'Save style'}</span>
          </button>
        )}
      </div>
    </div>
  );

  const heroBottomCard = (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <h1 className="font-serif text-[26px] font-normal leading-[1.04] tracking-tight text-[#0A0A0A] sm:text-[30px]">
          {displayTitle}
        </h1>
        <span className="shrink-0 font-mono text-[10.5px] font-semibold tracking-[0.14em] text-[#3E3C37] tabular-nums">
          {garment.sku}
        </span>
      </div>
      <p className="mt-1 truncate text-xs text-[#3B3935]">
        <span className="font-medium text-[#171614]">{fabricFamilyName}</span>
        {visibleComposition ? (
          <span className="text-[#4E4C47]"> · {visibleComposition}</span>
        ) : null}
      </p>
    </div>
  );

  return (
    <section className="min-h-[calc(100vh-9rem)] bg-[#F4F3EF] px-3 py-5 sm:px-6 sm:py-6 lg:px-10">
      <div className="mx-auto max-w-[1380px]">
        {navMap && onSelectSpread && (
          <SectionWayfinderBar
            activeSection={sectionId}
            activeCategory={garment.category}
            navMap={navMap}
            demoMode={demoMode}
            onToggleDemoMode={onToggleDemoMode}
            onSelectSpread={onSelectSpread}
          />
        )}

        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectGarment(prevGarment.index)}
              aria-label={isVi ? 'Mẫu trước' : 'Previous product'}
              className="inline-flex h-8 w-8 items-center justify-center border border-[#DCDAD3] bg-white text-[#111111] transition-colors hover:border-[#111111] cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <label className="sr-only" htmlFor="showcase-product-select">
              {isVi ? 'Chọn mẫu thiết kế' : 'Choose product'}
            </label>
            <select
              id="showcase-product-select"
              value={garment.index}
              onChange={(event) => onSelectGarment(Number(event.target.value))}
              className="max-w-[min(60vw,360px)] border border-[#DCDAD3] bg-white px-3 py-1.5 font-mono text-[11px] text-[#111111] focus:border-[#111111] focus:outline-none cursor-pointer"
            >
              {orderedGarments.map((item) => {
                const itemTitle = displayBuyerProductTitle(getLocalizedGarmentCopy(item, lang).title);
                return (
                  <option key={item.id} value={item.index}>
                    {String(item.index).padStart(2, '0')} · {item.sku} — {itemTitle}
                  </option>
                );
              })}
            </select>
            <button
              type="button"
              onClick={() => onSelectGarment(nextGarment.index)}
              aria-label={isVi ? 'Mẫu tiếp theo' : 'Next product'}
              className="inline-flex h-8 w-8 items-center justify-center border border-[#DCDAD3] bg-white text-[#111111] transition-colors hover:border-[#111111] cursor-pointer"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <span className="font-mono text-[10px] text-[#66645F] tabular-nums">
            P.{spreadPadded} · {isVi ? 'Mẫu' : 'Style'} {String(currentPos + 1).padStart(2, '0')} / {String(orderedGarments.length).padStart(2, '0')}
          </span>
        </div>

        <article className="grid overflow-hidden border border-[#E2E0DA] bg-white shadow-[0_18px_54px_rgba(25,24,21,0.08)] md:min-h-[min(78vh,860px)] md:grid-cols-2">
          <div className="relative flex min-h-[540px] min-w-0 flex-col border-b border-[#E8E6E0] bg-[#FAF9F5] md:min-h-full md:border-b-0 md:border-r">
            {hasHeroAsset ? (
              <MediaPlate
                slotKey="hero"
                slot={garment.media.hero}
                aspectClass="h-full w-full flex-1 bg-[#F5F4F0]"
                titleLabel={translateSlotBadgeLabel('Primary image', lang)}
                editMode={false}
                compact
                fullHeight
                editable={false}
                showBlankGuides={false}
                topOverlay={heroTopLockup}
                imageOverlay={heroBottomCard}
                overlayMode="card"
                onImageUnavailable={markSlotUnavailable}
                onInspect={(slot, label) => onInspectMedia(slot, label, displayTitle)}
              />
            ) : (
              <div className="flex h-full w-full flex-1 flex-col justify-between bg-[#FAF9F5] p-5 sm:p-6">
                {heroTopLockup}
                <div className="my-auto py-8 text-center">
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#77756F]">
                    {displayTitle}
                  </p>
                  <p className="mt-1 font-serif text-lg italic text-[#55534E]">
                    {garment.sku} · {garment.specs.fabricRollRef}
                  </p>
                </div>
                <div className="pt-2">{heroBottomCard}</div>
              </div>
            )}
          </div>

          <div className="flex min-w-0 flex-col justify-between gap-4 p-5 sm:p-8 lg:p-9">
            <RunningHeader
              sectionId={sectionId}
              categoryLabel={isVi ? 'Chi Tiết & Chất Liệu' : 'Details & Material'}
              pageLabel={`P.${spreadPadded}B`}
              rightContext={garment.sku}
              onSectionClick={
                onSelectSpread && sectionStartPage !== undefined
                  ? () => onSelectSpread(sectionStartPage)
                  : undefined
              }
            />

            {(visibleStudioDetailSlots.length > 0 || hasSwatchAsset) && (
              <section className="space-y-3.5 border-b border-[#E8E6E0] pb-4">
                {visibleStudioDetailSlots.length > 0 && (
                  <div className={`grid gap-3 ${detailLayout.gridClass}`}>
                    {visibleStudioDetailSlots.map(({ key, label }) => {
                      const slot = garment.media[key];
                      const hasLoadedAsset =
                        Boolean(slot.url || slot.fallbackUrl) && !unavailableSlots[key];
                      return hasLoadedAsset ? (
                        <div key={key} className="min-w-0">
                          <MediaPlate
                            slotKey={key}
                            slot={slot}
                            aspectClass={detailLayout.aspectClass}
                            titleLabel={`${garment.sku} ${translateSlotBadgeLabel(label, lang)}`}
                            editMode={false}
                            compact
                            editable={false}
                            showBlankGuides={false}
                            onImageUnavailable={markSlotUnavailable}
                            onInspect={(s, lbl) => onInspectMedia(s, lbl, displayTitle)}
                          />
                        </div>
                      ) : null;
                    })}
                  </div>
                )}
                {hasSwatchAsset && (
                  <div className="grid grid-cols-[128px_minmax(0,1fr)] items-center gap-4 border-t border-[#EFECE6] pt-3">
                    <div className="h-[100px] w-[128px] overflow-hidden border border-[#E5E3DC]">
                      <MediaPlate
                        slotKey="swatch"
                        slot={garment.media.swatch}
                        aspectClass="h-full w-full"
                        titleLabel={`${garment.sku} ${translateSlotBadgeLabel('Fabric Drape', lang)}`}
                        editMode={false}
                        compact
                        fullHeight
                        displayScale={getSwatchDisplayScale(
                          garment.specs.fabricRollRef,
                          garment.media.swatch.url || garment.media.swatch.fallbackUrl
                        )}
                        editable={false}
                        showBlankGuides={false}
                        onImageUnavailable={markSlotUnavailable}
                        onInspect={(s, lbl) => onInspectMedia(s, lbl, displayTitle)}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectFabricCode(garment.specs.fabricRollRef)}
                          className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#111111] underline decoration-[#B8B5AD] underline-offset-2 hover:decoration-[#111111] cursor-pointer"
                        >
                          {isVi ? 'Vải' : 'Fabric'} {garment.specs.fabricRollRef}
                          {fabricPageLabel
                            ? isVi
                              ? ` · Thư viện ${fabricPageLabel} →`
                              : ` · Library ${fabricPageLabel} →`
                            : ''}
                        </button>
                        <span className="font-mono text-[9.5px] text-[#55534E] tabular-nums">
                          {[
                            getBuyerVisibleValue(garment.specs.weightGsm),
                            getBuyerVisibleValue(garment.specs.fabricWidth),
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      </div>
                      <p className="mt-1 truncate font-mono text-[8.5px] uppercase tracking-[0.08em] text-[#66645F]">
                        {fabricFamilyName}
                      </p>
                      <p className="mt-1 line-clamp-2 font-serif text-sm text-[#1F1E1B]">
                        {locCopy.stretchFeelNote}
                      </p>
                    </div>
                  </div>
                )}
              </section>
            )}

            <section className="flex flex-1 flex-col justify-between gap-4">
              <div>
                <p className="font-serif text-lg italic leading-snug text-[#1F1E1B]">
                  {locCopy.summary}
                </p>
                {locCopy.keyFeatures.length > 0 && (
                  <ul className="mt-3 grid grid-cols-1 gap-x-5 gap-y-2 sm:grid-cols-2">
                    {locCopy.keyFeatures.map((feat, idx) => (
                      <li
                        key={idx}
                        className="flex items-baseline gap-2 text-xs leading-snug text-[#292824]"
                      >
                        <span aria-hidden="true" className="font-mono text-[10px] text-[#8E8B84]">
                          —
                        </span>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="border-t border-[#E8E6E0] pt-4">
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-baseline gap-2">
                    <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#55534E]">
                      {isVi ? 'Bảng Màu' : 'Colorways'}
                    </h3>
                    <span className="font-mono text-[10px] text-[#77756F] tabular-nums">
                      {buyerColorways.length}{' '}
                      {isVi ? 'màu' : buyerColorways.length === 1 ? 'shade' : 'shades'}
                    </span>
                  </div>
                  <SizeRunChips sizeRun={garment.specs.sizeRun} size="md" />
                </div>
                <ColorSwatchList
                  colorways={garment.colorways}
                  fabricCode={garment.specs.fabricRollRef}
                  editorial
                  showPendingColorways={false}
                />
                {fabricSiblings.length > 0 && (
                  <p className="mt-3 border-t border-[#EFECE6] pt-2.5 text-xs text-[#66645F]">
                    <span>{isVi ? 'Mẫu cùng chất liệu: ' : 'Related styles: '}</span>
                    {fabricSiblings.map((sibling, index) => {
                      const siblingSpread = navMap?.garmentPageById.get(sibling.id);
                      const siblingPageLabel =
                        siblingSpread !== undefined
                          ? `P.${String(siblingSpread + 1).padStart(2, '0')}`
                          : '';
                      return (
                        <React.Fragment key={sibling.id}>
                          {index > 0 && <span className="mx-1.5">·</span>}
                          <button
                            type="button"
                            onClick={() => onSelectGarment(sibling.index)}
                            className="font-mono text-[#292824] underline decoration-[#D4D1CA] underline-offset-2 hover:decoration-[#111111] cursor-pointer"
                          >
                            {sibling.sku}
                            {siblingPageLabel ? ` (${siblingPageLabel})` : ''}
                          </button>
                        </React.Fragment>
                      );
                    })}
                  </p>
                )}
              </div>
            </section>
          </div>
        </article>
      </div>
    </section>
  );
};
