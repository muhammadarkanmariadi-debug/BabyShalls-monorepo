'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Store, Tag } from 'lucide-react';
import type { OrderDetailResult } from '@/services/orders.service';
import { formatIDR } from '@/lib/utils';

interface OrderItemsBreakdownCardProps {
  order: OrderDetailResult;
}

function formatPaymentMethod(raw: string | null): string {
  if (!raw) return 'Midtrans Payment Gateway';
  if (raw === 'FREE_COUPON') return 'Voucher / Free Order';
  return raw
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

export function OrderItemsBreakdownCard({ order }: OrderItemsBreakdownCardProps) {
  return (
    <section className="bg-white border border-[#F2E4D6] rounded-md shadow-xs overflow-hidden">
      <div className="px-4 py-3.5 sm:px-6 border-b border-[#F2E4D6] bg-[#FFFBF5] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Store className="w-4 h-4 text-[#B05A26]" />
          <h2 className="font-heading font-bold text-sm text-[#4A2A1C]">
            BabyShalls Boutique Malang
          </h2>
        </div>
        <span className="text-xs text-[#7A5644]">
          {order.items.length} {order.items.length === 1 ? 'item' : 'items'}
        </span>
      </div>

      <div className="px-4 sm:px-6 divide-y divide-[#F2E4D6]">
        {order.items.map((item) => {
          const images = Array.isArray(item.product?.images)
            ? item.product.images.filter((img): img is string => typeof img === 'string')
            : [];
          const cover = images[0] || '/images/products/p-1-little-bear.png';
          const productHref = `/product/${item.product?.slug || item.productId}`;
          const isPreloved = item.product?.condition === 'PRELOVED';

          return (
            <div key={item.id} className="py-4 flex items-center justify-between gap-4">
              <Link href={productHref} className="flex items-center gap-3.5 min-w-0 flex-1 group">
                <div className="relative w-16 h-16 rounded-md bg-[#FFF6EA] border border-[#E6D2C0] overflow-hidden shrink-0">
                  <Image
                    src={cover}
                    alt={item.product?.name || 'BabyShalls Item'}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-semibold text-[#4A2A1C] group-hover:text-[#B05A26] truncate transition-colors">
                    {item.product?.name || 'Curated Book / Toy'}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    {isPreloved && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#FFF1C7] text-[#8A5A00]">
                        Preloved{item.product?.prelovedGrade ? ` · ${item.product.prelovedGrade}` : ''}
                      </span>
                    )}
                    {item.product?.sku && (
                      <span className="text-[10px] font-mono text-[#7A5644]">
                        SKU: {item.product.sku}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#7A5644] mt-1">
                    {item.quantity} × {formatIDR(item.price)}
                  </p>
                </div>
              </Link>

              <span className="text-xs sm:text-sm font-semibold text-[#4A2A1C] shrink-0">
                {formatIDR(item.price * item.quantity)}
              </span>
            </div>
          );
        })}
      </div>

      <div className="px-4 py-4 sm:px-6 bg-[#FFFBF5] border-t border-[#F2E4D6] space-y-2 text-xs">
        <div className="flex items-center justify-between text-[#7A5644]">
          <span>Payment Method</span>
          <span className="text-[#4A2A1C] font-medium">
            {formatPaymentMethod(order.paymentMethod)}
          </span>
        </div>

        <div className="flex items-center justify-between text-[#7A5644]">
          <span>Items Subtotal</span>
          <span className="text-[#4A2A1C] font-medium">{formatIDR(order.totalAmount)}</span>
        </div>

        {order.discountAmount > 0 && (
          <div className="flex items-center justify-between text-[#2A6E37]">
            <span className="inline-flex items-center gap-1">
              <Tag className="w-3.5 h-3.5" />
              <span>Voucher Discount{order.couponCode ? ` (${order.couponCode})` : ''}</span>
            </span>
            <span className="font-semibold">-{formatIDR(order.discountAmount)}</span>
          </div>
        )}

        <div className="flex items-center justify-between text-[#7A5644]">
          <span>Shipping Fee</span>
          <span className="text-[#4A2A1C] font-medium">{formatIDR(order.shippingCost)}</span>
        </div>

        <div className="pt-2.5 border-t border-[#E6D2C0] flex items-center justify-between">
          <span className="font-heading font-bold text-sm text-[#4A2A1C]">Order Total</span>
          <span className="font-heading font-bold text-base sm:text-lg text-[#B05A26]">
            {formatIDR(order.grandTotal || order.totalAmount)}
          </span>
        </div>
      </div>
    </section>
  );
}

