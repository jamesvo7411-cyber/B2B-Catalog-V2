import React, { useState } from 'react';
import { Globe, Mail, Phone } from 'lucide-react';
import { CataloguePhoto } from './CataloguePhoto';
import type { CatalogueMetadata } from '../types/catalogue';
import {
  BRAND_LOGO_PATH,
  CLOSING_ATELIER_ILLUSTRATION,
  CLOSING_TAILOR_VIGNETTE,
  ORDER_MINIMUMS,
} from '../data/garments';
import { useDisplayMediaUrl } from '../utils/mobileMedia';
import { useLanguage } from '../i18n/LanguageContext';
import { ORDER_MINIMUMS_VI, SIZE_CHART_VI, THANK_YOU_VI } from '../i18n/catalogueVi';

export interface SizeChartRow {
  size: string;
  col1: string;
  col2: string;
  col3: string;
  weight: string;
  height: string;
}

export const WOMENS_SCRUBS_TOP: SizeChartRow[] = [
  { size: 'XXS', col1: '35', col2: '87', col3: '61', weight: '45-49', height: '148-152' },
  { size: 'XS', col1: '36', col2: '92', col3: '62', weight: '50-54', height: '153-157' },
  { size: 'S', col1: '38', col2: '97', col3: '63', weight: '55-59', height: '158-162' },
  { size: 'M', col1: '39', col2: '102', col3: '64', weight: '60-64', height: '163-167' },
  { size: 'L', col1: '41', col2: '108', col3: '65', weight: '65-69', height: '168-172' },
  { size: 'XL', col1: '43', col2: '114', col3: '67', weight: '70-74', height: '173-177' },
  { size: 'XXL', col1: '45', col2: '121', col3: '68', weight: '75+', height: '177+' },
];

export const WOMENS_SCRUBS_PANTS: SizeChartRow[] = [
  { size: 'XXS', col1: '65', col2: '94', col3: '98', weight: '45-49', height: '148-152' },
  { size: 'XS', col1: '70', col2: '99', col3: '100', weight: '50-54', height: '153-157' },
  { size: 'S', col1: '75', col2: '104', col3: '102', weight: '55-59', height: '158-162' },
  { size: 'M', col1: '80', col2: '109', col3: '103', weight: '60-64', height: '163-167' },
  { size: 'L', col1: '86', col2: '115', col3: '104', weight: '65-69', height: '168-172' },
  { size: 'XL', col1: '91', col2: '121', col3: '105', weight: '70-74', height: '173-177' },
  { size: 'XXL', col1: '96', col2: '128', col3: '106', weight: '75+', height: '177+' },
];

export const MENS_SCRUBS_TOP: SizeChartRow[] = [
  { size: 'XXS', col1: '43', col2: '99', col3: '68', weight: '48-53', height: '154-158' },
  { size: 'XS', col1: '44', col2: '104', col3: '69', weight: '54-59', height: '159-163' },
  { size: 'S', col1: '45', col2: '109', col3: '70', weight: '60-65', height: '164-168' },
  { size: 'M', col1: '47', col2: '114', col3: '71', weight: '66-71', height: '169-173' },
  { size: 'L', col1: '49', col2: '121', col3: '72', weight: '72-77', height: '174-178' },
  { size: 'XL', col1: '50', col2: '127', col3: '74', weight: '78-83', height: '179-183' },
  { size: 'XXL', col1: '52', col2: '133', col3: '75', weight: '84+', height: '184+' },
];

export const MENS_SCRUBS_PANTS: SizeChartRow[] = [
  { size: 'XXS', col1: '67', col2: '95', col3: '100', weight: '48-53', height: '154-158' },
  { size: 'XS', col1: '72', col2: '100', col3: '102', weight: '54-59', height: '159-163' },
  { size: 'S', col1: '77', col2: '105', col3: '104', weight: '60-65', height: '164-168' },
  { size: 'M', col1: '83', col2: '110', col3: '106', weight: '66-71', height: '169-173' },
  { size: 'L', col1: '88', col2: '117', col3: '107', weight: '72-77', height: '174-178' },
  { size: 'XL', col1: '93', col2: '123', col3: '108', weight: '78-83', height: '179-183' },
  { size: 'XXL', col1: '98', col2: '130', col3: '110', weight: '84+', height: '184+' },
];

interface SizeTableBlockProps {
  title: string;
  headers: [string, string, string, string, string, string];
  rows: SizeChartRow[];
  compact?: boolean;
}

const SizeTableBlock: React.FC<SizeTableBlockProps> = ({
  title,
  headers,
  rows,
  compact = false,
}) => (
  <div>
    <h3
      className={`text-center font-serif font-normal tracking-tight text-[#141413] ${
        compact ? 'mb-1 text-[17px]' : 'mb-1.5 text-[20px] sm:text-[22px]'
      }`}
    >
      {title}
    </h3>
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-center tabular-nums">
        <thead>
          <tr className="border-b border-dotted border-[#5A5853] text-[9.5px] font-semibold text-[#141413]">
            {headers.map((header, idx) => (
              <th
                key={header}
                className={`px-1 py-1 font-semibold leading-tight ${
                  idx < headers.length - 1 ? 'border-r border-dotted border-[#7C7972]' : ''
                }`}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.size}
              className="text-[10.5px] text-[#22211F] transition-colors hover:bg-[#FAF9F5]"
            >
              <td className="border-r border-dotted border-[#7C7972] px-1 py-0.5 font-semibold text-[#141413]">
                {row.size}
              </td>
              <td className="border-r border-dotted border-[#7C7972] px-1 py-0.5">
                {row.col1}
              </td>
              <td className="border-r border-dotted border-[#7C7972] px-1 py-0.5">
                {row.col2}
              </td>
              <td className="border-r border-dotted border-[#7C7972] px-1 py-0.5">
                {row.col3}
              </td>
              <td className="border-r border-dotted border-[#7C7972] px-1 py-0.5">
                {row.weight}
              </td>
              <td className="px-1 py-0.5">{row.height}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);

export const SizeChartLeafBody: React.FC<{
  gender: 'Women' | 'Men';
  compact?: boolean;
}> = ({ gender, compact = false }) => {
  const { lang } = useLanguage();
  const isVi = lang === 'vi';
  const isWomen = gender === 'Women';
  const topRows = isWomen ? WOMENS_SCRUBS_TOP : MENS_SCRUBS_TOP;
  const pantsRows = isWomen ? WOMENS_SCRUBS_PANTS : MENS_SCRUBS_PANTS;

  return (
    <div className="flex min-h-0 flex-1 flex-col justify-between">
      <div>
        <div className="mb-2 flex items-center justify-between gap-3">
          <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] text-[#141413]">
            DREAM TOMORROW
          </span>
          <img
            src={BRAND_LOGO_PATH}
            alt="DT"
            className="h-4 w-auto object-contain"
          />
        </div>
        <h2
          className={`font-serif font-normal leading-[1.06] tracking-tight text-[#141413] ${
            compact ? 'text-[22px]' : 'text-[26px] sm:text-[28px]'
          }`}
        >
          {isVi
            ? isWomen
              ? SIZE_CHART_VI.womenTitleLine1
              : SIZE_CHART_VI.menTitleLine1
            : isWomen
              ? "Women's"
              : "Men's"}
          <br />
          {isVi
            ? isWomen
              ? SIZE_CHART_VI.womenTitleLine2
              : SIZE_CHART_VI.menTitleLine2
            : 'Size Chart'}
        </h2>
      </div>

      <div className={compact ? 'my-3 space-y-3.5' : 'my-2.5 space-y-4'}>
        <SizeTableBlock
          title={isVi ? SIZE_CHART_VI.topTableTitle : 'Tops, Polos & Tees'}
          headers={
            isVi
              ? SIZE_CHART_VI.topHeaders
              : ['Size', 'Shoulder (cm)', 'Chest (cm)', 'Length (cm)', 'Weight (kg)', 'Height (cm)']
          }
          rows={topRows}
          compact={compact}
        />
        <SizeTableBlock
          title={isVi ? SIZE_CHART_VI.bottomTableTitle : 'Trousers, Shorts & Skirts'}
          headers={
            isVi
              ? SIZE_CHART_VI.bottomHeaders
              : ['Size', 'Waist (cm)', 'Hip (cm)', 'Length (cm)', 'Weight (kg)', 'Height (cm)']
          }
          rows={pantsRows}
          compact={compact}
        />
      </div>

      <p className="pt-1 text-[9.5px] font-medium text-[#3F3E3A]">
        {isVi
          ? SIZE_CHART_VI.tolerance
          : 'Measurement Tolerance: ±3 cm · Graded on regular casualwear blocks'}
      </p>
    </div>
  );
};

export const ColophonLeafBody: React.FC<{
  meta: CatalogueMetadata;
  isPrintSheet?: boolean;
}> = ({ meta, isPrintSheet = false }) => {
  const { lang } = useLanguage();
  const isVi = lang === 'vi';
  const displayMediaUrl = useDisplayMediaUrl();
  const [plateError, setPlateError] = useState(false);

  const specRows = isVi
    ? [
        { label: 'BỘ SƯU TẬP', value: '43 Thiết Kế Nam & Nữ' },
        { label: 'KHO VẢI MILL', value: '15 Dòng Vải Kiểm Định' },
        { label: 'NĂNG LỰC', value: 'CM · OEM · ODM' },
        { label: 'MOQ TỐI THIỂU', value: 'Từ 300 sp (Vải có sẵn)' },
      ]
    : [
        { label: 'LINE BOOK', value: '43 Men’s & Women’s Styles' },
        { label: 'MILL ARCHIVE', value: '15 Verified Fabric Families' },
        { label: 'PRODUCTION', value: 'CM · OEM · ODM' },
        { label: 'STARTING MOQ', value: 'From 300 pcs (Stock Fabric)' },
      ];

  const orderMinimums = isVi ? ORDER_MINIMUMS_VI : ORDER_MINIMUMS;
  const plateSrc = displayMediaUrl(CLOSING_ATELIER_ILLUSTRATION);

  return (
    <div className="flex min-h-0 flex-1 flex-col justify-between gap-2.5 py-0.5">
      {/* Archival Atelier Illustration Plate */}
      <div className="flex min-h-0 flex-1 flex-col">
        <div
          className={`relative min-h-0 w-full flex-1 overflow-hidden border border-[#E6E4DE] bg-[#FAF9F5] ${
            isPrintSheet ? 'max-h-[240px] min-h-[150px]' : 'max-h-[270px] min-h-[150px]'
          }`}
        >
          {!plateError ? (
            <CataloguePhoto
              src={plateSrc}
              fullSrc={CLOSING_ATELIER_ILLUSTRATION}
              alt={
                isVi
                  ? 'Minh họa xưởng may mẫu, giá treo trang phục và bảng vải Dream Tomorrow'
                  : 'Dream Tomorrow tailoring atelier valet, woven suiting bolts, and swatch book illustration'
              }
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setPlateError(true)}
              className="absolute inset-0 h-full w-full scale-[1.14] object-cover object-center"
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 py-8 text-center">
              <img src={BRAND_LOGO_PATH} alt="DT" className="h-12 w-auto object-contain opacity-85" />
              <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#77756F]">
                Dream Tomorrow · Atelier Plate
              </span>
            </div>
          )}

          {/* Architectural Corner Registration Marks */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2.5 left-2.5 z-10 h-2.5 w-2.5 border-t border-l border-[#141413]/30"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2.5 right-2.5 z-10 h-2.5 w-2.5 border-t border-r border-[#141413]/30"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 h-2.5 w-2.5 border-b border-l border-[#141413]/30"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2.5 right-2.5 z-10 h-2.5 w-2.5 border-b border-r border-[#141413]/30"
          />
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 font-mono text-[8.5px] uppercase tracking-[0.15em] text-[#6B6860]">
          <span>
            {isVi
              ? 'Hình 02 · Giá treo may đo & kho vải mẫu'
              : 'Fig. 02 · Archival Atelier Valet & Mill Study'}
          </span>
          <span>{isVi ? 'Chuyên San 01' : 'Series 01 · Monograph'}</span>
        </div>
      </div>

      {/* Colophon Identity & Technical Specification Ledger */}
      <div className="shrink-0 border-t border-[#E6E4DE] pt-3">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-[8.5px] uppercase tracking-[0.18em] text-[#6B6860]">
              {isVi ? 'Hồ Sơ Năng Lực & Ấn Phẩm' : 'Atelier Colophon & Capability'}
            </p>
            <h2 className="mt-0.5 font-serif text-[26px] font-normal leading-tight tracking-tight text-[#141413]">
              Dream Tomorrow
            </h2>
          </div>
          <img
            src={BRAND_LOGO_PATH}
            alt="DT"
            className="mt-0.5 h-8 w-auto shrink-0 object-contain opacity-90"
          />
        </div>

        <p className="mt-2 max-w-[52ch] text-[10.5px] leading-relaxed text-[#4F4D47]">
          {isVi
            ? 'Gia công trọn gói trên 15 dòng vải dệt kim và vải tây tuyển chọn, đáp ứng chuẩn mực cho trang phục thường ngày, bộ sưu tập bán lẻ và đồng phục doanh nghiệp.'
            : 'Full-package apparel manufacturing across 15 verified knit & suiting fabric families, tailored for casualwear essentials, retail capsules, and corporate programs.'}
        </p>

        <dl className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-1.5 border-t border-[#ECEAE3] pt-2">
          {specRows.map((row) => (
            <div key={row.label} className="min-w-0">
              <dt className="font-mono text-[8px] uppercase tracking-[0.15em] text-[#6B6860]">
                {row.label}
              </dt>
              <dd className="mt-0.5 truncate text-[10.5px] font-medium text-[#141413]">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-2.5 border-t border-[#ECEAE3] pt-2.5">
          <p className="mb-1.5 font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#6B6860]">
            {isVi ? 'Số Lượng Đặt Hàng Tối Thiểu (MOQ)' : 'Order Minimums (MOQ)'}
          </p>
          <table className="w-full table-fixed border-collapse text-left text-[10px] leading-[1.45] tracking-[0.005em]">
            <colgroup>
              <col className="w-[38%]" />
              <col className="w-[62%]" />
            </colgroup>
            <thead>
              <tr className="border-b border-[#E3E0D8] font-mono text-[8px] uppercase tracking-[0.12em] text-[#6B6860]">
                <th className="pt-0.5 pb-1 pr-5 font-medium">{isVi ? 'Trường Hợp' : 'Case'}</th>
                <th className="pt-0.5 pb-1 font-medium">{isVi ? 'Tối Thiểu' : 'Minimum'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EDE6]">
              {orderMinimums.map((row) => (
                <tr key={row.caseLabel}>
                  <td className="py-1.5 pr-5 align-top font-medium text-[#141413] break-words">
                    {row.caseLabel}
                  </td>
                  <td className="py-1.5 align-top text-[#4F4D47] tabular-nums break-words">
                    {row.minimum}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-2 border-t border-[#EFECE6] pt-2 font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#77756F]">
          {meta.edition}
        </p>
      </div>
    </div>
  );
};

export const ThankYouLeafBody: React.FC<{
  meta: CatalogueMetadata;
  canInteract: boolean;
}> = ({ meta, canInteract }) => {
  const { lang } = useLanguage();
  const isVi = lang === 'vi';
  const displayMediaUrl = useDisplayMediaUrl();
  const [vignetteError, setVignetteError] = useState(false);
  const phone = meta.contactPhone ?? '0392 52 68 52';
  const email = meta.contactEmail || 'contact@dtuniforms.com';
  const websiteLabel =
    meta.showroomUrl.replace(/^https?:\/\//i, '').replace(/\/+$/, '') || 'www.dtuniforms.com';

  const nextSteps = isVi
    ? THANK_YOU_VI.nextSteps
    : [
        {
          num: '01',
          title: 'Strike-Offs & Samples',
          detail: 'Proto fits, fabric lab dips & trim approvals',
        },
        {
          num: '02',
          title: '15 Textile Programs',
          detail: 'Piqué knits, cotton jersey & suiting twills',
        },
        {
          num: '03',
          title: 'CM / OEM / ODM Runs',
          detail: 'From 300 pcs stock · 1,500–3,000 dyed / mill',
        },
      ];

  const vignetteSrc = displayMediaUrl(CLOSING_TAILOR_VIGNETTE);

  return (
    <div className="flex min-h-0 flex-1 flex-col justify-between py-2">
      {/* Top Atelier Signature Bar */}
      <div className="flex items-center justify-between border-b border-[#E7E4DC] pb-3">
        <div className="flex items-center gap-2.5">
          <img
            src={BRAND_LOGO_PATH}
            alt="DT"
            className="h-5 w-auto object-contain"
          />
          <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-[#5F5D57]">
            {isVi ? THANK_YOU_VI.seriesLabel : 'D.T Apparel · Series 01'}
          </span>
        </div>
        <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#6B6860]">
          {isVi ? THANK_YOU_VI.closingFolio : 'Closing Folio'}
        </span>
      </div>

      {/* Asymmetric Editorial Closing Statement */}
      <div className="my-auto py-3">
        <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#6B6860]">
          {isVi ? THANK_YOU_VI.eyebrow : 'Dream Tomorrow · Manufacturing Partner'}
        </p>
        <h2 className="mt-2 max-w-[15ch] font-serif text-[32px] font-normal leading-[1.03] tracking-tight text-[#141413] sm:text-[38px]">
          {isVi ? THANK_YOU_VI.heading : 'Tailored for Every Day, Built to Your Line.'}
        </h2>
        <p className="mt-2.5 max-w-[44ch] text-[11px] leading-relaxed text-[#4F4D47]">
          {isVi
            ? THANK_YOU_VI.body
            : 'Thank you for reviewing our 43-style casualwear and textile catalogue. Share a style code or fabric reference to initiate sample yardage, custom colorways, or tech-pack costing.'}
        </p>

        {/* Three-Column Next-Step Ledger */}
        <div className="mt-5 grid grid-cols-3 gap-3 border-y border-[#E7E4DC] py-3">
          {nextSteps.map((step) => (
            <div key={step.num} className="min-w-0">
              <p className="font-mono text-[8.5px] font-semibold tracking-[0.14em] text-[#6B6860] tabular-nums">
                {step.num}
              </p>
              <p className="mt-1 text-[10.5px] font-semibold leading-snug text-[#141413]">
                {step.title}
              </p>
              <p className="mt-0.5 text-[9px] leading-snug text-[#63605A]">
                {step.detail}
              </p>
            </div>
          ))}
        </div>

        {/* Horizontal Atelier Detail Illustration Strip */}
        {!vignetteError && (
          <div className="mt-4">
            <div className="relative h-[126px] w-full overflow-hidden border border-[#EAE8E3] bg-[#FAF9F5]">
              <CataloguePhoto
                src={vignetteSrc}
                fullSrc={CLOSING_TAILOR_VIGNETTE}
                alt={
                  isVi
                    ? 'Minh họa cổ áo dệt kim, kéo cắt rập, thước dây, nút sừng và bảng mẫu vải'
                    : 'Fine-line atelier study of folded rib polo collar, tailoring shears, measuring tape, buttons, and textile swatch cards'
                }
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setVignetteError(true)}
                className="h-full w-full scale-[1.04] object-cover object-center"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-2 left-2 h-2 w-2 border-t border-l border-[#141413]/25"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-2 right-2 h-2 w-2 border-t border-r border-[#141413]/25"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2 left-2 h-2 w-2 border-b border-l border-[#141413]/25"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2 right-2 h-2 w-2 border-b border-r border-[#141413]/25"
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between font-mono text-[8px] uppercase tracking-[0.16em] text-[#6B6860]">
              <span>
                {isVi
                  ? 'Chi Tiết May Đo · Cổ Áo, Kéo Rập & Bảng Vải'
                  : 'Atelier Details · Collar, Shears & Swatch Cards'}
              </span>
              <span>DT · 01</span>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Direct Inquiry Ledger */}
      <div className="border-t border-[#141413]/15 pt-3">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5 text-[10.5px] text-[#2B2A27]">
            <p className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-[#6B6860]">
              {isVi ? THANK_YOU_VI.deskLabel : 'Direct Merchandising Desk'}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-3 w-3 shrink-0 text-[#595751]" />
                {canInteract ? (
                  <a
                    href={`tel:${phone.replace(/\s+/g, '')}`}
                    className="tabular-nums underline decoration-transparent underline-offset-4 transition-colors hover:text-[#0A0A0A] hover:decoration-[#0A0A0A]"
                  >
                    {phone}
                  </a>
                ) : (
                  <span className="tabular-nums">{phone}</span>
                )}
              </span>

              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3 w-3 shrink-0 text-[#595751]" />
                {canInteract ? (
                  <a
                    href={`mailto:${email}`}
                    className="underline decoration-transparent underline-offset-4 transition-colors hover:text-[#0A0A0A] hover:decoration-[#0A0A0A]"
                  >
                    {email}
                  </a>
                ) : (
                  <span>{email}</span>
                )}
              </span>

              <span className="inline-flex items-center gap-1.5">
                <Globe className="h-3 w-3 shrink-0 text-[#595751]" />
                {canInteract ? (
                  <a
                    href={meta.showroomUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline decoration-transparent underline-offset-4 transition-colors hover:text-[#0A0A0A] hover:decoration-[#0A0A0A]"
                  >
                    {websiteLabel}
                  </a>
                ) : (
                  <span>{websiteLabel}</span>
                )}
              </span>
            </div>
          </div>

          <p className="font-serif text-[12px] italic text-[#1D1C1A]">
            {isVi ? THANK_YOU_VI.tagline : '“Work your shift, own your style.”'}
          </p>
        </div>
      </div>
    </div>
  );
};
