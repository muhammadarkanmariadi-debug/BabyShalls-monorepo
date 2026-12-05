'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../lib/query-keys';
import {
  type FetchNotificationsParams,
  type NotificationCategory,
  type NotificationItem,
  type NotificationsFeedResponse,
  fetchNotifications,
  fetchUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notifications.service';

export type {
  FetchNotificationsParams,
  NotificationCategory,
  NotificationItem,
  NotificationsFeedResponse,
};

export function useNotifications(enabled: boolean, params?: FetchNotificationsParams) {
  return useQuery<NotificationsFeedResponse>({
    queryKey: queryKeys.notifications.list(params),
    enabled,
    queryFn: () => fetchNotifications(params),
  });
}

export function useUnreadNotificationCount(enabled: boolean) {
  return useQuery<{ unreadCount: number }>({
    queryKey: queryKeys.notifications.unreadCount,
    enabled,
    staleTime: 25_000,
    refetchInterval: 60_000,
    queryFn: fetchUnreadNotificationCount,
  });
}

export function useMarkNotificationRead() {
  const qc = useQueryClient();
  return useMutation<void, unknown, { source: 'personal' | 'broadcast'; id: string }>({
    mutationFn: ({ source, id }) => markNotificationRead(source, id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.notifications.all });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const qc = useQueryClient();
  return useMutation<void, unknown, 'ALL' | NotificationCategory | undefined>({
    mutationFn: (category) => markAllNotificationsRead(category),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.notifications.all });
    },
  });
}

