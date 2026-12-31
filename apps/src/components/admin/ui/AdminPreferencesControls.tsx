'use client';

import React from 'react';
import {
  ADMIN_FONT_SCALE_LABELS,
  ADMIN_FONT_SCALES,
} from '@/features/admin/i18n/types';
import { useAdminPreferences } from '@/features/admin/i18n/AdminPreferencesContext';

interface AdminPreferencesControlsProps {
  compact?: boolean;
}

export function AdminPreferencesControls({ compact = false }: AdminPreferencesControlsProps) {
  const {
    locale,
    fontScale,
    setLocale,
    increaseFontScale,
    decreaseFontScale,
    resetFontScale,
    t,
  } = useAdminPreferences();

  const scaleIdx = ADMIN_FONT_SCALES.indexOf(fontScale);
  const canDecrease = scaleIdx > 0;
  const canIncrease = scaleIdx < ADMIN_FONT_SCALES.length - 1;

  return (
    <div
      className={`inline-flex items-center gap-1.5 ${compact ? 'w-full justify-between' : ''}`}
      role="group"
      aria-label={t('prefs.fontSize')}
    >
      {/* Font Size Stepper */}
      <div className="inline-flex items-center rounded-md border border-[#E6D2C0] bg-[#FFFBF5] p-0.5">
        <button
          type="button"
          onClick={decreaseFontScale}
          disabled={!canDecrease}
          aria-label={t('prefs.decreaseFont')}
          title={t('prefs.decreaseFont')}
          className="px-2 py-1 text-[0.6875rem] font-bold text-[#4A2A1C] rounded-sm hover:bg-[#FBE6D8] hover:text-[#8E431A] disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors"
        >
          A-
        </button>
        <button
          type="button"
          onClick={resetFontScale}
          aria-label={t('prefs.resetFont')}
          title={t('prefs.resetFont')}
          className="px-1.5 py-1 text-[0.6875rem] font-semibold tabular-nums text-[#7A5644] hover:text-[#B05A26] cursor-pointer transition-colors min-w-[3.1rem] text-center"
        >
          {ADMIN_FONT_SCALE_LABELS[fontScale]}
        </button>
        <button
          type="button"
          onClick={increaseFontScale}
          disabled={!canIncrease}
          aria-label={t('prefs.increaseFont')}
          title={t('prefs.increaseFont')}
          className="px-2 py-1 text-[0.6875rem] font-bold text-[#4A2A1C] rounded-sm hover:bg-[#FBE6D8] hover:text-[#8E431A] disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors"
        >
          A+
        </button>
      </div>

      {/* Bilingual EN | ID Toggle */}
      <div
        className="inline-flex items-center rounded-md border border-[#E6D2C0] bg-[#FFFBF5] p-0.5"
        role="group"
        aria-label={t('prefs.language')}
      >
        <button
          type="button"
          onClick={() => setLocale('en')}
          aria-pressed={locale === 'en'}
          className={`px-2 py-1 text-[0.6875rem] font-bold rounded-sm cursor-pointer transition-colors ${
            locale === 'en'
              ? 'bg-[#FBE6D8] text-[#8E431A] border border-[#EFA27A]'
              : 'text-[#7A5644] hover:text-[#4A2A1C] border border-transparent'
          }`}
        >
          EN
        </button>
        <button
          type="button"
          onClick={() => setLocale('id')}
          aria-pressed={locale === 'id'}
          className={`px-2 py-1 text-[0.6875rem] font-bold rounded-sm cursor-pointer transition-colors ${
            locale === 'id'
              ? 'bg-[#FBE6D8] text-[#8E431A] border border-[#EFA27A]'
              : 'text-[#7A5644] hover:text-[#4A2A1C] border border-transparent'
          }`}
        >
          ID
        </button>
      </div>
    </div>
  );
}

