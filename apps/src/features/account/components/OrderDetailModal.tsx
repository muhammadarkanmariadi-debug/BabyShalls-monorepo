'use client';

import React, { useState } from 'react';
import { CreditCard, Loader2, MapPin, Package, Printer, Truck, X } from 'lucide-react';
import type { AccountOrder } from '@/hooks/useAccount';
import { getOrderStatusMeta } from '@/lib/domain/order-status';
import { mapAccountOrderToReceiptData } from '@/lib/domain/receipt-mapper';
import { OrderReceiptModal } from '@/components/receipt/OrderReceiptModal';
import { OrderDetailItemsSection } from './OrderDetailItemsSection';

export { getOrderStatusMeta };

interface OrderDetailModalProps {
  order: AccountOrder | null;
  onClose: () => void;
  onTrack: (orderNumber: string) => void;
  onPayNow?: (orderNumber: string) => void;
  isPaying?: boolean;
}

export const OrderDetailModal: React.FC<OrderDetailModalProps> = ({
  order,
  onClose,
  onTrack,
  onPayNow,
  isPaying = false,
}) => {
  const [receiptOpen, setReceiptOpen] = useState(false);

  if (!order) return null;

  const receiptData = mapAccountOrderToReceiptData(order);
  const statusMeta = getOrderStatusMeta(order.status);
  const canTrack =
    order.status === 'PROCESSING' ||
    order.status === 'SHIPPED' ||
    order.status === 'COMPLETED' ||
    Boolean(order.waybillNumber);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#4A2A1C]/45 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white border border-[#E6D2C0] rounded-md max-w-2xl w-full shadow-2xl relative text-left max-h-[90vh] flex flex-col overflow-hidden">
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
            <span className={`text-[11px] font-semibold px-2.5 py-1 rounded ${statusMeta.badgeClass}`}>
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

        <div className="p-6 overflow-y-auto space-y-5 text-xs">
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

          <OrderDetailItemsSection order={order} />
        </div>

        <div className="px-6 py-4 border-t border-[#F2E4D6] bg-white flex flex-wrap items-center justify-end gap-2.5">
          {order.status !== 'CANCELLED' && (
            <button
              type="button"
              onClick={() => setReceiptOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#E6D2C0] bg-[#FFFBF5] text-[#4A2A1C] hover:bg-[#FFF6EA] text-xs font-semibold rounded-md transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-[#B05A26]" />
              <span>Print Receipt</span>
            </button>
          )}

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

      <OrderReceiptModal
        order={receiptOpen ? receiptData : null}
        onClose={() => setReceiptOpen(false)}
      />
    </div>
  );
};
