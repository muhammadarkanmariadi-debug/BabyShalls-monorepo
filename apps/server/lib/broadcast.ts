import {
  BroadcastAudience,
  BroadcastStatus,
  NotificationCategory,
  Prisma,
} from '@/server/generated/prisma/client';
import { sanitizeBroadcastHtml } from './admin-validation';
import { prisma } from './prisma';
import { delCache, delCacheByPattern } from './redis';

export function stripHtmlToSummary(raw: string, maxLength = 500): string {
  const plain = raw
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<\/?(?:strong|b|em|i|u|span|a)(?:\s+[^>]*)?>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+([.,!?;:])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

  if (plain.length <= maxLength) return plain;
  return `${plain.slice(0, Math.max(0, maxLength - 3)).trim()}...`;
}

export function normalizeBroadcastCategory(input?: string | null): NotificationCategory {
  const upper = (input || '').trim().toUpperCase();
  if (upper === 'PROMO') return NotificationCategory.PROMO;
  if (upper === 'EVENT') return NotificationCategory.EVENT;
  if (upper === 'SYSTEM') return NotificationCategory.SYSTEM;
  if (upper === 'ORDER') return NotificationCategory.ORDER;
  if (upper === 'INFO' || upper === 'CUSTOM') return NotificationCategory.INFO;
  return NotificationCategory.INFO;
}

export function computeBroadcastReadState(params: {
  broadcastPublishedAt: Date;
  receiptReadAt?: Date | null;
  userReadBefore?: Date | null;
}): boolean {
  if (params.receiptReadAt) return true;
  if (
    params.userReadBefore &&
    params.broadcastPublishedAt.getTime() <= params.userReadBefore.getTime()
  ) {
    return true;
  }
  return false;
}

export function isBroadcastEligibleForUser(params: {
  broadcast: {
    status: BroadcastStatus;
    publishedAt: Date;
    expiresAt?: Date | null;
    audience: BroadcastAudience;
  };
  user: {
    createdAt: Date;
    emailOptIn: boolean;
    hasOrders: boolean;
  };
  now?: Date;
  dismissedAt?: Date | null;
}): boolean {
  const now = params.now ?? new Date();
  const { broadcast, user, dismissedAt } = params;

  if (dismissedAt) return false;
  if (broadcast.status === BroadcastStatus.DRAFT || broadcast.status === BroadcastStatus.ARCHIVED) {
    return false;
  }
  if (broadcast.publishedAt.getTime() > now.getTime()) {
    return false;
  }
  if (broadcast.publishedAt.getTime() < user.createdAt.getTime()) {
    return false;
  }
  if (broadcast.expiresAt && broadcast.expiresAt.getTime() <= now.getTime()) {
    return false;
  }
  if (broadcast.audience === BroadcastAudience.OPTED_IN_USERS && !user.emailOptIn) {
    return false;
  }
  if (broadcast.audience === BroadcastAudience.CUSTOMERS_WITH_ORDERS && !user.hasOrders) {
    return false;
  }
  return true;
}

export interface PublishBroadcastParams {
  category?: NotificationCategory | 'PROMO' | 'EVENT' | 'INFO' | 'SYSTEM' | 'CUSTOM';
  title: string;
  body?: string;
  bodyHtml?: string | null;
  badgeText?: string | null;
  highlightCode?: string | null;
  ctaLabel?: string | null;
  ctaUrl?: string | null;
  audience?: BroadcastAudience;
  scheduledAt?: Date | null;
  expiresAt?: Date | null;
  referenceId?: string | null;
  createdById?: string | null;
}

/**
 * Publishes (or schedules) a single-row in-app broadcast notification.
 * Replaces legacy bulk SMTP email looping with O(1) database fan-out-on-read.
 */
export async function publishBroadcastNotification(params: PublishBroadcastParams) {
  const now = new Date();
  const category = normalizeBroadcastCategory(params.category);
  const sanitizedHtml = params.bodyHtml ? sanitizeBroadcastHtml(params.bodyHtml) : null;
  const plainBody =
    params.body?.trim() || (sanitizedHtml ? stripHtmlToSummary(sanitizedHtml, 1000) : '');

  const scheduledDate = params.scheduledAt ?? null;
  const isScheduled = Boolean(scheduledDate && scheduledDate.getTime() > now.getTime());

  const broadcast = await prisma.notificationBroadcast.create({
    data: {
      category,
      title: params.title.trim(),
      body: plainBody || params.title.trim(),
      bodyHtml: sanitizedHtml,
      badgeText: params.badgeText?.trim() || null,
      highlightCode: params.highlightCode?.trim() ? params.highlightCode.trim().toUpperCase() : null,
      ctaLabel: params.ctaLabel?.trim() || null,
      ctaUrl: params.ctaUrl?.trim() || null,
      audience: params.audience ?? BroadcastAudience.ALL_USERS,
      status: isScheduled ? BroadcastStatus.SCHEDULED : BroadcastStatus.PUBLISHED,
      scheduledAt: scheduledDate,
      publishedAt: isScheduled && scheduledDate ? scheduledDate : now,
      expiresAt: params.expiresAt ?? null,
      referenceId: params.referenceId ?? null,
      createdById: params.createdById ?? null,
    },
  });

  if (!isScheduled) {
    await delCacheByPattern('notif:unread:*');
  }

  return { broadcast, isScheduled };
}

export interface CreateUserNotificationParams {
  userId: string;
  category?: NotificationCategory | 'ORDER' | 'PROMO' | 'EVENT' | 'INFO' | 'SYSTEM';
  title: string;
  message: string;
  ctaLabel?: string | null;
  ctaUrl?: string | null;
  metadata?: Prisma.InputJsonValue;
}

/**
 * Creates a targeted 1-to-1 in-app notification for a specific customer and invalidates
 * that customer's cached unread count.
 */
export async function createUserNotification(params: CreateUserNotificationParams) {
  const notification = await prisma.userNotification.create({
    data: {
      userId: params.userId,
      category: normalizeBroadcastCategory(params.category ?? 'ORDER'),
      title: params.title.trim(),
      message: params.message.trim(),
      ctaLabel: params.ctaLabel?.trim() || null,
      ctaUrl: params.ctaUrl?.trim() || null,
      metadata: params.metadata,
    },
  });

  await delCache(`notif:unread:${params.userId}`);
  return notification;
}
