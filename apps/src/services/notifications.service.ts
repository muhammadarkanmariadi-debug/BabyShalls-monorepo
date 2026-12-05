import { apiClient } from '../lib/axios';

export type NotificationCategory = 'ORDER' | 'PROMO' | 'EVENT' | 'INFO' | 'SYSTEM';

export interface NotificationItem {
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

export interface NotificationsFeedResponse {
  items: NotificationItem[];
  unreadCount: number;
  categoryCounts: Record<'ALL' | NotificationCategory, number>;
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

export interface FetchNotificationsParams {
  category?: 'ALL' | NotificationCategory;
  unreadOnly?: boolean;
  page?: number;
  limit?: number;
}

export async function fetchNotifications(
  params?: FetchNotificationsParams
): Promise<NotificationsFeedResponse> {
  const res = await apiClient.get<{ success: boolean; data: NotificationsFeedResponse }>(
    '/notifications',
    {
      params: {
        category: params?.category ?? 'ALL',
        unreadOnly: params?.unreadOnly ? 'true' : undefined,
        page: params?.page ?? 1,
        limit: params?.limit ?? 15,
      },
    }
  );
  return res.data.data;
}

export async function fetchUnreadNotificationCount(): Promise<{ unreadCount: number }> {
  const res = await apiClient.get<{ success: boolean; data: { unreadCount: number } }>(
    '/notifications/unread-count'
  );
  return res.data.data;
}

export async function markNotificationRead(
  source: 'personal' | 'broadcast',
  id: string
): Promise<void> {
  await apiClient.patch(`/notifications/${encodeURIComponent(source)}/${encodeURIComponent(id)}/read`);
}

export async function markAllNotificationsRead(
  category?: 'ALL' | NotificationCategory
): Promise<void> {
  await apiClient.patch('/notifications/read-all', category ? { category } : {});
}

