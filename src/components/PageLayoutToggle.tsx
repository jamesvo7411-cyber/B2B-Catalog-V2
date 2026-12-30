import React from 'react';
import { BookOpen } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

export type PageLayout = 'single' | 'double';

interface PageLayoutToggleProps {
  value: PageLayout;
  onChange: (layout: PageLayout) => void;
  /** Finger-sized buttons for touch bars */
  large?: boolean;
}

/** One leaf of the BookOpen icon, so the pair reads as one page / the whole spread */
const OnePageIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
  >
    <path d="M7 7a4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3z" />
  </svg>
);

export const PageLayoutToggle: React.FC<PageLayoutToggleProps> = ({
  value,
  onChange,
  large = false,
}) => {
  const { lang } = useLanguage();
  const isVi = lang === 'vi';
  const options = [
    { id: 'single' as const, label: isVi ? 'Xem 1 trang' : 'One page', Icon: OnePageIcon },
    { id: 'double' as const, label: isVi ? 'Xem 2 trang' : 'Two pages', Icon: BookOpen },
  ];

  return (
    <div
      role="group"
      aria-label={isVi ? 'Số trang hiển thị' : 'Page layout'}
      className={`relative flex shrink-0 items-center rounded-full border border-[#CFCBC2] bg-[#E9E7E0] p-0.5 shadow-[inset_0_1px_2px_rgba(0,0,0,0.12)] ${
        large ? 'h-9' : 'h-7'
      }`}
    >
      {/* Sliding thumb: one side or the other, never both */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0.5 left-0.5 rounded-full bg-[#0A0A0A] shadow-sm transition-transform duration-200 ease-out ${
          large ? 'w-9' : 'w-8'
        } ${value === 'double' ? 'translate-x-full' : ''}`}
      />
      {options.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          aria-label={label}
          title={label}
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={`relative flex h-full items-center justify-center rounded-full transition-colors cursor-pointer ${
            large ? 'w-9' : 'w-8'
          } ${value === id ? 'text-white' : 'text-[#6B6860] hover:text-[#0A0A0A]'}`}
        >
          <Icon className={large ? 'h-[18px] w-[18px]' : 'h-4 w-4'} />
        </button>
      ))}
    </div>
  );
};
