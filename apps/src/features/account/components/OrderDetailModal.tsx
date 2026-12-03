'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  X,
  Package,
  MapPin,
  Truck,
  CreditCard,
  Tag,
  Loader2,
} from 'lucide-react';
import type { AccountOrder } from '@/hooks/useAccount';
import { formatIDR } from '@/lib/utils';

interface OrderDetailModalProps {
  order: AccountOrder | null;
  onClose: () => void;
  onTrack: (orderNumber: string) => void;
  onPayNow?: (orderNumber: string) => void;
  isPaying?: boolean;
}

export const getOrderStatusMeta = (status: AccountOrder['status']) => {
  switch (status) {
    case 'PENDING_PAYMENT':
      return {
        label: 'To Pay',
        subLabel: 'Awaiting payment',
        badgeClass: 'bg-[#FFF1C7] text-[#8A5A00] border border-[#F7C94B]/50',
      };
    case 'PAID':
      return {
        label: 'Paid',
        subLabel: 'Order confirmed',
        badgeClass: 'bg-[#E4ECFB] text-[#3F5FA0] border border-[#92B2F3]/50',
      };
    case 'PROCESSING':
      return {
        label: 'To Ship',
        subLabel: 'Being packed in Malang',
        badgeClass: 'bg-[#FBE6D8] text-[#B05A26] border border-[#EFA27A]/50',
      };
    case 'SHIPPED':
      return {
        label: 'In Transit',
        subLabel: 'On the way to you',
        badgeClass: 'bg-[#E4ECFB] text-[#3F5FA0] border border-[#92B2F3]/50',
      };
    case 'COMPLETED':
      return {
        label: 'Completed',
        subLabel: 'Order delivered',
        badgeClass: 'bg-[#DDF1E5] text-[#2A6E37] border border-[#A7DBB8]',
      };
    case 'CANCELLED':
      return {
        label: 'Cancelled',
        subLabel: 'Order cancelled',
        badgeClass: 'bg-[#FDF0ED] text-[#C0392B] border border-[#F5C2B8]',
      };
    default:
      return {
        label: status,
        subLabel: '',
        badgeClass: 'bg-[#FFF6EA] text-[#B05A26] border border-[#E6D2C0]',
      };
  }
};

export const OrderDetailModal: React.FC<OrderDetailModalProps> = ({
  order,
  onClose,
  onTrack,
  onPayNow,
  isPaying = false,
}) => {
  if (!order) return null;

  const statusMeta = getOrderStatusMeta(order.status);
  const canTrack =
    order.status === 'PROCESSING' ||
    order.status === 'SHIPPED' ||
    order.status === 'COMPLETED' ||
    Boolean(order.waybillNumber);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white border border-[#E6D2C0] rounded-md max-w-2xl w-full shadow-2xl relative text-left max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#F2E4D6] bg-[#FFFBF5] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Package className="w-5 h-5 text-[#B05A26] shrink-0" />
            <div className="min-w-0">
              <h3 className="font-heading text-base font-bold text-[#4A2A1C] truncate">
                Order Details
              </h3>
              <p className="text-[11px] text-[#7A5644] font-mono">
                {order.orderNumber} ·{' '}
                {new Date(order.createdAt).toLocaleDateString('en-US', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span
              className={`text-[11px] font-semibold px-2.5 py-1 rounded ${statusMeta.badgeClass}`}
            >
              {statusMeta.label}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="text-[#7A5644] hover:text-[#4A2A1C] p-1 cursor-pointer transition-colors"
              aria-label="Close order details"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs">
          {/* Delivery & Shipping Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-md bg-[#FFFBF5] border border-[#F2E4D6] space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-[#4A2A1C]">
                <MapPin className="w-3.5 h-3.5 text-[#B05A26]" />
                <span>Delivery Address</span>
              </div>
              <p className="font-semibold text-[#4A2A1C]">
                {order.shippingAddress?.recipientName || 'Customer'}
              </p>
              {order.shippingAddress?.phone && (
                <p className="text-[#7A5644]">{order.shippingAddress.phone}</p>
              )}
              <p className="text-[#7A5644] leading-relaxed">
                {order.shippingAddress?.address || 'Store Pickup / Address unavailable'}
                {order.shippingAddress?.city ? `, ${order.shippingAddress.city}` : ''}
              </p>
            </div>

            <div className="p-4 rounded-md bg-[#FFFBF5] border border-[#F2E4D6] space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-[#4A2A1C]">
                <Truck className="w-3.5 h-3.5 text-[#B05A26]" />
                <span>Logistics &amp; Courier</span>
              </div>
              <p className="text-[#4A2A1C] font-semibold uppercase">
                {order.courierCode || 'Malang Boutique Courier'}
                {order.courierService ? ` (${order.courierService})` : ''}
              </p>
              <p className="text-[#7A5644]">
                Origin: <span className="text-[#4A2A1C]">Kota Malang</span>
              </p>
              <p className="text-[#7A5644]">
                Waybill:{' '}
                <span className="font-mono font-semibold text-[#B05A26]">
                  {order.waybillNumber || 'Pending pickup'}
                </span>
              </p>
            </div>
          </div>

          {/* Items Breakdown */}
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
                    <Link
                      href={productHref}
                      className="flex items-center gap-3 min-w-0 flex-1 group"
                    >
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

          {/* Payment Summary */}
          <div className="p-4 rounded-md bg-[#FFFBF5] border border-[#F2E4D6] space-y-2">
            <div className="flex items-center justify-between text-[#7A5644]">
              <span>Items Subtotal</span>
              <span className="text-[#4A2A1C] font-medium">
                {formatIDR(order.totalAmount)}
              </span>
            </div>

            {order.discountAmount > 0 && (
              <div className="flex items-center justify-between text-[#2A6E37]">
                <span className="inline-flex items-center gap-1">
                  <Tag className="w-3.5 h-3.5" />
                  <span>
                    Voucher Discount{order.couponCode ? ` (${order.couponCode})` : ''}
                  </span>
                </span>
                <span className="font-semibold">-{formatIDR(order.discountAmount)}</span>
              </div>
            )}

            <div className="flex items-center justify-between text-[#7A5644]">
              <span>Shipping Fee</span>
              <span className="text-[#4A2A1C] font-medium">
                {formatIDR(order.shippingCost)}
              </span>
            </div>

            <div className="pt-2.5 border-t border-[#E6D2C0] flex items-center justify-between">
              <span className="font-heading font-bold text-sm text-[#4A2A1C]">
                Order Total
              </span>
              <span className="font-heading font-bold text-base text-[#B05A26]">
                {formatIDR(order.grandTotal || order.totalAmount)}
              </span>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-[#F2E4D6] bg-white flex flex-wrap items-center justify-end gap-2.5">
          {canTrack && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onTrack(order.orderNumber);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#B05A26] text-[#B05A26] hover:bg-[#FFF6EA] text-xs font-semibold rounded-md transition-colors cursor-pointer"
            >
              <Truck className="w-3.5 h-3.5" />
              <span>Track Package</span>
            </button>
          )}

          {order.status === 'PENDING_PAYMENT' && onPayNow && (
            <button
              type="button"
              disabled={isPaying}
              onClick={() => onPayNow(order.orderNumber)}
              className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold rounded-md transition-colors cursor-pointer disabled:opacity-50"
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
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 border border-[#E6D2C0] text-[#7A5644] hover:bg-[#FFF6EA] text-xs font-semibold rounded-md transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
