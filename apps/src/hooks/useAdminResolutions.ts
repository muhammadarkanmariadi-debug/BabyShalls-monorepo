'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../lib/query-keys';
import {
  type AdminResolutionItem,
  type OrderResolutionRecord,
  type RefundChannel,
  confirmAdminReturnReceived,
  executeAdminRefund,
  fetchAdminResolutions,
  reviewAdminResolution,
} from '../services/admin/resolutions.service';

export type { AdminResolutionItem, OrderResolutionRecord, RefundChannel };

export function useAdminResolutions(enabled: boolean) {
  return useQuery<AdminResolutionItem[]>({
    queryKey: queryKeys.admin.refundRequests,
    enabled,
    queryFn: fetchAdminResolutions,
  });
}

function invalidateAdminOrderQueries(qc: ReturnType<typeof useQueryClient>) {
  void qc.invalidateQueries({ queryKey: queryKeys.admin.refundRequests });
  void qc.invalidateQueries({ queryKey: queryKeys.admin.orders });
  void qc.invalidateQueries({ queryKey: queryKeys.admin.stats });
  void qc.invalidateQueries({ queryKey: queryKeys.admin.analyticsAll });
}

export function useReviewAdminResolution() {
  const qc = useQueryClient();
  return useMutation<
    OrderResolutionRecord,
    unknown,
    {
      id: string;
      decision: 'APPROVE_REFUND' | 'APPROVE_RETURN' | 'REJECT';
      approvedAmount?: number;
      adminNotes?: string | null;
    }
  >({
    mutationFn: ({ id, ...payload }) => reviewAdminResolution(id, payload),
    onSuccess: () => invalidateAdminOrderQueries(qc),
  });
}

export function useConfirmAdminReturn() {
  const qc = useQueryClient();
  return useMutation<
    OrderResolutionRecord,
    unknown,
    {
      id: string;
      restockItems?: Array<{ productId: string; restock: boolean }>;
      adminNotes?: string | null;
    }
  >({
    mutationFn: ({ id, ...payload }) => confirmAdminReturnReceived(id, payload),
    onSuccess: () => invalidateAdminOrderQueries(qc),
  });
}

export function useExecuteAdminRefund() {
  const qc = useQueryClient();
  return useMutation<
    { data: OrderResolutionRecord; message?: string },
    unknown,
    {
      id: string;
      channel: RefundChannel;
      approvedAmount?: number;
      manualTransferRef?: string | null;
      manualTransferProofUrl?: string | null;
      adminNotes?: string | null;
    }
  >({
    mutationFn: ({ id, ...payload }) => executeAdminRefund(id, payload),
    onSuccess: () => invalidateAdminOrderQueries(qc),
  });
}

