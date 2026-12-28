'use client';

import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Gift,
  Loader2,
  MapPin,
  PackageCheck,
  Truck,
} from 'lucide-react';
import type { OrderTrackingData } from '@/hooks/useAccount';
import type { OrderDetailResult } from '@/services/orders.service';
import {
  formatTrackingDate,
  getTrackingMessage,
  getTrackingStatus,
} from '@/lib/domain/tracking-format';

interface OrderLogisticsSectionProps {
  order: OrderDetailResult;
  canTrack: boolean;
  trackingData: OrderTrackingData | undefined;
  isTrackingLoading: boolean;
  isTrackingError: boolean;
  copiedWaybill: boolean;
  onCopyWaybill: () => void;
}

export function OrderLogisticsSection({
  order,
  canTrack,
  trackingData,
  isTrackingLoading,
  isTrackingError,
  copiedWaybill,
  onCopyWaybill,
}: OrderLogisticsSectionProps) {
  const [expanded, setExpanded] = useState(false);
  const addr = order.shippingAddress || {};
  const history = trackingData?.history ?? [];
  const latestCheckpoint = history[0];
  const visibleCheckpoints = expanded ? history : history.slice(0, 1);

  return (
    <section className="bg-white border border-[#F2E4D6] rounded-md shadow-xs overflow-hidden grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#F2E4D6]">
      <div className="p-4 sm:p-6 space-y-3 text-xs">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#B05A26] shrink-0" />
          <h2 className="font-heading font-bold text-sm text-[#4A2A1C]">Delivery Address</h2>
        </div>

        <div className="space-y-1">
          <p className="font-semibold text-[#4A2A1C] text-sm">
            {addr.recipientName || 'Customer'}
          </p>
          {addr.phone && <p className="text-[#7A5644]">{addr.phone}</p>}
          <p className="text-[#7A5644] leading-relaxed">
            {addr.address || 'Malang Boutique Pickup / Address unavailable'}
            {addr.city ? `, ${addr.city}` : ''}
            {addr.postalCode ? ` ${addr.postalCode}` : ''}
          </p>
        </div>

        {(addr.isGift || addr.giftNote || addr.orderNotes) && (
          <div className="pt-2.5 border-t border-[#F2E4D6] space-y-1.5">
            {addr.isGift && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#FBE6D8] text-[#B05A26] font-semibold text-[11px]">
                <Gift className="w-3.5 h-3.5" />
                <span>Gift Wrap Requested</span>
              </div>
            )}
            {addr.giftNote && (
              <p className="text-[11px] text-[#7A5644]">
                <span className="font-semibold text-[#4A2A1C]">Gift Note:</span> {addr.giftNote}
              </p>
            )}
            {addr.orderNotes && (
              <p className="text-[11px] text-[#7A5644]">
                <span className="font-semibold text-[#4A2A1C]">Order Note:</span> {addr.orderNotes}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="p-4 sm:p-6 space-y-3 text-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-[#B05A26] shrink-0" />
            <h2 className="font-heading font-bold text-sm text-[#4A2A1C]">
              Shipping &amp; Tracking
            </h2>
          </div>
          {trackingData && (
            <span
              className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                trackingData.isDelivered
                  ? 'bg-[#DDF1E5] text-[#2A6E37]'
                  : trackingData.waybillNumber
                    ? 'bg-[#E4ECFB] text-[#3F5FA0]'
                    : 'bg-[#FFF6EA] text-[#B05A26]'
              }`}
            >
              {trackingData.isDelivered
                ? 'Delivered'
                : trackingData.waybillNumber
                  ? 'In Transit'
                  : 'Preparing'}
            </span>
          )}
        </div>

        <div className="p-3 rounded-md bg-[#FFFBF5] border border-[#F2E4D6] space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#7A5644]">Courier</span>
            <span className="font-semibold text-[#4A2A1C] uppercase">
              {order.courierCode || 'Malang Boutique Courier'}
              {order.courierService ? ` (${order.courierService})` : ''}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#7A5644]">Origin</span>
            <span className="font-medium text-[#4A2A1C]">Kota Malang</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#7A5644]">Waybill</span>
            {order.waybillNumber ? (
              <div className="inline-flex items-center gap-1.5">
                <span className="font-mono font-semibold text-[#B05A26]">
                  {order.waybillNumber}
                </span>
                <button
                  type="button"
                  onClick={onCopyWaybill}
                  aria-label="Copy waybill number"
                  className="text-[#7A5644] hover:text-[#B05A26] p-0.5 transition-colors cursor-pointer"
                >
                  {copiedWaybill ? (
                    <Check className="w-3.5 h-3.5 text-[#2A6E37]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            ) : (
              <span className="text-[#7A5644]">
                {order.status === 'CANCELLED' ? 'Cancelled' : 'Pending courier pickup'}
              </span>
            )}
          </div>
        </div>

        {canTrack && (
          <div className="pt-1 space-y-2.5">
            {isTrackingLoading ? (
              <div className="flex items-center gap-2 text-[#7A5644] py-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#B05A26]" />
                <span>Loading live courier updates...</span>
              </div>
            ) : isTrackingError ? (
              <p className="text-[11px] text-[#7A5644]">
                Live courier checkpoints are temporarily unavailable. Please check back shortly.
              </p>
            ) : latestCheckpoint ? (
              <>
                <div className="relative pl-5 space-y-3 before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-px before:bg-[#E6D2C0]">
                  {visibleCheckpoints.map((step, idx) => {
                    const statusLabel = getTrackingStatus(step);
                    const messageText = getTrackingMessage(step);
                    const dateLabel = formatTrackingDate(step, {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    });
                    return (
                    <div key={`${step.timestamp || step.date || idx}-${idx}`} className="relative">
                      <span
                        className={`absolute -left-5 top-0.5 w-3.5 h-3.5 rounded-full border flex items-center justify-center bg-white ${
                          idx === 0
                            ? 'border-[#B05A26] text-[#B05A26]'
                            : 'border-[#C9B3A5] text-[#7A5644]'
                        }`}
                      >
                        {idx === 0 ? (
                          <PackageCheck className="w-2.5 h-2.5" />
                        ) : (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#C9B3A5]" />
                        )}
                      </span>
                      <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
                        <span className="font-semibold text-[#4A2A1C] uppercase">
                          {statusLabel}
                        </span>
                        {dateLabel && <span className="text-[#7A5644]">{dateLabel}</span>}
                      </div>
                      {messageText && (
                        <p className="text-[#4A2A1C] mt-0.5 leading-relaxed">{messageText}</p>
                      )}
                      {step.location && (
                        <p className="text-[11px] text-[#7A5644] mt-0.5">{step.location}</p>
                      )}
                    </div>
                    );
                  })}
                </div>

                {history.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setExpanded((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B05A26] hover:text-[#8E431A] cursor-pointer"
                  >
                    {expanded ? (
                      <>
                        <ChevronUp className="w-3.5 h-3.5" />
                        <span>Hide full tracking history</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-3.5 h-3.5" />
                        <span>Show full tracking history ({history.length})</span>
                      </>
                    )}
                  </button>
                )}
              </>
            ) : (
              <p className="text-[11px] text-[#7A5644]">
                No courier tracking checkpoints recorded yet.
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

