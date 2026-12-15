import React from 'react';
import { useLanguage } from '../i18n/LanguageContext';

interface SizeRunChipsProps {
  sizeRun: string;
  compact?: boolean;
  size?: 'xs' | 'sm' | 'md';
  tone?: 'light' | 'muted';
  nowrap?: boolean;
}

export const SizeRunChips: React.FC<SizeRunChipsProps> = ({
  sizeRun,
  compact = false,
  size,
  tone = 'light',
  nowrap = false,
}) => {
  const { lang } = useLanguage();
  const tokens = sizeRun
    .split(/[/,|]+/)
    .map((token) => token.trim())
    .filter(Boolean);

  const resolvedSize = size ?? (compact ? 'xs' : 'sm');

  const circleClasses =
    resolvedSize === 'xs'
      ? 'h-[20px] min-w-[20px] px-1 text-[8.5px]'
      : resolvedSize === 'md'
        ? 'h-6 min-w-6 px-1.5 text-[9.5px]'
        : 'h-[22px] min-w-[22px] px-1.5 text-[9px]';

  const toneClasses =
    tone === 'muted'
      ? 'border-[#D1CFC8] bg-[#E5E3DD] text-[#171715]'
      : 'border-[#D7D5CE] bg-[#EEEDE8] text-[#141412]';

  if (tokens.length === 0) {
    return <span className="font-mono text-[9.5px] text-[#55534E]">—</span>;
  }

  return (
    <span
      className={`inline-flex items-center ${
        nowrap ? 'flex-nowrap gap-[3px]' : 'flex-wrap gap-1'
      }`}
      aria-label={
        lang === 'vi'
          ? `Dải size hiện có: ${tokens.join(', ')}`
          : `Available sizes: ${tokens.join(', ')}`
      }
    >
      {tokens.map((token, idx) => (
        <span
          key={`${token}-${idx}`}
          className={`inline-flex shrink-0 items-center justify-center rounded-full border font-mono font-semibold leading-none tracking-tight tabular-nums select-none ${circleClasses} ${toneClasses}`}
        >
          {token}
        </span>
      ))}
    </span>
  );
};
