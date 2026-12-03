'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams, useSearchParams } from 'next/navigation';
import { Check, Clock, CreditCard, Loader2, XCircle } from 'lucide-react';
import { formatIDR } from '@/lib/utils';
import { useOrderDetail } from '@/hooks/useOrders';
import { useOrderSnapToken } from '@/hooks/useAccount';
import { extractApiError, USER_TOKEN_STORAGE_KEY } from '@/lib/axios';
import { openMidtransSnap } from '@/lib/midtrans-snap';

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

function OrderSuccessContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const orderId = typeof params?.id === 'string' ? params.id : '';
  const statusParam = (searchParams.get('status') || '').toLowerCase();

  const [hasUserToken, setHasUserToken] = useState(false);
  const [snapshotOrder, setSnapshotOrder] = useState<SavedOrderSnapshot | null>(null);
  const [pollTimedOut, setPollTimedOut] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const snapTokenMutation = useOrderSnapToken();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      setHasUserToken(Boolean(window.localStorage.getItem(USER_TOKEN_STORAGE_KEY)));
      const list = JSON.parse(localStorage.getItem('babyshalls_orders') || '[]');
      const found = list.find((o: SavedOrderSnapshot) => o.orderId === orderId);
      setSnapshotOrder(found || { orderId });
    } catch {
      setSnapshotOrder({ orderId });
    }
  }, [orderId]);

  useEffect(() => {
    if (statusParam !== 'paid') return;
    const timer = setTimeout(() => setPollTimedOut(true), 15000);
    return () => clearTimeout(timer);
  }, [statusParam]);

  const {
    data: liveOrder,
    isLoading: isLiveLoading,
    refetch: refetchLiveOrder,
  } = useOrderDetail(orderId, hasUserToken && Boolean(orderId), false);

  const shouldPollStatus =
    hasUserToken &&
    statusParam === 'paid' &&
    !pollTimedOut &&
    liveOrder?.status === 'PENDING_PAYMENT';

  useEffect(() => {
    if (!shouldPollStatus) return;
    const interval = setInterval(() => {
      void refetchLiveOrder();
    }, 3000);
    return () => clearInterval(interval);
  }, [shouldPollStatus, refetchLiveOrder]);

  const effectiveStatus = liveOrder?.status
    ? liveOrder.status
    : statusParam === 'pending'
      ? 'PENDING_PAYMENT'
      : snapshotOrder?.status === 'PENDING'
        ? 'PENDING_PAYMENT'
        : 'PAID';

  const isCancelled = effectiveStatus === 'CANCELLED';
  const isPending = effectiveStatus === 'PENDING_PAYMENT';
  const isPaidOrFurther =
    effectiveStatus === 'PAID' ||
    effectiveStatus === 'PROCESSING' ||
    effectiveStatus === 'SHIPPED' ||
    effectiveStatus === 'COMPLETED';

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

  const handlePayNow = async () => {
    if (!orderId || snapTokenMutation.isPending) return;
    setPaymentError(null);
    setPaymentMessage(null);
    try {
      const res = await snapTokenMutation.mutateAsync(orderId);
      const mode = openMidtransSnap(res.snapToken, res.redirectUrl, {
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
      });
      if (mode === 'dev') {
        setPaymentMessage('Midtrans development placeholder is active.');
        void refetchLiveOrder();
      } else if (mode === 'unavailable') {
        setPaymentError('Payment gateway popup is unavailable right now.');
      }
    } catch (err: unknown) {
      setPaymentError(extractApiError(err, 'Unable to initiate payment for this order.'));
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans">
      <main className="flex-1 py-14 sm:py-20 flex items-center justify-center px-4 bg-[#FFF6EA]">
        <div className="w-full max-w-[560px] bg-white border border-[#F2E4D6] rounded-[2px] p-8 sm:p-10 flex flex-col items-center text-center shadow-sm">
          <div className="relative w-44 h-44 mb-4">
            <Image
              src="/images/mascot/maskot-lompat-konfeti.png"
              alt={isPending ? 'Order Awaiting Payment' : 'Order Status'}
              fill
              priority
              className="object-contain"
            />
          </div>

          {isCancelled ? (
            <div className="inline-flex items-center gap-1.5 bg-[#FDF0ED] text-[#C0392B] text-xs font-semibold px-3 py-1 rounded-[2px] mb-3">
              <XCircle className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Order Cancelled</span>
            </div>
          ) : isPending ? (
            <div className="inline-flex items-center gap-1.5 bg-[#FFF1C7] text-[#8A5A00] text-xs font-semibold px-3 py-1 rounded-[2px] mb-3">
              <Clock className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>
                {shouldPollStatus
                  ? 'Confirming Payment...'
                  : 'Awaiting Payment (PENDING)'}
              </span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 bg-[#DDF1E5] text-[#2A6E37] text-xs font-semibold px-3 py-1 rounded-[2px] mb-3">
              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Payment Successful</span>
            </div>
          )}

          <h1 className="text-2xl sm:text-3xl font-medium text-[#4A2A1C] mb-2 tracking-tight">
            {isCancelled
              ? 'This order has been cancelled.'
              : isPending
                ? 'Your order has been recorded!'
                : 'Thank you, your order is received!'}
          </h1>

          <p className="text-sm text-[#7A5644] max-w-md mb-6 leading-relaxed">
            {isCancelled
              ? 'The payment window expired or the order was cancelled. Reserved items have been returned to catalog stock.'
              : isPending
                ? 'Payment has not been completed or is awaiting Midtrans confirmation. You can complete payment now or anytime through Order History in your Account page.'
                : 'We are carefully preparing your books. The automated tracking number will be updated in Order History once the package is handed over to the courier.'}
          </p>

          {paymentMessage && (
            <div className="w-full mb-4 p-3 bg-[#DDF1E5] border border-[#82BC85] text-[#2A6E37] text-xs rounded-[2px]">
              {paymentMessage}
            </div>
          )}

          {paymentError && (
            <div className="w-full mb-4 p-3 bg-[#FDF0ED] border border-[#F5C2B8] text-[#C0392B] text-xs rounded-[2px]">
              {paymentError}
            </div>
          )}

          <div className="w-full bg-[#FFF6EA] border border-[#F2E4D6] rounded-[2px] p-5 text-left mb-6 flex flex-col gap-2.5 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-[#E6D2C0]">
              <span className="text-[#7A5644]">Order Number</span>
              <span className="font-semibold text-[#4A2A1C]">{orderId || '-'}</span>
            </div>

            {typeof displayTotal === 'number' && (
              <div className="flex items-center justify-between">
                <span className="text-[#7A5644]">Total Payment</span>
                <span className="font-bold text-[#B05A26] text-sm">
                  {formatIDR(displayTotal)}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between">
              <span className="text-[#7A5644]">Status</span>
              <span className="font-medium text-[#4A2A1C] flex items-center gap-1.5">
                {(isLiveLoading || shouldPollStatus) && (
                  <Loader2 className="w-3 h-3 animate-spin text-[#B05A26]" />
                )}
                <span>
                  {isPending
                    ? 'PENDING (Awaiting Payment)'
                    : isPaidOrFurther
                      ? effectiveStatus
                      : effectiveStatus}
                </span>
              </span>
            </div>

            {displayShipping && (
              <div className="flex items-center justify-between">
                <span className="text-[#7A5644]">Shipping</span>
                <span className="font-medium text-[#4A2A1C]">{displayShipping}</span>
              </div>
            )}

            {displayAddress && (
              <div className="pt-2 border-t border-[#E6D2C0]">
                <span className="text-[#7A5644] block mb-0.5">Destination Address</span>
                <span className="font-medium text-[#4A2A1C] line-clamp-2">
                  {displayAddress}
                </span>
              </div>
            )}
          </div>

          <div className="w-full flex flex-col gap-3">
            {isPending && hasUserToken && (
              <button
                type="button"
                onClick={handlePayNow}
                disabled={snapTokenMutation.isPending}
                className="w-full py-3 bg-[#B05A26] hover:bg-[#8E431A] text-white font-semibold text-xs rounded-[2px] transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
              >
                {snapTokenMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Opening Payment...</span>
                  </>
                ) : (
                  <>
                    <CreditCard className="w-4 h-4" />
                    <span>Complete Payment Now</span>
                  </>
                )}
              </button>
            )}

            <div className="w-full flex flex-col sm:flex-row gap-3">
              <Link
                href="/account"
                className="flex-1 py-3 border border-[#4A2A1C] text-[#4A2A1C] hover:bg-[#FFF6EA] font-medium text-xs rounded-[2px] transition-colors flex items-center justify-center"
              >
                View Order History
              </Link>

              <Link
                href="/shop"
                className={`flex-1 py-3 font-medium text-xs rounded-[2px] transition-colors flex items-center justify-center shadow-sm ${
                  isPending && hasUserToken
                    ? 'border border-[#B05A26] text-[#B05A26] hover:bg-[#FFF6EA]'
                    : 'bg-[#B05A26] hover:bg-[#8E431A] text-white'
                }`}
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function OrderSuccessPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FFF6EA]" />}>
      <OrderSuccessContent />
    </Suspense>
  );
}
