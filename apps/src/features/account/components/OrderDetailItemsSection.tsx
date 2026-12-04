'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Tag } from 'lucide-react';
import type { AccountOrder } from '@/hooks/useAccount';
import { formatIDR } from '@/lib/utils';

export function OrderDetailItemsSection({ order }: { order: AccountOrder }) {
  return (
    <>
      <div>
        <h4 className="font-heading font-bold text-sm text-[#4A2A1C] mb-3">
          Items Ordered ({order.items.length})
        </h4>
        <div className="border border-[#F2E4D6] rounded-md divide-y divide-[#F2E4D6]">
          {order.items.map((item) => {
            const images = Array.isArray(item.product?.images)
              ? item.product.images.filter((img): img is string => typeof img === 'string')
              : [];
            const cover = images[0] || '/images/products/p-1-little-bear.png';
            const productHref = `/product/${item.product?.slug || item.productId}`;

            return (
              <div
                key={item.id}
                className="p-3.5 flex items-center justify-between gap-3 hover:bg-[#FFFBF5] transition-colors"
              >
                <Link href={productHref} className="flex items-center gap-3 min-w-0 flex-1 group">
                  <div className="relative w-14 h-14 rounded bg-[#FFF6EA] border border-[#E6D2C0] overflow-hidden shrink-0">
                    <Image
                      src={cover}
                      alt={item.product?.name || 'BabyShalls Item'}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-[#4A2A1C] group-hover:text-[#B05A26] truncate transition-colors">
                      {item.product?.name || 'Curated Book / Toy'}
                    </p>
                    <p className="text-[11px] text-[#7A5644] mt-0.5">
                      {item.quantity} × {formatIDR(item.price)}
                    </p>
                  </div>
                </Link>

                <span className="font-semibold text-[#4A2A1C] shrink-0">
                  {formatIDR(item.price * item.quantity)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="p-4 rounded-md bg-[#FFFBF5] border border-[#F2E4D6] space-y-2">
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
          <span className="font-heading font-bold text-base text-[#B05A26]">
            {formatIDR(order.grandTotal || order.totalAmount)}
          </span>
        </div>
      </div>
    </>
  );
}

