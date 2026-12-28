'use client';

import React, { useEffect } from 'react';
import { Printer, X } from 'lucide-react';
import { printOrderReceipt, type ReceiptOrderData } from '@/lib/print-receipt';
import { OrderReceiptPaper } from './OrderReceiptPaper';

interface OrderReceiptModalProps {
  order: ReceiptOrderData | null;
  onClose: () => void;
}

export function OrderReceiptModal({ order, onClose }: OrderReceiptModalProps) {
  useEffect(() => {
    if (!order) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [order, onClose]);

  if (!order) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#4A2A1C]/50 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Official Purchase Receipt ${order.orderNumber}`}
        className="w-full max-w-3xl bg-[#FFF6EA] border border-[#E6D2C0] rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        <div className="px-5 sm:px-6 py-3.5 bg-white border-b border-[#E6D2C0] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div>
            <h2 className="font-heading text-sm font-bold text-[#4A2A1C] tracking-tight">
              Official Purchase Receipt
            </h2>
            <p className="text-[11px] font-mono text-[#7A5644] mt-0.5">{order.orderNumber}</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => printOrderReceipt(order)}
              className="h-9 px-4 rounded-md bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close receipt preview"
              className="w-9 h-9 rounded-md border border-[#E6D2C0] bg-white hover:bg-[#FFFBF5] text-[#7A5644] hover:text-[#4A2A1C] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <OrderReceiptPaper order={order} />
      </div>
    </div>
  );
}
