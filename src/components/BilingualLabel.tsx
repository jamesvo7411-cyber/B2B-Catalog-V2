import React from 'react';
import { useLanguage } from '../i18n/LanguageContext';

/**
 * Shows the label for the current language in a box as wide as the longer of the two,
 * so switching between EN and VI never shifts the controls around it.
 */
export const BilingualLabel: React.FC<{ en: string; vi: string }> = ({ en, vi }) => {
  const { lang } = useLanguage();
  return (
    <span className="inline-grid justify-items-center">
      {(['en', 'vi'] as const).map((l) => (
        <span
          key={l}
          aria-hidden={l === lang ? undefined : true}
          className={`col-start-1 row-start-1 ${l === lang ? '' : 'invisible'}`}
        >
          {l === 'en' ? en : vi}
        </span>
      ))}
    </span>
  );
};
