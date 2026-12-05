'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../lib/query-keys';
import {
  type AdminBroadcastAudience,
  type AdminBroadcastCategory,
  type AdminBroadcastItem,
  type AdminBroadcastStatus,
  type SendBroadcastPayload,
  archiveAdminBroadcast,
  deleteAdminBroadcast,
  fetchAdminBroadcasts,
  sendAdminBroadcast,
} from '../services/admin/broadcasts.service';

export type {
  AdminBroadcastAudience,
  AdminBroadcastCategory,
  AdminBroadcastItem,
  AdminBroadcastStatus,
  SendBroadcastPayload,
};

export function useAdminBroadcasts(enabled: boolean) {
  return useQuery<AdminBroadcastItem[]>({
    queryKey: queryKeys.admin.broadcasts,
    enabled,
    queryFn: fetchAdminBroadcasts,
  });
}

export function useSendAdminBroadcast() {
  const qc = useQueryClient();
  return useMutation<{ success: boolean; message?: string }, unknown, SendBroadcastPayload>({
    mutationFn: sendAdminBroadcast,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.broadcasts });
      void qc.invalidateQueries({ queryKey: queryKeys.notifications.all });
    },
  });
}

export function useArchiveAdminBroadcast() {
  const qc = useQueryClient();
  return useMutation<void, unknown, string>({
    mutationFn: archiveAdminBroadcast,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.broadcasts });
      void qc.invalidateQueries({ queryKey: queryKeys.notifications.all });
    },
  });
}

export function useDeleteAdminBroadcast() {
  const qc = useQueryClient();
  return useMutation<void, unknown, string>({
    mutationFn: deleteAdminBroadcast,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.broadcasts });
      void qc.invalidateQueries({ queryKey: queryKeys.notifications.all });
    },
  });
}
