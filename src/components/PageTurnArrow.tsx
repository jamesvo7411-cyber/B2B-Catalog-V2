import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PageTurnArrowProps {
  dir: 'prev' | 'next';
  label: string;
  disabled: boolean;
  onTurn: (dir: 'prev' | 'next') => void;
}

/** See-through arrow floating over the page edge, so it takes no width from the catalogue. */
export const PageTurnArrow: React.FC<PageTurnArrowProps> = ({ dir, label, disabled, onTurn }) => {
  const Icon = dir === 'prev' ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={() => onTurn(dir)}
      className={`absolute top-1/2 z-30 flex h-14 w-11 -translate-y-1/2 touch-manipulation items-center justify-center border border-black/10 bg-white/45 text-[#111111] shadow-sm transition-colors hover:bg-white/90 active:bg-[#111111]/80 active:text-white disabled:invisible cursor-pointer ${
        dir === 'prev' ? 'left-0 rounded-r-lg border-l-0' : 'right-0 rounded-l-lg border-r-0'
      }`}
    >
      <Icon className="h-7 w-7" strokeWidth={1.75} />
    </button>
  );
};
