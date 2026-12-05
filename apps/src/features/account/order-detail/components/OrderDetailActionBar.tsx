'use client';

import React from 'react';
import {
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Loader2,
  MessageCircle,
  Printer,
  RotateCcw,
  ShoppingBag,
  Star,
  XCircle,
} from 'lucide-react';
import type { OrderDetailResult } from '@/services/orders.service';

interface OrderDetailActionBarProps {
  order: OrderDetailResult;
  whatsappHelpUrl: string;
  isPaying: boolean;
  cancelMode: 'INSTANT' | 'REQUEST' | 'NONE';
  canConfirmDelivery: boolean;
  canRequestRefund: boolean;
  isConfirmingDelivery: boolean;
  onPayNow: () => void;
  onBuyAgain: () => void;
  onOpenReceipt: () => void;
  onOpenCancel: () => void;
  onOpenRefund: () => void;
  onConfirmDelivery: () => void;
}

export function OrderDetailActionBar({
  order,
  whatsappHelpUrl,
  isPaying,
  cancelMode,
  canConfirmDelivery,
  canRequestRefund,
  isConfirmingDelivery,
  onPayNow,
  onBuyAgain,
  onOpenReceipt,
  onOpenCancel,
  onOpenRefund,
  onConfirmDelivery,
}: OrderDetailActionBarProps) {
  return (
    <section className="bg-white border border-[#F2E4D6] rounded-md p-4 sm:p-5 shadow-xs flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <a
          href={whatsappHelpUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#FFFBF5] border border-[#E6D2C0] hover:border-[#2A6E37] text-[#4A2A1C] text-xs font-semibold rounded-md transition-colors"
        >
          <MessageCircle className="w-3.5 h-3.5 text-[#2A6E37]" />
          <span>Contact Boutique</span>
        </a>
        <span className="hidden sm:inline text-[11px] text-[#7A5644]">
          Need help with this order? Message our Malang team.
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 ml-auto">
        {cancelMode !== 'NONE' && (
          <button
            type="button"
            onClick={onOpenCancel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#F5C2B8] bg-[#FDF0ED] text-[#C0392B] hover:bg-[#F5C2B8]/40 text-xs font-semibold rounded-md transition-colors cursor-pointer"
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>{cancelMode === 'INSTANT' ? 'Cancel Order' : 'Request Cancel'}</span>
          </button>
        )}

        {canRequestRefund && (
          <button
            type="button"
            onClick={onOpenRefund}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#E6D2C0] bg-[#FFFBF5] text-[#4A2A1C] hover:border-[#B05A26] text-xs font-semibold rounded-md transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#B05A26]" />
            <span>Return / Refund</span>
          </button>
        )}

        {canConfirmDelivery && (
          <button
            type="button"
            disabled={isConfirmingDelivery}
            onClick={onConfirmDelivery}
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#82BC85] bg-[#DDF1E5] text-[#2A6E37] hover:bg-[#82BC85]/30 text-xs font-semibold rounded-md transition-colors cursor-pointer disabled:opacity-50"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{isConfirmingDelivery ? 'Confirming...' : 'Order Received'}</span>
          </button>
        )}

        {order.status !== 'CANCELLED' && order.status !== 'REFUNDED' && (
          <button
            type="button"
            onClick={onOpenReceipt}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#E6D2C0] bg-[#FFFBF5] text-[#4A2A1C] hover:bg-[#FFF6EA] text-xs font-semibold rounded-md transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-[#B05A26]" />
            <span>Print Receipt</span>
          </button>
        )}

        {order.status === 'COMPLETED' && (
          <a
            href="https://maps.google.com/?q=BabyShalls+Malang"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#E6D2C0] hover:border-[#B05A26] text-[#B05A26] text-xs font-semibold rounded-md transition-colors"
          >
            <Star className="w-3.5 h-3.5 fill-[#F7C94B] text-[#8A5A00]" />
            <span>Write a Review</span>
            <ExternalLink className="w-3 h-3 text-[#C9B3A5]" />
          </a>
        )}

        {order.status === 'PENDING_PAYMENT' ? (
          <button
            type="button"
            disabled={isPaying}
            onClick={onPayNow}
            className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold rounded-md transition-colors cursor-pointer disabled:opacity-50 shadow-xs"
          >
            {isPaying ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Opening Payment...</span>
              </>
            ) : (
              <>
                <CreditCard className="w-3.5 h-3.5" />
                <span>Pay Now</span>
              </>
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={onBuyAgain}
            className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold rounded-md transition-colors cursor-pointer shadow-xs"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Buy Again</span>
          </button>
        )}
      </div>
    </section>
  );
}

