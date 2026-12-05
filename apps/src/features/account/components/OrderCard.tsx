'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  CreditCard,
  ExternalLink,
  Eye,
  Loader2,
  ShoppingBag,
  Star,
  Store,
  Tag,
  Truck,
} from 'lucide-react';
import type { AccountOrder } from '@/hooks/useAccount';
import { formatIDR } from '@/lib/utils';
import { getOrderStatusMeta } from '@/lib/domain/order-status';

interface OrderCardProps {
  order: AccountOrder;
  isPayingThis: boolean;
  onTrack: (orderNumber: string) => void;
  onPayNow: (orderNumber: string) => void;
  onBuyAgain: (order: AccountOrder) => void;
}

export function OrderCard({
  order,
  isPayingThis,
  onTrack,
  onPayNow,
  onBuyAgain,
}: OrderCardProps) {
  const detailHref = `/account/orders/${encodeURIComponent(order.orderNumber)}`;
  const statusMeta = getOrderStatusMeta(order.status);
  const canTrack =
    order.status === 'PROCESSING' ||
    order.status === 'SHIPPED' ||
    order.status === 'COMPLETED' ||
    Boolean(order.waybillNumber);

  return (
    <div className="bg-white border border-[#F2E4D6] rounded-md shadow-xs overflow-hidden">
      <div className="px-5 py-3.5 border-b border-[#F2E4D6] bg-[#FFFBF5] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 font-heading font-bold text-[#4A2A1C]">
            <Store className="w-3.5 h-3.5 text-[#B05A26]" />
            <span>BabyShalls Boutique Malang</span>
          </span>
          <span className="text-[#E6D2C0]">|</span>
          <Link
            href={detailHref}
            className="font-mono font-semibold text-[#4A2A1C] hover:text-[#B05A26] transition-colors"
          >
            {order.orderNumber}
          </Link>
          <span className="text-[#7A5644] text-[11px]">
            {new Date(order.createdAt).toLocaleDateString('en-US', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {order.status === 'SHIPPED' && (
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-[#3F5FA0] font-medium">
              <Truck className="w-3.5 h-3.5" />
              <span>{statusMeta.subLabel}</span>
            </span>
          )}
          <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded ${statusMeta.badgeClass}`}>
            {statusMeta.label}
          </span>
        </div>
      </div>

      <div className="px-5 divide-y divide-[#F2E4D6]">
        {order.items.map((item) => {
          const images = Array.isArray(item.product?.images)
            ? item.product.images.filter((img): img is string => typeof img === 'string')
            : [];
          const cover = images[0] || '/images/products/p-1-little-bear.png';
          const productHref = `/product/${item.product?.slug || item.productId}`;

          return (
            <Link
              key={item.id}
              href={productHref}
              className="py-4 flex items-center justify-between gap-4 group"
            >
              <div className="flex items-center gap-3.5 min-w-0 flex-1">
                <div className="relative w-16 h-16 rounded-md bg-[#FFF6EA] border border-[#E6D2C0] overflow-hidden shrink-0">
                  <Image
                    src={cover}
                    alt={item.product?.name || 'BabyShalls Product'}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-xs sm:text-sm font-semibold text-[#4A2A1C] group-hover:text-[#B05A26] truncate transition-colors">
                    {item.product?.name || 'Curated Book / Toy'}
                  </h3>
                  <p className="text-[11px] text-[#7A5644] mt-0.5">
                    Qty: {item.quantity} × {formatIDR(item.price)}
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className="text-xs sm:text-sm font-semibold text-[#4A2A1C]">
                  {formatIDR(item.price * item.quantity)}
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="px-5 py-4 bg-[#FFFBF5] border-t border-[#F2E4D6] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#7A5644]">
            <span>
              Courier:{' '}
              <strong className="text-[#4A2A1C] uppercase">
                {order.courierCode || 'KiriminAja Malang'}
              </strong>
            </span>
            {order.waybillNumber && (
              <span className="font-mono text-[#B05A26] bg-white px-2 py-0.5 rounded border border-[#E6D2C0]">
                Waybill: {order.waybillNumber}
              </span>
            )}
            {order.couponCode && (
              <span className="inline-flex items-center gap-1 text-[#2A6E37] bg-[#DDF1E5] px-2 py-0.5 rounded font-medium">
                <Tag className="w-3 h-3" />
                <span>{order.couponCode}</span>
              </span>
            )}
          </div>

          <div className="flex items-baseline gap-2 ml-auto">
            <span className="text-xs text-[#7A5644]">Order Total:</span>
            <span className="font-heading font-bold text-base sm:text-lg text-[#B05A26]">
              {formatIDR(order.grandTotal || order.totalAmount)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          <Link
            href={detailHref}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#E6D2C0] hover:border-[#4A2A1C] text-[#4A2A1C] text-xs font-medium rounded-md transition-colors"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Order Details</span>
          </Link>

          {canTrack && (
            <button
              type="button"
              onClick={() => onTrack(order.orderNumber)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#B05A26] text-[#B05A26] hover:bg-[#FBE6D8]/50 text-xs font-semibold rounded-md transition-colors cursor-pointer"
            >
              <Truck className="w-3.5 h-3.5" />
              <span>Track Package</span>
            </button>
          )}

          {order.status === 'PENDING_PAYMENT' && (
            <button
              type="button"
              disabled={isPayingThis}
              onClick={() => onPayNow(order.orderNumber)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold rounded-md transition-colors cursor-pointer disabled:opacity-50 shadow-xs"
            >
              {isPayingThis ? (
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
          )}

          {order.status !== 'PENDING_PAYMENT' && (
            <button
              type="button"
              onClick={() => onBuyAgain(order)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold rounded-md transition-colors cursor-pointer shadow-xs"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Buy Again</span>
            </button>
          )}

          {order.status === 'COMPLETED' && (
            <a
              href="https://maps.google.com/?q=BabyShalls+Malang"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#E6D2C0] hover:border-[#B05A26] text-[#B05A26] text-xs font-semibold rounded-md transition-colors"
            >
              <Star className="w-3.5 h-3.5 fill-[#F7C94B] text-[#D89F29]" />
              <span>Review</span>
              <ExternalLink className="w-3 h-3 text-[#C9B3A5]" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

