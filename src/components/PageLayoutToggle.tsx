import React from 'react';
import { BookOpen, RectangleVertical } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

export type PageLayout = 'single' | 'double';

interface PageLayoutToggleProps {
  value: PageLayout;
  onChange: (layout: PageLayout) => void;
  /** Finger-sized buttons for touch bars */
  large?: boolean;
}

export const PageLayoutToggle: React.FC<PageLayoutToggleProps> = ({
  value,
  onChange,
  large = false,
}) => {
  const { lang } = useLanguage();
  const isVi = lang === 'vi';
  const options = [
    { id: 'single' as const, label: isVi ? 'Xem 1 trang' : 'One page', Icon: RectangleVertical },
    { id: 'double' as const, label: isVi ? 'Xem 2 trang' : 'Two pages', Icon: BookOpen },
  ];

  return (
    <div
      role="group"
      aria-label={isVi ? 'Số trang hiển thị' : 'Page layout'}
      className="flex shrink-0 items-center border border-[#DCDAD3] bg-white"
    >
      {options.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          aria-label={label}
          title={label}
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={`flex items-center justify-center transition-colors cursor-pointer ${
            large ? 'h-9 w-9' : 'h-[26px] w-7'
          } ${value === id ? 'bg-[#0A0A0A] text-white' : 'text-[#55534E] hover:text-[#0A0A0A]'}`}
        >
          <Icon className={large ? 'h-4 w-4' : 'h-3.5 w-3.5'} />
        </button>
      ))}
    </div>
  );
};
