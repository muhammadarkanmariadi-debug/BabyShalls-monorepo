export type AdminLocale = 'en' | 'id';

export type AdminFontScale = 'sm' | 'md' | 'lg' | 'xl';

export const ADMIN_FONT_SCALES: readonly AdminFontScale[] = ['sm', 'md', 'lg', 'xl'] as const;

export const ADMIN_FONT_SCALE_LABELS: Record<AdminFontScale, string> = {
  sm: '87.5%',
  md: '100%',
  lg: '112.5%',
  xl: '125%',
};

export const ADMIN_PREFS_STORAGE_KEY = 'babyshalls_admin_ui_prefs';

export interface AdminUiPrefs {
  locale: AdminLocale;
  fontScale: AdminFontScale;
}

export const DEFAULT_ADMIN_UI_PREFS: AdminUiPrefs = {
  locale: 'en',
  fontScale: 'md',
};

export type AdminTranslationParams = Record<string, string | number>;

export function isAdminLocale(value: unknown): value is AdminLocale {
  return value === 'en' || value === 'id';
}

export function isAdminFontScale(value: unknown): value is AdminFontScale {
  return value === 'sm' || value === 'md' || value === 'lg' || value === 'xl';
}

export function stepAdminFontScale(current: AdminFontScale, delta: -1 | 1): AdminFontScale {
  const idx = ADMIN_FONT_SCALES.indexOf(current);
  const safeIdx = idx === -1 ? 1 : idx;
  const nextIdx = Math.min(ADMIN_FONT_SCALES.length - 1, Math.max(0, safeIdx + delta));
  return ADMIN_FONT_SCALES[nextIdx];
}

export function formatAdminMessage(template: string, params?: AdminTranslationParams): string {
  if (!params) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) =>
    key in params ? String(params[key]) : `{{${key}}}`
  );
}

