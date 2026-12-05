'use client';

import React from 'react';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  PackageCheck,
  ReceiptText,
  Truck,
  XCircle,
} from 'lucide-react';
import type { OrderDetailResult } from '@/services/orders.service';

interface OrderStatusStepperProps {
  order: OrderDetailResult;
}

const STEP_INDEX: Record<string, number> = {
  PENDING_PAYMENT: 0,
  PAID: 1,
  PROCESSING: 2,
  SHIPPED: 3,
  COMPLETED: 4,
};

function formatStepTime(iso?: string | null): string | null {
  if (!iso) return null;
  return new Date(iso).toLocaleString('en-US', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function OrderStatusStepper({ order }: OrderStatusStepperProps) {
  if (
    order.status === 'CANCELLED' ||
    order.status === 'REFUNDED' ||
    order.status === 'CANCEL_REQUESTED' ||
    order.status === 'RETURN_REQUESTED' ||
    order.status === 'REFUND_PENDING'
  ) {
    const isTerminal = order.status === 'CANCELLED' || order.status === 'REFUNDED';
    const boxCls =
      order.status === 'CANCELLED'
        ? 'bg-[#FDF0ED] border-[#F5C2B8] text-[#C0392B]'
        : order.status === 'REFUNDED'
          ? 'bg-[#DDF6F9] border-[#8DDBE6] text-[#1F6B76]'
          : 'bg-[#FFF1C7] border-[#F7C94B] text-[#8A5A00]';
    const title =
      order.status === 'CANCELLED'
        ? 'Order Cancelled'
        : order.status === 'REFUNDED'
          ? 'Order Refunded'
          : order.status === 'CANCEL_REQUESTED'
            ? 'Cancellation Under Review'
            : order.status === 'RETURN_REQUESTED'
              ? 'Return / Refund Under Review'
              : 'Refund Pending';
    const timeText = formatStepTime(order.cancelledAt || order.updatedAt || order.createdAt);

    return (
      <section className="bg-white border border-[#F2E4D6] rounded-md p-4 sm:p-6 shadow-xs">
        <div className={`p-4 rounded-md border flex items-start gap-3 ${boxCls}`}>
          {isTerminal ? (
            <XCircle className="w-5 h-5 shrink-0 mt-0.5" />
          ) : (
            <Clock className="w-5 h-5 shrink-0 mt-0.5" />
          )}
          <div className="space-y-1 text-xs">
            <h2 className="font-heading font-bold text-sm">{title}</h2>
            <p className="text-[#4A2A1C] leading-relaxed">
              {order.status === 'CANCELLED'
                ? 'This order has been cancelled and any reserved catalog stock or voucher quota has been restored.'
                : order.status === 'REFUNDED'
                  ? 'Your refund has been completed for this order. See the resolution card below for payout details.'
                  : 'Our Malang boutique team is reviewing your request. See the resolution card below for updates.'}
            </p>
            {timeText && <p className="text-[11px] text-[#7A5644]">Updated on {timeText}</p>}
          </div>
        </div>
      </section>
    );
  }

  const currentIdx = STEP_INDEX[order.status] ?? 0;

  const steps = [
    {
      label: 'Order Placed',
      time: formatStepTime(order.createdAt),
      icon: ReceiptText,
    },
    {
      label: 'Paid',
      time: formatStepTime(order.paidAt),
      icon: CreditCard,
    },
    {
      label: 'To Ship',
      time: currentIdx >= 2 ? (order.status === 'PROCESSING' ? 'Packing in Malang' : 'Packed') : null,
      icon: PackageCheck,
    },
    {
      label: 'In Transit',
      time:
        currentIdx >= 3
          ? order.waybillNumber
            ? `Waybill ${order.waybillNumber}`
            : 'With courier'
          : null,
      icon: Truck,
    },
    {
      label: 'Completed',
      time: order.status === 'COMPLETED' ? formatStepTime(order.updatedAt) || 'Delivered' : null,
      icon: CheckCircle2,
    },
  ];

  const paymentDeadline = formatStepTime(order.paymentExpiresAt);

  return (
    <section className="bg-white border border-[#F2E4D6] rounded-md p-4 sm:p-6 shadow-xs space-y-5">
      <div className="hidden sm:grid grid-cols-5 gap-2 relative">
        {steps.map((step, idx) => {
          const Icon = step.icon;
          const isCompleted = idx <= currentIdx;
          const isCurrent = idx === currentIdx;
          const isConnectorFilled = idx < currentIdx;

          return (
            <div key={step.label} className="relative flex flex-col items-center text-center px-1">
              {idx < steps.length - 1 && (
                <div
                  aria-hidden="true"
                  className={`absolute top-5 left-1/2 w-full h-[2px] ${
                    isConnectorFilled ? 'bg-[#2A6E37]' : 'bg-[#F2E4D6]'
                  }`}
                />
              )}

              <div
                className={`relative z-10 w-10 h-10 rounded-full border-2 flex items-center justify-center transition-colors ${
                  isCurrent
                    ? 'bg-[#B05A26] border-[#B05A26] text-white shadow-xs'
                    : isCompleted
                      ? 'bg-[#DDF1E5] border-[#82BC85] text-[#2A6E37]'
                      : 'bg-white border-[#E6D2C0] text-[#C9B3A5]'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>

              <span
                className={`mt-2.5 text-xs font-semibold ${
                  isCurrent
                    ? 'text-[#B05A26]'
                    : isCompleted
                      ? 'text-[#4A2A1C]'
                      : 'text-[#C9B3A5]'
                }`}
              >
                {step.label}
              </span>
              {step.time && (
                <span className="mt-0.5 text-[10px] text-[#7A5644] leading-tight">
                  {step.time}
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="sm:hidden space-y-3">
        {steps.map((step, idx) => {
          const Icon = step.icon;
          const isCompleted = idx <= currentIdx;
          const isCurrent = idx === currentIdx;

          return (
            <div key={step.label} className="flex items-start gap-3">
              <div
                className={`w-7 h-7 rounded-full border flex items-center justify-center shrink-0 ${
                  isCurrent
                    ? 'bg-[#B05A26] border-[#B05A26] text-white'
                    : isCompleted
                      ? 'bg-[#DDF1E5] border-[#82BC85] text-[#2A6E37]'
                      : 'bg-white border-[#E6D2C0] text-[#C9B3A5]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </div>
              <div className="flex-1 min-w-0 flex items-center justify-between gap-2 pt-1">
                <span
                  className={`text-xs font-semibold ${
                    isCurrent
                      ? 'text-[#B05A26]'
                      : isCompleted
                        ? 'text-[#4A2A1C]'
                        : 'text-[#C9B3A5]'
                  }`}
                >
                  {step.label}
                </span>
                {step.time && (
                  <span className="text-[11px] text-[#7A5644] text-right truncate">
                    {step.time}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {order.status === 'PENDING_PAYMENT' && (
        <div className="p-3.5 rounded-md bg-[#FFF1C7] border border-[#F7C94B] text-[#8A5A00] text-xs flex items-start gap-2.5">
          <Clock className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Awaiting Your Payment</p>
            <p className="text-[11px] mt-0.5 leading-relaxed">
              {paymentDeadline
                ? `Complete payment before ${paymentDeadline} to keep your reserved items.`
                : 'Complete your payment within 24 hours of placing the order to avoid automatic cancellation.'}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

