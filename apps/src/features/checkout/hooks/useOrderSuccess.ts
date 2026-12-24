'use client';

import { useEffect, useState } from 'react';
import { useOrderSnapToken } from '@/hooks/useAccount';
import { useOrderDetail } from '@/hooks/useOrders';
import { hasCustomerToken } from '@/lib/auth-storage';
import { extractApiError } from '@/lib/axios';
import { mapOrderDetailToReceiptData } from '@/lib/domain/receipt-mapper';
import { launchPayment } from '@/lib/payment-launcher';
import type { ReceiptOrderData } from '@/lib/print-receipt';

interface SavedOrderSnapshot {
  orderId: string;
  customerName?: string;
  customerPhone?: string;
  deliveryMethod?: string;
  deliveryAddress?: string;
  paymentMethod?: string;
  totalAmount?: number;
  status?: string;
}

export function useOrderSuccess(orderId: string, statusParam: string) {
  const [hasUserToken, setHasUserToken] = useState(false);
  const [snapshotLoaded, setSnapshotLoaded] = useState(false);
  const [hasLocalSnapshot, setHasLocalSnapshot] = useState(false);
  const [snapshotOrder, setSnapshotOrder] = useState<SavedOrderSnapshot | null>(null);
  const [pollTimedOut, setPollTimedOut] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const snapTokenMutation = useOrderSnapToken();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        setHasUserToken(hasCustomerToken());
        const list = JSON.parse(localStorage.getItem('babyshalls_orders') || '[]');
        const found = list.find((o: SavedOrderSnapshot) => o.orderId === orderId);
        setHasLocalSnapshot(Boolean(found));
        setSnapshotOrder(found || { orderId });
      } catch {
        setHasLocalSnapshot(false);
        setSnapshotOrder({ orderId });
      } finally {
        setSnapshotLoaded(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  useEffect(() => {
    if (statusParam !== 'paid') return;
    const timer = setTimeout(() => setPollTimedOut(true), 15000);
    return () => clearTimeout(timer);
  }, [statusParam]);

  const shouldPollOrder = hasUserToken && statusParam === 'paid' && !pollTimedOut;

  const {
    data: liveOrder,
    isLoading: isLiveLoading,
    isError: isOrderError,
    error: orderError,
    refetch: refetchLiveOrder,
  } = useOrderDetail(orderId, hasUserToken && Boolean(orderId), shouldPollOrder);

  const orderErrStatus = (orderError as { response?: { status?: number } } | null)?.response?.status;
  const isDeniedByApi =
    hasUserToken && isOrderError && (orderErrStatus === 401 || orderErrStatus === 403 || orderErrStatus === 404);
  const isGuestWithoutSnapshot = snapshotLoaded && !hasUserToken && !hasLocalSnapshot && Boolean(orderId);
  const accessDenied = isDeniedByApi || isGuestWithoutSnapshot;
  const accessDeniedTitle = isDeniedByApi
    ? orderErrStatus === 404
      ? 'Order Not Found'
      : 'Access Denied'
    : 'Sign In Required';
  const accessDeniedMessage = isDeniedByApi
    ? orderErrStatus === 404
      ? 'We could not find an order matching this reference.'
      : 'You do not have permission to view this order.'
    : 'Please sign in to view this order confirmation.';

  const shouldPollStatus = shouldPollOrder && liveOrder?.status === 'PENDING_PAYMENT';

  const effectiveStatus = liveOrder?.status
    ? liveOrder.status
    : statusParam === 'pending'
      ? 'PENDING_PAYMENT'
      : snapshotOrder?.status === 'PENDING'
        ? 'PENDING_PAYMENT'
        : 'PAID';

  const isCancelled = effectiveStatus === 'CANCELLED';
  const isPending = effectiveStatus === 'PENDING_PAYMENT';

  const displayTotal =
    typeof liveOrder?.grandTotal === 'number'
      ? liveOrder.grandTotal
      : snapshotOrder?.totalAmount;

  const displayShipping = liveOrder?.courierCode
    ? `${liveOrder.courierCode.toUpperCase()}${liveOrder.courierService ? ` (${liveOrder.courierService})` : ''}`
    : snapshotOrder?.deliveryMethod;

  const displayAddress = liveOrder?.shippingAddress?.address
    ? [
        liveOrder.shippingAddress.address,
        liveOrder.shippingAddress.city,
        liveOrder.shippingAddress.postalCode,
      ]
        .filter(Boolean)
        .join(', ')
    : snapshotOrder?.deliveryAddress;

  const receiptData: ReceiptOrderData | null = accessDenied
    ? null
    : liveOrder
      ? mapOrderDetailToReceiptData(liveOrder, {
          customerName: snapshotOrder?.customerName,
          customerPhone: snapshotOrder?.customerPhone,
          deliveryAddress: snapshotOrder?.deliveryAddress,
        })
      : orderId
        ? {
            orderNumber: orderId,
            status: effectiveStatus,
            customerName: snapshotOrder?.customerName || 'BabyShalls Customer',
            customerPhone: snapshotOrder?.customerPhone || null,
            shippingAddress: displayAddress || 'Malang Boutique Pickup',
            courierCode: displayShipping || null,
            paymentMethod: snapshotOrder?.paymentMethod || 'Online Payment Gateway',
            subtotal: typeof displayTotal === 'number' ? displayTotal : 0,
            discountAmount: 0,
            shippingCost: 0,
            grandTotal: typeof displayTotal === 'number' ? displayTotal : 0,
            items: [],
          }
        : null;

  const handlePayNow = async () => {
    if (!orderId || snapTokenMutation.isPending) return;
    setPaymentError(null);
    setPaymentMessage(null);
    try {
      const res = await snapTokenMutation.mutateAsync(orderId);
      const mode = launchPayment({
        gateway: res.paymentGateway,
        snapToken: res.snapToken,
        redirectUrl: res.redirectUrl,
        callbacks: {
          onSuccess: () => {
            setPaymentMessage('Payment received! Refreshing order status...');
            void refetchLiveOrder();
          },
          onPending: () => {
            setPaymentMessage('Payment is awaiting completion.');
            void refetchLiveOrder();
          },
          onError: () => {
            setPaymentError('Payment could not be completed. Please try again.');
          },
          onClose: () => {
            void refetchLiveOrder();
          },
        },
      });
      if (mode === 'dev') {
        setPaymentMessage('Payment gateway development placeholder is active.');
        void refetchLiveOrder();
      } else if (mode === 'unavailable') {
        setPaymentError('Payment gateway is unavailable right now.');
      }
    } catch (err: unknown) {
      setPaymentError(extractApiError(err, 'Unable to initiate payment for this order.'));
    }
  };

  return {
    hasUserToken,
    snapshotLoaded,
    isLiveLoading,
    accessDenied,
    accessDeniedTitle,
    accessDeniedMessage,
    shouldPollStatus,
    effectiveStatus,
    isCancelled,
    isPending,
    displayTotal,
    displayShipping,
    displayAddress,
    receiptData,
    paymentMessage,
    paymentError,
    isPayPending: snapTokenMutation.isPending,
    handlePayNow,
  };
}

