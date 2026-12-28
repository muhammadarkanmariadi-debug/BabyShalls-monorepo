import type { AdminLocale } from '../types';
import { commonEn, commonId } from './common';
import { navEn, navId } from './nav';
import { dashboardEn, dashboardId } from './dashboard';
import { ordersEn, ordersId } from './orders';
import { catalogEn, catalogId } from './catalog';
import { eventsEn, eventsId } from './events';
import { marketingEn, marketingId } from './marketing';
import { settingsEn, settingsId } from './settings';

export const ADMIN_EN_MESSAGES = {
  ...commonEn,
  ...navEn,
  ...dashboardEn,
  ...ordersEn,
  ...catalogEn,
  ...eventsEn,
  ...marketingEn,
  ...settingsEn,
} as const;

export type AdminTranslationKey = keyof typeof ADMIN_EN_MESSAGES;

export const ADMIN_ID_MESSAGES: Record<AdminTranslationKey, string> = {
  ...commonId,
  ...navId,
  ...dashboardId,
  ...ordersId,
  ...catalogId,
  ...eventsId,
  ...marketingId,
  ...settingsId,
};

export const ADMIN_MESSAGES: Record<AdminLocale, Record<AdminTranslationKey, string>> = {
  en: ADMIN_EN_MESSAGES,
  id: ADMIN_ID_MESSAGES,
};

