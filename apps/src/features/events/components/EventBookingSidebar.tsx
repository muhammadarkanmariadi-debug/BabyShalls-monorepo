'use client';

import React from 'react';
import Link from 'next/link';
import { Check, ChevronDown, Share2 } from 'lucide-react';

interface EventBookingSidebarProps {
  eventId: string;
  isFree: boolean;
  isEnded?: boolean;
  priceLabel: string;
  quotaFilled: number;
  quotaTotal: number;
  seatsLeft: number;
  quotaPercent: number;
  childrenCount: number;
  onChildrenCountChange: (count: number) => void;
  totalPrice: number;
  copiedShare: boolean;
  onShare: () => void;
}

export function EventBookingSidebar({
  eventId,
  isFree,
  isEnded = false,
  priceLabel,
  quotaFilled,
  quotaTotal,
  seatsLeft,
  quotaPercent,
  childrenCount,
  onChildrenCountChange,
  totalPrice,
  copiedShare,
  onShare,
}: EventBookingSidebarProps) {
  return (
    <div className="w-full lg:w-[384px] shrink-0 lg:sticky lg:top-24">
      <div className="bg-white border border-[#E6D2C0] rounded-[2px] p-7 shadow-[0px_2px_8px_rgba(74,42,28,0.06),0px_8px_24px_rgba(74,42,28,0.06)] space-y-4">
        <div className="flex items-baseline gap-2 pb-2">
          {isFree ? (
            <>
              <span className="text-[32px] font-bold text-[#2A6E37] leading-none">FREE</span>
              <span className="text-sm text-[#7A5644]">(Complimentary / child)</span>
            </>
          ) : (
            <>
              <span className="text-[32px] font-medium text-[#4A2A1C] leading-none">
                {priceLabel}
              </span>
              <span className="text-base text-[#7A5644]">/ child</span>
            </>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[13px]">
            <span className="font-medium text-[#4A2A1C]">Participant Quota</span>
            <span className="text-[#7A5644]">
              {quotaFilled} / {quotaTotal} booked
            </span>
          </div>
          <div className="w-full h-2 bg-[#F2E4D6] rounded-[2px] overflow-hidden">
            <div
              className={`h-full rounded-[2px] transition-all duration-300 ${
                seatsLeft <= 0 ? 'bg-[#C9B3A5]' : isFree ? 'bg-[#2A6E37]' : 'bg-[#8A5A00]'
              }`}
              style={{ width: `${quotaPercent}%` }}
            />
          </div>
          {seatsLeft > 0 && seatsLeft <= 5 && (
            <span className="text-[11px] font-medium text-[#C0392B] block">
              Only {seatsLeft} seats remaining!
            </span>
          )}
        </div>

        <div className="space-y-1.5 pt-1">
          <label className="block text-[13px] font-medium text-[#4A2A1C]">
            Number of children attending
          </label>
          <div className="relative">
            <select
              value={childrenCount}
              onChange={(e) => onChildrenCountChange(Number(e.target.value))}
              disabled={isEnded || seatsLeft <= 0}
              className="w-full appearance-none px-4 py-2.5 bg-white border border-[#E6D2C0] rounded-[2px] text-base text-[#4A2A1C] focus:outline-hidden focus:border-[#B05A26] cursor-pointer disabled:bg-[#FFFBF5] disabled:cursor-not-allowed"
            >
              <option value={1}>1 child</option>
              <option value={2}>2 children</option>
              <option value={3}>3 children</option>
              <option value={4}>4 children</option>
            </select>
            <ChevronDown className="w-4 h-4 text-[#7A5644] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-[#F2E4D6]">
          <span className="text-base text-[#7A5644]">Total Fee</span>
          <span className="text-lg font-bold text-[#4A2A1C]">
            {isFree ? (
              <span className="text-[#2A6E37]">FREE (Rp0)</span>
            ) : (
              `Rp${totalPrice.toLocaleString('id-ID')}`
            )}
          </span>
        </div>

        {isEnded ? (
          <button
            type="button"
            disabled
            className="w-full py-3.5 bg-[#F2E4D6] text-[#7A5644] font-medium text-base rounded-[2px] text-center cursor-not-allowed"
          >
            Event Ended
          </button>
        ) : seatsLeft <= 0 ? (
          <button
            type="button"
            disabled
            className="w-full py-3.5 bg-[#F7C94B] text-[#4A2A1C] font-bold text-base rounded-[2px] text-center cursor-not-allowed"
          >
            Full Booked
          </button>
        ) : (
          <Link
            href={`/events/${encodeURIComponent(eventId)}/register?qty=${childrenCount}`}
            className="w-full py-3.5 bg-[#B05A26] hover:bg-[#8E431A] text-white font-medium text-base rounded-[2px] text-center transition-colors flex items-center justify-center gap-2 shadow-xs"
          >
            {isFree ? 'Register for Free Workshop' : 'Register Now'}
          </Link>
        )}

        <p className="text-[13px] text-[#7A5644] leading-relaxed">
          QR tickets are delivered to your email and accessible in Account → Event Tickets.
        </p>

        <div className="pt-2 border-t border-[#F2E4D6]">
          <button
            type="button"
            onClick={onShare}
            className="w-full py-2 flex items-center justify-center gap-2 text-sm font-medium text-[#B05A26] hover:text-[#8E431A] transition-colors cursor-pointer"
          >
            {copiedShare ? (
              <>
                <Check className="w-4 h-4 text-[#2A6E37]" />
                <span className="text-[#2A6E37]">Link Copied!</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4" />
                <span>Share Event</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

