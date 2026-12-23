'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useCart } from '@/context/CartContext';
import { useCms } from '@/context/CmsContext';
import { useOrderTracking, useOrderSnapToken } from '@/hooks/useAccount';
import { useCustomerGuard } from '@/hooks/useAuthGuard';
import {
  useCancelOrder,
  useConfirmOrderDelivery,
  useCreateRefundRequest,
  useOrderDetail,
  useSubmitReturnWaybill,
} from '@/hooks/useOrders';
import { useStorefrontProducts } from '@/hooks/useProducts';
import { extractApiError } from '@/lib/axios';
import { mapOrderDetailToReceiptData } from '@/lib/domain/receipt-mapper';
import { launchPayment } from '@/lib/payment-launcher';
import { queryKeys } from '@/lib/query-keys';
import type { BankRefundInfo } from '@/services/orders.service';

export function useOrderDetailPage(orderNumber: string) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { addToCart } = useCart();
  const { cms } = useCms();

  const redirectTarget = orderNumber
    ? `/login?redirect=${encodeURIComponent(`/account/orders/${orderNumber}`)}`
    : '/login?redirect=/account';

  const { isAuthenticated, clearExpiredSession } = useCustomerGuard({
    redirectTo: redirectTarget,
  });

  const orderQuery = useOrderDetail(orderNumber, isAuthenticated, false);
  const order = orderQuery.data;

  const errorStatus = axios.isAxiosError(orderQuery.error)
    ? (orderQuery.error.response?.status ?? null)
    : null;
  const errorMessage = extractApiError(orderQuery.error, 'Failed to load order details.');

  useEffect(() => {
    if (errorStatus === 401) {
      clearExpiredSession(redirectTarget);
    }
  }, [errorStatus, clearExpiredSession, redirectTarget]);

  const canTrack = Boolean(
    order &&
      (order.status === 'PROCESSING' ||
        order.status === 'SHIPPED' ||
        order.status === 'COMPLETED' ||
        Boolean(order.waybillNumber))
  );

  const trackingQuery = useOrderTracking(
    order?.orderNumber ?? null,
    isAuthenticated && canTrack
  );

  const snapTokenMutation = useOrderSnapToken();
  const cancelMutation = useCancelOrder(orderNumber);
  const refundMutation = useCreateRefundRequest(orderNumber);
  const returnWaybillMutation = useSubmitReturnWaybill(orderNumber);
  const confirmDeliveryMutation = useConfirmOrderDelivery(orderNumber);
  const { products: storefrontProducts } = useStorefrontProducts();

  const [receiptOpen, setReceiptOpen] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [refundModalOpen, setRefundModalOpen] = useState(false);
  const [copiedField, setCopiedField] = useState<'order' | 'waybill' | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyText = async (text: string, field: 'order' | 'waybill', label: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      toast.success(`${label} copied`);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        setCopiedField((prev) => (prev === field ? null : prev));
      }, 2000);
    } catch {
      toast.error(`Unable to copy ${label.toLowerCase()}.`);
    }
  };

  const refreshOrderQueries = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.orders.detail(orderNumber) });
    if (order?.orderNumber && order.orderNumber !== orderNumber) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.orders.detail(order.orderNumber) });
    }
    void queryClient.invalidateQueries({ queryKey: queryKeys.account.orders });
    void orderQuery.refetch();
  };

  const handlePayNow = async () => {
    if (!order) return;
    try {
      const res = await snapTokenMutation.mutateAsync(order.orderNumber);
      const mode = launchPayment({
        gateway: res.paymentGateway ?? order.paymentGateway,
        snapToken: res.snapToken,
        redirectUrl: res.redirectUrl,
        callbacks: {
          onSuccess: () => {
            toast.success(`Payment completed for order ${order.orderNumber}!`);
            refreshOrderQueries();
          },
          onPending: () => {
            toast(`Payment is awaiting confirmation for order ${order.orderNumber}.`);
            refreshOrderQueries();
          },
          onError: () => {
            toast.error('Payment could not be completed. Please try again.');
          },
          onClose: () => {
            refreshOrderQueries();
          },
        },
      });

      if (mode === 'dev') {
        toast('Payment gateway development placeholder active. Order status refreshed.');
        refreshOrderQueries();
      } else if (mode === 'unavailable') {
        toast.error('Payment gateway is unavailable right now.');
      }
    } catch (err: unknown) {
      toast.error(extractApiError(err, 'Unable to initiate payment for this order.'));
    }
  };

  const handleBuyAgain = () => {
    if (!order) return;
    let addedCount = 0;
    for (const item of order.items) {
      const matched = storefrontProducts.find(
        (p) =>
          p.id === item.productId ||
          p.id === item.product?.id ||
          (item.product?.slug && p.slug === item.product.slug)
      );
      if (matched && (matched.stock === undefined || matched.stock > 0)) {
        addToCart(matched, item.quantity);
        addedCount += item.quantity;
      }
    }

    if (addedCount > 0) {
      toast.success(
        `Added ${addedCount} item${addedCount > 1 ? 's' : ''} from ${order.orderNumber} to your shopping bag.`
      );
    } else {
      toast('Some items are currently out of stock. Explore similar curated picks in our shop!');
      router.push('/shop');
    }
  };

  const whatsappHelpUrl = useMemo(() => {
    const waNumber =
      cms.store?.whatsappNumber || process.env.NEXT_PUBLIC_WA_NUMBER || '6281234567890';
    const orderRef = order?.orderNumber || orderNumber;
    const message = `Hello BabyShalls Boutique Malang, I would like assistance regarding order ${orderRef}.`;
    return `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;
  }, [cms.store?.whatsappNumber, order?.orderNumber, orderNumber]);

  const receiptData = useMemo(
    () => (order ? mapOrderDetailToReceiptData(order) : null),
    [order]
  );

  const latestResolution = order?.resolutions?.[0] ?? null;
  const hasActiveResolution = Boolean(
    latestResolution &&
      [
        'PENDING_REVIEW',
        'APPROVED_AWAITING_RETURN',
        'RETURN_SHIPPED',
        'RETURN_RECEIVED',
        'REFUND_PROCESSING',
        'AUTO_REFUND_NEEDED',
      ].includes(latestResolution.status)
  );

  const cancelMode: 'INSTANT' | 'REQUEST' | 'NONE' = useMemo(() => {
    if (!order || hasActiveResolution) return 'NONE';
    if (order.status === 'PENDING_PAYMENT') return 'INSTANT';
    if (order.status === 'PAID') return 'REQUEST';
    if (order.status === 'PROCESSING' && !order.waybillNumber?.trim()) return 'REQUEST';
    return 'NONE';
  }, [order, hasActiveResolution]);

  const canConfirmDelivery = Boolean(order && order.status === 'SHIPPED');

  const canRequestRefund = useMemo(() => {
    if (!order || hasActiveResolution) return false;
    if (order.status === 'SHIPPED') return true;
    if (order.status === 'COMPLETED') {
      const anchor = order.completedAt || order.deliveredAt || order.updatedAt;
      if (!anchor) return false;
      const deadline = new Date(anchor).getTime() + 3 * 24 * 60 * 60 * 1000;
      return new Date().getTime() <= deadline;
    }
    return false;
  }, [order, hasActiveResolution]);

  const needsBankInfo = useMemo(() => {
    if (!order || order.grandTotal <= 0) return false;
    const pm = (order.paymentMethod || '').toLowerCase();
    return !['credit_card', 'gopay', 'shopeepay', 'qris'].includes(pm);
  }, [order]);

  const handleCancelSubmit = async (payload: {
    reasonCode: string;
    reasonNote?: string | null;
    bankRefundInfo?: BankRefundInfo | null;
  }) => {
    try {
      const res = await cancelMutation.mutateAsync(payload);
      toast.success(res.message || 'Cancellation processed.');
      setCancelModalOpen(false);
      refreshOrderQueries();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to cancel order.'));
    }
  };

  const handleRefundSubmit = async (payload: {
    type: 'REFUND_ONLY' | 'RETURN_AND_REFUND';
    reasonCode: string;
    reasonNote: string;
    items: Array<{ orderItemId: string; quantity: number }>;
    evidenceUrls: string[];
    includeShipping: boolean;
    bankRefundInfo?: BankRefundInfo | null;
  }) => {
    try {
      const res = await refundMutation.mutateAsync(payload);
      toast.success(res.message || 'Refund request submitted.');
      setRefundModalOpen(false);
      refreshOrderQueries();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to submit refund request.'));
    }
  };

  const handleSubmitReturnWaybill = async (payload: {
    resolutionId: string;
    returnCourier: string;
    returnWaybill: string;
  }) => {
    try {
      await returnWaybillMutation.mutateAsync(payload);
      toast.success('Return waybill submitted.');
      refreshOrderQueries();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to submit return waybill.'));
    }
  };

  const handleConfirmDelivery = async () => {
    try {
      await confirmDeliveryMutation.mutateAsync();
      toast.success('Order marked as received & completed.');
      refreshOrderQueries();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to confirm delivery.'));
    }
  };

  return {
    isAuthenticated,
    order,
    isLoading: orderQuery.isLoading,
    isError: orderQuery.isError,
    errorStatus,
    errorMessage,
    refetchOrder: orderQuery.refetch,
    canTrack,
    trackingData: trackingQuery.data,
    isTrackingLoading: trackingQuery.isLoading,
    isTrackingError: trackingQuery.isError,
    copiedField,
    handleCopyText,
    handlePayNow,
    isPaying: snapTokenMutation.isPending,
    handleBuyAgain,
    whatsappHelpUrl,
    receiptData,
    receiptOpen,
    setReceiptOpen,
    latestResolution,
    cancelMode,
    canConfirmDelivery,
    canRequestRefund,
    needsBankInfo,
    cancelModalOpen,
    setCancelModalOpen,
    refundModalOpen,
    setRefundModalOpen,
    isCancelling: cancelMutation.isPending,
    isRequestingRefund: refundMutation.isPending,
    isSubmittingReturnWaybill: returnWaybillMutation.isPending,
    isConfirmingDelivery: confirmDeliveryMutation.isPending,
    handleCancelSubmit,
    handleRefundSubmit,
    handleSubmitReturnWaybill,
    handleConfirmDelivery,
  };
}

