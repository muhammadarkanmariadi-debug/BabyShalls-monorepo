'use client';

import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, MapPin, RotateCcw, Send, Truck } from 'lucide-react';
import type { OrderResolutionRecord } from '@/services/orders.service';
import { formatIDR } from '@/lib/utils';

interface OrderResolutionStatusCardProps {
  resolution: OrderResolutionRecord;
  isSubmittingWaybill: boolean;
  onSubmitReturnWaybill: (payload: {
    resolutionId: string;
    returnCourier: string;
    returnWaybill: string;
  }) => Promise<void>;
}

const MALANG_RETURN_ADDRESS =
  'BabyShalls Boutique, Jl. Cempaka No. 12, Kota Malang, Jawa Timur';

const RESOLUTION_BADGE: Record<string, { label: string; cls: string }> = {
  PENDING_REVIEW: {
    label: 'Pending Review',
    cls: 'bg-[#FFF1C7] text-[#8A5A00] border border-[#F7C94B]',
  },
  APPROVED_AWAITING_RETURN: {
    label: 'Awaiting Return Shipment',
    cls: 'bg-[#FBE6D8] text-[#B05A26] border border-[#EFA27A]',
  },
  RETURN_SHIPPED: {
    label: 'Return In Transit',
    cls: 'bg-[#E4ECFB] text-[#3F5FA0] border border-[#92B2F3]',
  },
  RETURN_RECEIVED: {
    label: 'Approved · Refund Queued',
    cls: 'bg-[#DDF6F9] text-[#1F6B76] border border-[#8DDBE6]',
  },
  REFUND_PROCESSING: {
    label: 'Processing Refund',
    cls: 'bg-[#E4ECFB] text-[#3F5FA0] border border-[#92B2F3]',
  },
  REFUNDED: {
    label: 'Refund Completed',
    cls: 'bg-[#DDF1E5] text-[#2A6E37] border border-[#82BC85]',
  },
  REJECTED: {
    label: 'Declined',
    cls: 'bg-[#FDF0ED] text-[#C0392B] border border-[#F5C2B8]',
  },
  AUTO_REFUND_NEEDED: {
    label: 'Auto-Refund Review',
    cls: 'bg-[#FFF1C7] text-[#8A5A00] border border-[#F7C94B]',
  },
};

export function OrderResolutionStatusCard({
  resolution,
  isSubmittingWaybill,
  onSubmitReturnWaybill,
}: OrderResolutionStatusCardProps) {
  const [returnCourier, setReturnCourier] = useState(resolution.returnCourier || 'jne');
  const [returnWaybill, setReturnWaybill] = useState(resolution.returnWaybill || '');
  const badge = RESOLUTION_BADGE[resolution.status] ?? {
    label: resolution.status,
    cls: 'bg-[#FFF6EA] text-[#4A2A1C] border border-[#E6D2C0]',
  };

  const handleWaybillSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnWaybill.trim()) return;
    await onSubmitReturnWaybill({
      resolutionId: resolution.id,
      returnCourier: returnCourier.trim(),
      returnWaybill: returnWaybill.trim().toUpperCase(),
    });
  };

  return (
    <section className="bg-white border border-[#F2E4D6] rounded-md p-4 sm:p-6 shadow-xs space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F2E4D6]">
        <div className="flex items-center gap-2">
          <RotateCcw className="w-4 h-4 text-[#B05A26]" />
          <div>
            <h2 className="font-heading font-bold text-sm text-[#4A2A1C]">
              Cancellation &amp; Refund Status
            </h2>
            <p className="text-[11px] font-mono text-[#7A5644]">{resolution.resolutionNumber}</p>
          </div>
        </div>
        <span className={`text-[11px] font-semibold px-2.5 py-1 rounded ${badge.cls}`}>
          {badge.label}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#FFFBF5] border border-[#F2E4D6] rounded-md p-3.5">
        <div>
          <span className="text-[#7A5644] block text-[11px]">Request Type</span>
          <span className="font-semibold text-[#4A2A1C]">
            {resolution.type.split('_').join(' ')} ({resolution.refundScope})
          </span>
        </div>
        <div>
          <span className="text-[#7A5644] block text-[11px]">Reason</span>
          <span className="font-semibold text-[#4A2A1C]">{resolution.reasonCode}</span>
        </div>
        <div>
          <span className="text-[#7A5644] block text-[11px]">
            {resolution.approvedAmount !== null ? 'Approved Refund' : 'Requested Refund'}
          </span>
          <span className="font-heading font-bold text-sm text-[#B05A26]">
            {formatIDR(resolution.approvedAmount ?? resolution.requestedAmount)}
          </span>
        </div>
      </div>

      {resolution.reasonNote && (
        <p className="text-[#7A5644] leading-relaxed">
          <strong className="text-[#4A2A1C]">Your Note:</strong> {resolution.reasonNote}
        </p>
      )}

      {resolution.adminNotes && (
        <div className="p-3 rounded-md bg-[#FFFBF5] border border-[#E6D2C0] flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-[#B05A26] shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-[#4A2A1C]">Boutique Response: </span>
            <span className="text-[#7A5644]">{resolution.adminNotes}</span>
          </div>
        </div>
      )}

      {resolution.status === 'APPROVED_AWAITING_RETURN' && (
        <div className="p-4 rounded-md bg-[#FFFBF5] border border-[#EFA27A] space-y-3">
          <div className="flex items-start gap-2">
            <MapPin className="w-4 h-4 text-[#B05A26] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#4A2A1C]">Return Shipping Destination</p>
              <p className="text-[#7A5644] mt-0.5">{MALANG_RETURN_ADDRESS}</p>
            </div>
          </div>

          <form
            onSubmit={(e) => void handleWaybillSubmit(e)}
            className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1"
          >
            <input
              type="text"
              required
              value={returnCourier}
              onChange={(e) => setReturnCourier(e.target.value)}
              placeholder="Courier (e.g. JNE, J&T)"
              className="h-9 px-3 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
            />
            <input
              type="text"
              required
              value={returnWaybill}
              onChange={(e) => setReturnWaybill(e.target.value.toUpperCase())}
              placeholder="Return waybill number"
              className="h-9 px-3 bg-white border border-[#E6D2C0] rounded-md font-mono uppercase text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
            />
            <button
              type="submit"
              disabled={isSubmittingWaybill}
              className="h-9 px-4 rounded-md bg-[#B05A26] hover:bg-[#8E431A] text-white font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isSubmittingWaybill ? 'Saving...' : 'Submit Return Waybill'}</span>
            </button>
          </form>
        </div>
      )}

      {resolution.returnWaybill && (
        <div className="flex items-center gap-2 text-[11px] text-[#7A5644]">
          <Truck className="w-3.5 h-3.5 text-[#3F5FA0]" />
          <span>
            Return Shipment:{' '}
            <strong className="text-[#4A2A1C] uppercase">{resolution.returnCourier}</strong> ·{' '}
            <span className="font-mono font-semibold text-[#B05A26]">
              {resolution.returnWaybill}
            </span>
          </span>
        </div>
      )}

      {resolution.status === 'REFUNDED' && (
        <div className="p-3 rounded-md bg-[#DDF1E5] border border-[#82BC85] text-[#2A6E37] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            Refund settled via{' '}
            <strong>{resolution.refundChannel?.split('_').join(' ') || 'Payment Channel'}</strong>
            {resolution.manualTransferRef ? ` (Ref: ${resolution.manualTransferRef})` : ''}.
          </span>
        </div>
      )}
    </section>
  );
}

