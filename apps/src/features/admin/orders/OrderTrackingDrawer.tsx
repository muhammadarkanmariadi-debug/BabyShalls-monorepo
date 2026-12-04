'use client';

import React from 'react';
import { CheckCircle2, Clock, MapPin, PackageCheck, Truck } from 'lucide-react';
import { useTrackWaybill } from '@/hooks/useShipping';
import { extractApiError } from '@/lib/axios';
import { AdminDrawer } from '@/components/admin/ui/AdminDrawer';

interface OrderTrackingDrawerProps {
  target: { courier: string; waybill: string } | null;
  onClose: () => void;
}

export function OrderTrackingDrawer({ target, onClose }: OrderTrackingDrawerProps) {
  const {
    data: trackingData,
    isLoading: trackingLoading,
    error: trackingError,
  } = useTrackWaybill(target?.courier || null, target?.waybill || null);

  return (
    <AdminDrawer
      isOpen={Boolean(target)}
      onClose={onClose}
      title={`Track Waybill ${target?.waybill || ''}`}
      subtitle={`Courier: ${(target?.courier || '').toUpperCase()}`}
      width="md"
    >
      {trackingLoading ? (
        <p className="text-xs text-[#7A5644] py-6 text-center">Fetching shipping status...</p>
      ) : trackingError ? (
        <p className="text-xs text-[#C0392B] py-4">
          {extractApiError(trackingError, 'Failed to track waybill.')}
        </p>
      ) : trackingData ? (
        <div className="space-y-4 text-xs">
          <div className="p-3.5 rounded-md bg-[#FFFBF5] border border-[#E6D2C0] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {trackingData.isDelivered ? (
                <PackageCheck className="w-5 h-5 text-[#2A6E37]" />
              ) : (
                <Truck className="w-5 h-5 text-[#B05A26]" />
              )}
              <div>
                <p className="font-bold text-[#4A2A1C]">Status: {trackingData.status}</p>
                <p className="text-[11px] text-[#7A5644]">
                  {trackingData.summary?.currentLocation || 'In transit'}
                </p>
              </div>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${trackingData.isDelivered
                  ? 'bg-[#DDF1E5] text-[#2A6E37] border border-[#82BC85]'
                  : 'bg-white text-[#7A5644] border border-[#E6D2C0]'
                }`}
            >
              {trackingData.isDelivered
                ? 'Delivered (Cached)'
                : trackingData.fromCache
                  ? 'Cached (Cooldown)'
                  : 'Live API'}
            </span>
          </div>

          {!trackingData.isDelivered && (
            <div className="flex items-center gap-1.5 text-[11px] text-[#7A5644]">
              <Clock className="w-3.5 h-3.5" />
              <span>
                Next check available after:{' '}
                {new Date(trackingData.nextCheckAfter).toLocaleString('en-US')}
              </span>
            </div>
          )}

          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
            {trackingData.history.map((ev, idx) => (
              <div
                key={idx}
                className="flex gap-2.5 items-start p-2.5 rounded-md bg-[#FFFBF5] border border-[#F2E4D6]"
              >
                {idx === 0 ? (
                  <CheckCircle2 className="w-4 h-4 text-[#2A6E37] shrink-0 mt-0.5" />
                ) : (
                  <MapPin className="w-4 h-4 text-[#C9B3A5] shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <p className="font-bold text-[#4A2A1C]">{ev.description}</p>
                  <p className="text-[11px] text-[#7A5644]">
                    {ev.date} • {ev.location}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </AdminDrawer>
  );
}

