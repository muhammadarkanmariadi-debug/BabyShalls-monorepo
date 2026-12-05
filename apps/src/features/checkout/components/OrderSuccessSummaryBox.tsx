'use client';

import React from 'react';
import Link from 'next/link';
import { CreditCard, Loader2, Printer } from 'lucide-react';
import { formatIDR } from '@/lib/utils';

interface OrderSuccessSummaryBoxProps {
  orderId: string;
  displayTotal?: number;
  isLiveLoading: boolean;
  shouldPollStatus: boolean;
  isPending: boolean;
  isCancelled: boolean;
  effectiveStatus: string;
  displayShipping?: string;
  displayAddress?: string;
  hasUserToken: boolean;
  canPrintReceipt: boolean;
  isPayPending: boolean;
  onPayNow: () => void;
  onOpenReceipt: () => void;
}

export function OrderSuccessSummaryBox({
  orderId,
  displayTotal,
  isLiveLoading,
  shouldPollStatus,
  isPending,
  isCancelled,
  effectiveStatus,
  displayShipping,
  displayAddress,
  hasUserToken,
  canPrintReceipt,
  isPayPending,
  onPayNow,
  onOpenReceipt,
}: OrderSuccessSummaryBoxProps) {
  return (
    <>
      <div className="w-full bg-[#FFF6EA] border border-[#F2E4D6] rounded-[2px] p-5 text-left mb-6 flex flex-col gap-2.5 text-xs">
        <div className="flex items-center justify-between pb-2 border-b border-[#E6D2C0]">
          <span className="text-[#7A5644]">Order Number</span>
          <span className="font-semibold text-[#4A2A1C]">{orderId || '-'}</span>
        </div>

        {typeof displayTotal === 'number' && (
          <div className="flex items-center justify-between">
            <span className="text-[#7A5644]">Total Payment</span>
            <span className="font-bold text-[#B05A26] text-sm">{formatIDR(displayTotal)}</span>
          </div>
        )}

        <div className="flex items-center justify-between">
          <span className="text-[#7A5644]">Status</span>
          <span className="font-medium text-[#4A2A1C] flex items-center gap-1.5">
            {(isLiveLoading || shouldPollStatus) && (
              <Loader2 className="w-3 h-3 animate-spin text-[#B05A26]" />
            )}
            <span>{isPending ? 'PENDING (Awaiting Payment)' : effectiveStatus}</span>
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
            <span className="font-medium text-[#4A2A1C] line-clamp-2">{displayAddress}</span>
          </div>
        )}
      </div>

      <div className="w-full flex flex-col gap-3">
        {isPending && hasUserToken && (
          <button
            type="button"
            onClick={onPayNow}
            disabled={isPayPending}
            className="w-full py-3 bg-[#B05A26] hover:bg-[#8E431A] text-white font-semibold text-xs rounded-[2px] transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
          >
            {isPayPending ? (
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

        {canPrintReceipt && !isCancelled && (
          <button
            type="button"
            onClick={onOpenReceipt}
            className="w-full py-2.5 border border-[#E6D2C0] bg-[#FFFBF5] hover:bg-[#FFF6EA] text-[#4A2A1C] font-semibold text-xs rounded-[2px] transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4 text-[#B05A26]" />
            <span>Preview &amp; Print Official Receipt</span>
          </button>
        )}

        <div className="w-full flex flex-col sm:flex-row gap-3">
          <Link
            href={orderId ? `/account/orders/${encodeURIComponent(orderId)}` : '/account?tab=orders'}
            className="flex-1 py-3 border border-[#4A2A1C] text-[#4A2A1C] hover:bg-[#FFF6EA] font-medium text-xs rounded-[2px] transition-colors flex items-center justify-center"
          >
            {orderId ? 'View Order Details' : 'View Order History'}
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
    </>
  );
}

