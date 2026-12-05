'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, ChevronRight, Copy } from 'lucide-react';
import type { OrderDetailResult } from '@/services/orders.service';
import { getOrderStatusMeta } from '@/lib/domain/order-status';

interface OrderDetailHeaderProps {
  order: OrderDetailResult;
  copied: boolean;
  onCopyOrderNumber: () => void;
}

export function OrderDetailHeader({
  order,
  copied,
  onCopyOrderNumber,
}: OrderDetailHeaderProps) {
  const statusMeta = getOrderStatusMeta(order.status);
  const formattedCreatedAt = new Date(order.createdAt).toLocaleString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="space-y-3">
      <nav
        aria-label="Breadcrumb"
        className="hidden sm:flex items-center gap-1.5 text-xs text-[#7A5644]"
      >
        <Link href="/" className="hover:text-[#B05A26] transition-colors">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-[#C9B3A5]" />
        <Link href="/account" className="hover:text-[#B05A26] transition-colors">
          My Account
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-[#C9B3A5]" />
        <Link href="/account?tab=orders" className="hover:text-[#B05A26] transition-colors">
          My Orders
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-[#C9B3A5]" />
        <span className="font-mono font-semibold text-[#4A2A1C]">{order.orderNumber}</span>
      </nav>

      <header className="bg-white border border-[#F2E4D6] rounded-md px-4 py-3.5 sm:px-6 sm:py-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/account?tab=orders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A5644] hover:text-[#B05A26] transition-colors shrink-0 group"
          >
            <ArrowLeft className="w-4 h-4 text-[#B05A26] transition-transform group-hover:-translate-x-0.5" />
            <span>Back to Orders</span>
          </Link>
          <span className="hidden sm:inline text-[#E6D2C0]">|</span>
          <span className="hidden sm:inline text-xs text-[#7A5644] truncate">
            Placed on {formattedCreatedAt}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 ml-auto">
          <div className="inline-flex items-center gap-1.5 bg-[#FFFBF5] border border-[#E6D2C0] rounded px-2.5 py-1">
            <span className="text-[11px] text-[#7A5644]">Order ID</span>
            <span className="font-mono text-xs font-bold text-[#4A2A1C]">
              {order.orderNumber}
            </span>
            <button
              type="button"
              onClick={onCopyOrderNumber}
              aria-label="Copy order number"
              className="text-[#7A5644] hover:text-[#B05A26] p-0.5 transition-colors cursor-pointer"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[#2A6E37]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          <span
            className={`text-[11px] font-semibold px-2.5 py-1 rounded ${statusMeta.badgeClass}`}
          >
            {statusMeta.label}
          </span>
        </div>

        <p className="w-full sm:hidden text-[11px] text-[#7A5644]">
          Placed on {formattedCreatedAt}
        </p>
      </header>
    </div>
  );
}

