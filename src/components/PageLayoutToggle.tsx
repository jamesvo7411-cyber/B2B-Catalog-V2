import React from 'react';
import { useLanguage } from '../i18n/LanguageContext';

export type PageLayout = 'single' | 'double';

interface PageLayoutToggleProps {
  value: PageLayout;
  onChange: (layout: PageLayout) => void;
  /** Finger-sized buttons for touch bars */
  large?: boolean;
}

const iconProps = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const;

/** A lookbook page: garment picture above a caption, so it reads as neither a phone nor a document */
const OnePageIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg {...iconProps} className={className}>
    <path d="M4 2h16v20H4z" />
    <path
      d="M10 5.5c.6 1.3 3.4 1.3 4 0l3.2 1.7-1.2 2.6-1.2-.5v4.9H9.2V9.3L8 9.8 6.8 7.2z"
      fill="currentColor"
      strokeWidth={0.5}
    />
    <path d="M8.5 18h7" />
  </svg>
);

/** Two of the same sheets joined at the spine */
const TwoPageIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg {...iconProps} className={className}>
    <path d="M1.5 4.5h21v15h-21zM12 4.5v15" />
    <path d="M4.75 9.5h4M4.75 14h4M15.25 9.5h4M15.25 14h4" />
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
    { id: 'double' as const, label: isVi ? 'Xem 2 trang' : 'Two pages', Icon: TwoPageIcon },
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
