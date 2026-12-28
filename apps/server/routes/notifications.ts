import { Hono } from 'hono';
import {
  BroadcastAudience,
  BroadcastStatus,
  NotificationCategory,
} from '@/server/generated/prisma/client';
import { z } from 'zod';
import {
  computeBroadcastReadState,
  isBroadcastEligibleForUser,
} from '../lib/broadcast';
import { prisma } from '../lib/prisma';
import { delCache, getCache, setCache } from '../lib/redis';
import { requireAuth, type AuthVariables } from '../middleware/auth';

const notificationsRouter = new Hono<{ Variables: AuthVariables }>();
notificationsRouter.use('*', requireAuth);

const VALID_CATEGORIES = new Set<string>(['ORDER', 'PROMO', 'EVENT', 'INFO', 'SYSTEM']);

export interface UnifiedNotificationItem {
  id: string;
  source: 'personal' | 'broadcast';
  category: NotificationCategory;
  title: string;
  message: string;
  badgeText: string | null;
  highlightCode: string | null;
  ctaLabel: string | null;
  ctaUrl: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

const readAllSchema = z
  .object({
    category: z.enum(['ALL', 'ORDER', 'PROMO', 'EVENT', 'INFO', 'SYSTEM']).optional(),
  })
  .optional();

function getAllowedAudiences(emailOptIn: boolean, hasOrders: boolean): BroadcastAudience[] {
  const list: BroadcastAudience[] = [BroadcastAudience.ALL_USERS];
  if (emailOptIn) list.push(BroadcastAudience.OPTED_IN_USERS);
  if (hasOrders) list.push(BroadcastAudience.CUSTOMERS_WITH_ORDERS);
  return list;
}

async function loadUserNotificationFeed(userId: string) {
  const now = new Date();
  const [user, orderCount] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { createdAt: true, emailOptIn: true, notificationsReadBefore: true },
    }),
    prisma.order.count({ where: { userId }, take: 1 }),
  ]);

  if (!user) {
    return null;
  }

  const hasOrders = orderCount > 0;
  const allowedAudiences = getAllowedAudiences(user.emailOptIn, hasOrders);

  const [personalRows, broadcastRows] = await Promise.all([
    prisma.userNotification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 200,
    }),
    prisma.notificationBroadcast.findMany({
      where: {
        deletedAt: null,
        status: { in: [BroadcastStatus.PUBLISHED, BroadcastStatus.SCHEDULED] },
        publishedAt: { lte: now, gte: user.createdAt },
        audience: { in: allowedAudiences },
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      include: {
        receipts: {
          where: { userId },
          select: { readAt: true, dismissedAt: true },
        },
      },
      orderBy: { publishedAt: 'desc' },
      take: 200,
    }),
  ]);

  const personalItems: UnifiedNotificationItem[] = personalRows.map((row) => ({
    id: row.id,
    source: 'personal',
    category: row.category,
    title: row.title,
    message: row.message,
    badgeText: null,
    highlightCode: null,
    ctaLabel: row.ctaLabel,
    ctaUrl: row.ctaUrl,
    isRead: row.isRead,
    readAt: row.readAt ? row.readAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  }));

  const broadcastItems: UnifiedNotificationItem[] = [];
  for (const row of broadcastRows) {
    const receipt = row.receipts[0];
    if (
      !isBroadcastEligibleForUser({
        broadcast: row,
        user: { createdAt: user.createdAt, emailOptIn: user.emailOptIn, hasOrders },
        now,
        dismissedAt: receipt?.dismissedAt ?? null,
      })
    ) {
      continue;
    }

    const isRead = computeBroadcastReadState({
      broadcastPublishedAt: row.publishedAt,
      receiptReadAt: receipt?.readAt ?? null,
      userReadBefore: user.notificationsReadBefore,
    });
    const effectiveReadAt =
      receipt?.readAt ?? (isRead ? user.notificationsReadBefore ?? null : null);

    broadcastItems.push({
      id: row.id,
      source: 'broadcast',
      category: row.category,
      title: row.title,
      message: row.body,
      badgeText: row.badgeText,
      highlightCode: row.highlightCode,
      ctaLabel: row.ctaLabel,
      ctaUrl: row.ctaUrl,
      isRead,
      readAt: effectiveReadAt ? effectiveReadAt.toISOString() : null,
      createdAt: row.publishedAt.toISOString(),
    });
  }

  const allItems = [...personalItems, ...broadcastItems].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const categoryCounts: Record<'ALL' | NotificationCategory, number> = {
    ALL: 0,
    ORDER: 0,
    PROMO: 0,
    EVENT: 0,
    INFO: 0,
    SYSTEM: 0,
  };

  for (const item of allItems) {
    if (!item.isRead) {
      categoryCounts.ALL += 1;
      categoryCounts[item.category] += 1;
    }
  }

  return {
    allItems,
    unreadCount: categoryCounts.ALL,
    categoryCounts,
    user,
    allowedAudiences,
  };
}

notificationsRouter.get('/', async (c) => {
  try {
    const authUser = c.get('user');
    const rawCategory = (c.req.query('category') || 'ALL').toUpperCase();
    const unreadOnly = c.req.query('unreadOnly') === 'true';
    const page = Math.max(1, Number.parseInt(c.req.query('page') || '1', 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(c.req.query('limit') || '15', 10) || 15));

    const feed = await loadUserNotificationFeed(authUser.id);
    if (!feed) {
      return c.json({ success: false, error: 'Account not found.' }, 404);
    }

    const filtered = feed.allItems.filter((item) => {
      if (rawCategory !== 'ALL' && VALID_CATEGORIES.has(rawCategory) && item.category !== rawCategory) {
        return false;
      }
      if (unreadOnly && item.isRead) {
        return false;
      }
      return true;
    });

    const totalItems = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / limit));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * limit;
    const items = filtered.slice(start, start + limit);

    await setCache(`notif:unread:${authUser.id}`, { unreadCount: feed.unreadCount }, 30);

    return c.json({
      success: true,
      data: {
        items,
        unreadCount: feed.unreadCount,
        categoryCounts: feed.categoryCounts,
        pagination: {
          page: safePage,
          limit,
          totalItems,
          totalPages,
        },
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load notifications.';
    return c.json({ success: false, error: message }, 500);
  }
});

notificationsRouter.get('/unread-count', async (c) => {
  try {
    const authUser = c.get('user');
    const cacheKey = `notif:unread:${authUser.id}`;
    const cached = await getCache<{ unreadCount: number }>(cacheKey);
    if (cached && typeof cached.unreadCount === 'number') {
      return c.json({ success: true, data: cached });
    }

    const feed = await loadUserNotificationFeed(authUser.id);
    if (!feed) {
      return c.json({ success: false, error: 'Account not found.' }, 404);
    }

    const payload = { unreadCount: feed.unreadCount };
    await setCache(cacheKey, payload, 30);
    return c.json({ success: true, data: payload });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load unread notification count.';
    return c.json({ success: false, error: message }, 500);
  }
});

notificationsRouter.patch('/read-all', async (c) => {
  try {
    const authUser = c.get('user');
    let body: unknown = undefined;
    try {
      const text = await c.req.text();
      if (text.trim()) body = JSON.parse(text);
    } catch {
      return c.json({ success: false, error: 'Invalid JSON request payload.' }, 400);
    }

    const parsed = readAllSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ success: false, error: 'Invalid notification filter.' }, 400);
    }

    const targetCategory = parsed.data?.category;
    const now = new Date();

    if (!targetCategory || targetCategory === 'ALL') {
      await prisma.$transaction([
        prisma.user.update({
          where: { id: authUser.id },
          data: { notificationsReadBefore: now },
        }),
        prisma.userNotification.updateMany({
          where: { userId: authUser.id, isRead: false },
          data: { isRead: true, readAt: now },
        }),
      ]);
    } else {
      const categoryEnum = targetCategory as NotificationCategory;
      const feed = await loadUserNotificationFeed(authUser.id);
      const unreadBroadcastIds = (feed?.allItems ?? [])
        .filter((it) => it.source === 'broadcast' && it.category === categoryEnum && !it.isRead)
        .map((it) => it.id);

      await prisma.$transaction(async (tx) => {
        await tx.userNotification.updateMany({
          where: { userId: authUser.id, category: categoryEnum, isRead: false },
          data: { isRead: true, readAt: now },
        });
        for (const broadcastId of unreadBroadcastIds) {
          await tx.notificationBroadcastReceipt.upsert({
            where: { broadcastId_userId: { broadcastId, userId: authUser.id } },
            create: { broadcastId, userId: authUser.id, readAt: now },
            update: { readAt: now },
          });
        }
      });
    }

    await delCache(`notif:unread:${authUser.id}`);
    return c.json({ success: true, message: 'Notifications marked as read.' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to mark notifications as read.';
    return c.json({ success: false, error: message }, 500);
  }
});

notificationsRouter.patch('/:source/:id/read', async (c) => {
  try {
    const authUser = c.get('user');
    const source = c.req.param('source');
    const id = c.req.param('id');
    const now = new Date();

    if (source === 'personal') {
      const existing = await prisma.userNotification.findUnique({ where: { id } });
      if (!existing || existing.userId !== authUser.id) {
        return c.json({ success: false, error: 'Notification not found.' }, 404);
      }
      if (!existing.isRead) {
        await prisma.userNotification.update({
          where: { id },
          data: { isRead: true, readAt: now },
        });
      }
    } else if (source === 'broadcast') {
      const broadcast = await prisma.notificationBroadcast.findUnique({ where: { id } });
      if (!broadcast || broadcast.deletedAt) {
        return c.json({ success: false, error: 'Notification not found.' }, 404);
      }
      await prisma.notificationBroadcastReceipt.upsert({
        where: { broadcastId_userId: { broadcastId: id, userId: authUser.id } },
        create: { broadcastId: id, userId: authUser.id, readAt: now },
        update: { readAt: now },
      });
    } else {
      return c.json({ success: false, error: 'Invalid notification source.' }, 400);
    }

    await delCache(`notif:unread:${authUser.id}`);
    return c.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update notification status.';
    return c.json({ success: false, error: message }, 500);
  }
});

export default notificationsRouter;

