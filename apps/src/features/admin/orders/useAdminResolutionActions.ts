'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import {
  type AdminResolutionItem,
  type RefundChannel,
  useConfirmAdminReturn,
  useExecuteAdminRefund,
  useReviewAdminResolution,
} from '@/hooks/useAdminResolutions';
import { extractApiError } from '@/lib/axios';
import { useAdminI18n } from '@/features/admin/i18n/AdminPreferencesContext';

export function useAdminResolutionActions(
  resolution: AdminResolutionItem | null,
  onClose: () => void
) {
  const { t } = useAdminI18n();
  const reviewMutation = useReviewAdminResolution();
  const confirmReturnMutation = useConfirmAdminReturn();
  const executeRefundMutation = useExecuteAdminRefund();

  const [approvedAmount, setApprovedAmount] = useState(
    String(resolution?.approvedAmount ?? resolution?.requestedAmount ?? 0)
  );
  const [adminNotes, setAdminNotes] = useState(resolution?.adminNotes || '');
  const [channel, setChannel] = useState<RefundChannel>(
    resolution?.refundChannel ?? 'MANUAL_BANK_TRANSFER'
  );
  const [manualTransferRef, setManualTransferRef] = useState(resolution?.manualTransferRef || '');
  const [restockMap, setRestockMap] = useState<Record<string, boolean>>(() =>
    Object.fromEntries((resolution?.itemsJson || []).map((it) => [it.productId, it.restock ?? true]))
  );

  const handleReview = async (decision: 'APPROVE_REFUND' | 'APPROVE_RETURN' | 'REJECT') => {
    if (!resolution) return;
    try {
      await reviewMutation.mutateAsync({
        id: resolution.id,
        decision,
        approvedAmount: Number(approvedAmount) || 0,
        adminNotes: adminNotes.trim() || null,
      });
      toast.success(t('orders.toast.resolutionUpdated'));
      onClose();
    } catch (err) {
      toast.error(extractApiError(err, t('orders.toast.resolutionFailed')));
    }
  };

  const handleConfirmReturn = async () => {
    if (!resolution) return;
    try {
      await confirmReturnMutation.mutateAsync({
        id: resolution.id,
        restockItems: resolution.itemsJson.map((it) => ({
          productId: it.productId,
          restock: restockMap[it.productId] ?? true,
        })),
        adminNotes: adminNotes.trim() || null,
      });
      toast.success('Return package confirmed as received in Malang.');
      onClose();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to confirm return receipt.'));
    }
  };

  const handleExecuteRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolution) return;
    try {
      await executeRefundMutation.mutateAsync({
        id: resolution.id,
        channel,
        approvedAmount: Number(approvedAmount) || 0,
        manualTransferRef: manualTransferRef.trim() || null,
        adminNotes: adminNotes.trim() || null,
      });
      toast.success(t('orders.toast.refundSuccess'));
      onClose();
    } catch (err) {
      toast.error(extractApiError(err, t('orders.toast.resolutionFailed')));
    }
  };

  return {
    approvedAmount,
    setApprovedAmount,
    adminNotes,
    setAdminNotes,
    channel,
    setChannel,
    manualTransferRef,
    setManualTransferRef,
    restockMap,
    setRestockMap,
    isReviewing: reviewMutation.isPending,
    isConfirmingReturn: confirmReturnMutation.isPending,
    isExecutingRefund: executeRefundMutation.isPending,
    handleReview,
    handleConfirmReturn,
    handleExecuteRefund,
  };
}

