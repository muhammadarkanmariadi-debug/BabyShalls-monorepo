'use client';

import React from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { getPaymentGatewayDisplayName } from '@/lib/payment-launcher';
import { formatIDR } from '@/lib/utils';

interface CartSummaryCardProps {
  totalCount: number;
  subtotal: number;
  onProceedToCheckout: () => void;
}

export function CartSummaryCard({
  totalCount,
  subtotal,
  onProceedToCheckout,
}: CartSummaryCardProps) {
  return (
    <aside className="w-full lg:w-[380px] shrink-0 sticky top-24 space-y-4">
      <div className="bg-white border border-[#F2E4D6] rounded-[2px] p-6 shadow-xs flex flex-col gap-5">
        <h2 className="text-lg font-medium text-[#4A2A1C] pb-2 border-b border-[#F2E4D6]">
          Order Summary
        </h2>

        <div className="flex flex-col gap-3 text-xs">
          <div className="flex items-center justify-between text-[#7A5644]">
            <span>
              Subtotal ({totalCount} {totalCount === 1 ? 'item' : 'items'})
            </span>
            <span className="font-semibold text-[#4A2A1C]">{formatIDR(subtotal)}</span>
          </div>

          <div className="flex items-center justify-between text-[#7A5644]">
            <span>Estimated Shipping</span>
            <span className="font-medium text-[#4A2A1C]">Calculated at checkout</span>
          </div>

          <div className="flex items-center justify-between text-[#7A5644]">
            <span>Gift Wrapping &amp; Card</span>
            <span className="font-semibold text-[#2A6E37]">FREE</span>
          </div>
        </div>

        <div className="pt-4 border-t border-[#F2E4D6] flex items-center justify-between">
          <span className="text-sm font-semibold text-[#4A2A1C]">Estimated total</span>
          <span className="text-2xl font-bold text-[#B05A26]">{formatIDR(subtotal)}</span>
        </div>

        <button
          type="button"
          onClick={onProceedToCheckout}
          className="w-full py-3.5 bg-[#B05A26] hover:bg-[#8E431A] text-white font-semibold text-xs rounded-[2px] transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm"
        >
          <span>Proceed to Checkout</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        <div className="space-y-1.5 pt-1 text-[11px] text-[#7A5644]">
          <div className="flex items-center gap-2">
            <Check className="w-3.5 h-3.5 text-[#2A6E37] shrink-0" />
            <span>Secure payment via {getPaymentGatewayDisplayName()}</span>
          </div>
          <div className="flex items-center gap-2">
            <Check className="w-3.5 h-3.5 text-[#2A6E37] shrink-0" />
            <span>QRIS, credit/debit card, virtual accounts</span>
          </div>
        </div>
      </div>
    </aside>
  );
}

