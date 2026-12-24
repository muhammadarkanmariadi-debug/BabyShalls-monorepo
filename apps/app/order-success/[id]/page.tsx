'use client';

import React, { Suspense, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { Check, Clock, Lock, XCircle } from 'lucide-react';
import { OrderReceiptModal } from '@/components/receipt/OrderReceiptModal';
import { OrderSuccessSummaryBox } from '@/features/checkout/components/OrderSuccessSummaryBox';
import { useOrderSuccess } from '@/features/checkout/hooks/useOrderSuccess';

function OrderSuccessContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const orderId = typeof params?.id === 'string' ? params.id : '';
  const statusParam = (searchParams.get('status') || '').toLowerCase();
  const [receiptOpen, setReceiptOpen] = useState(false);

  const state = useOrderSuccess(orderId, statusParam);

  if (!state.snapshotLoaded || (state.hasUserToken && state.isLiveLoading)) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center font-sans text-xs text-[#7A5644]">
        Loading order confirmation...
      </div>
    );
  }

  if (state.accessDenied) {
    return (
      <div className="min-h-screen bg-white flex flex-col font-sans">
        <main className="flex-1 py-14 sm:py-20 flex items-center justify-center px-4 bg-white">
          <div className="w-full max-w-[520px] bg-white border border-[#F2E4D6] rounded-[2px] p-8 sm:p-10 flex flex-col items-center text-center shadow-sm">
            <div className="inline-flex items-center gap-1.5 bg-[#FDF0ED] border border-[#F5C2B8] text-[#C0392B] text-xs font-semibold px-3 py-1 rounded-[2px] mb-4">
              <Lock className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>{state.accessDeniedTitle}</span>
            </div>
            <h1 className="font-heading text-2xl font-medium text-[#4A2A1C] mb-2">
              {state.accessDeniedTitle}
            </h1>
            <p className="text-sm text-[#7A5644] max-w-sm mb-6 leading-relaxed">
              {state.accessDeniedMessage}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {!state.hasUserToken ? (
                <Link
                  href={`/login?redirect=/order-success/${encodeURIComponent(orderId)}`}
                  className="px-6 py-2.5 bg-[#B05A26] hover:bg-[#8E431A] text-white text-sm font-medium rounded-[2px] transition-colors"
                >
                  Sign In
                </Link>
              ) : (
                <Link
                  href="/account?tab=orders"
                  className="px-6 py-2.5 bg-[#B05A26] hover:bg-[#8E431A] text-white text-sm font-medium rounded-[2px] transition-colors"
                >
                  Back to My Orders
                </Link>
              )}
              <Link
                href="/shop"
                className="px-6 py-2.5 bg-[#FFF6EA] border border-[#E6D2C0] hover:border-[#B05A26] text-[#4A2A1C] text-sm font-medium rounded-[2px] transition-colors"
              >
                Browse Shop
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans">
      <main className="flex-1 py-14 sm:py-20 flex items-center justify-center px-4 bg-white">
        <div className="w-full max-w-[560px] bg-white border border-[#F2E4D6] rounded-[2px] p-8 sm:p-10 flex flex-col items-center text-center shadow-sm">
          <div className="relative w-44 h-44 mb-4">
            <Image
              src="/images/mascot/maskot-lompat-konfeti.png"
              alt={state.isPending ? 'Order Awaiting Payment' : 'Order Status'}
              fill
              priority
              className="object-contain"
            />
          </div>

          {state.isCancelled ? (
            <div className="inline-flex items-center gap-1.5 bg-[#FDF0ED] text-[#C0392B] text-xs font-semibold px-3 py-1 rounded-[2px] mb-3">
              <XCircle className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Order Cancelled</span>
            </div>
          ) : state.isPending ? (
            <div className="inline-flex items-center gap-1.5 bg-[#FFF1C7] text-[#8A5A00] text-xs font-semibold px-3 py-1 rounded-[2px] mb-3">
              <Clock className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>
                {state.shouldPollStatus ? 'Confirming Payment...' : 'Awaiting Payment (PENDING)'}
              </span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 bg-[#DDF1E5] text-[#2A6E37] text-xs font-semibold px-3 py-1 rounded-[2px] mb-3">
              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Payment Successful</span>
            </div>
          )}

          <h1 className="text-2xl sm:text-3xl font-medium text-[#4A2A1C] mb-2 tracking-tight">
            {state.isCancelled
              ? 'This order has been cancelled.'
              : state.isPending
                ? 'Your order has been recorded!'
                : 'Thank you, your order is received!'}
          </h1>

          <p className="text-sm text-[#7A5644] max-w-md mb-6 leading-relaxed">
            {state.isCancelled
              ? 'The payment window expired or the order was cancelled. Reserved items have been returned to catalog stock.'
              : state.isPending
                ? 'Payment has not been completed or is awaiting payment confirmation. You can complete payment now or anytime through Order History in your Account page.'
                : 'We are carefully preparing your books. The automated tracking number will be updated in Order History once the package is handed over to the courier.'}
          </p>

          {state.paymentMessage && (
            <div className="w-full mb-4 p-3 bg-[#DDF1E5] border border-[#82BC85] text-[#2A6E37] text-xs rounded-[2px]">
              {state.paymentMessage}
            </div>
          )}

          {state.paymentError && (
            <div className="w-full mb-4 p-3 bg-[#FDF0ED] border border-[#F5C2B8] text-[#C0392B] text-xs rounded-[2px]">
              {state.paymentError}
            </div>
          )}

          <OrderSuccessSummaryBox
            orderId={orderId}
            displayTotal={state.displayTotal}
            isLiveLoading={state.isLiveLoading}
            shouldPollStatus={state.shouldPollStatus}
            isPending={state.isPending}
            isCancelled={state.isCancelled}
            effectiveStatus={state.effectiveStatus}
            displayShipping={state.displayShipping}
            displayAddress={state.displayAddress}
            hasUserToken={state.hasUserToken}
            canPrintReceipt={Boolean(state.receiptData)}
            isPayPending={state.isPayPending}
            onPayNow={() => void state.handlePayNow()}
            onOpenReceipt={() => setReceiptOpen(true)}
          />
        </div>
      </main>

      <OrderReceiptModal
        order={receiptOpen ? state.receiptData : null}
        onClose={() => setReceiptOpen(false)}
      />
    </div>
  );
}

export default function OrderSuccessPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <OrderSuccessContent />
    </Suspense>
  );
}
