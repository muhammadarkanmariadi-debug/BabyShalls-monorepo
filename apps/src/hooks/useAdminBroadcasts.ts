'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../lib/query-keys';
import {
  type BroadcastLogItem,
  type SendBroadcastPayload,
  fetchAdminBroadcasts,
  sendAdminBroadcast,
} from '../services/admin/broadcasts.service';

export type { BroadcastLogItem, SendBroadcastPayload };

export function useAdminBroadcasts(enabled: boolean) {
  return useQuery<BroadcastLogItem[]>({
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
    },
  });
}

