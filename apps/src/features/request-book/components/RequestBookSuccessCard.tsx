'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Check } from 'lucide-react';

interface RequestBookSuccessCardProps {
  requestRef: string;
  customerName: string;
  bookTitle: string;
  whatsapp: string;
  onReset: () => void;
}

export function RequestBookSuccessCard({
  requestRef,
  customerName,
  bookTitle,
  whatsapp,
  onReset,
}: RequestBookSuccessCardProps) {
  return (
    <div className="py-8 text-center flex flex-col items-center">
      <div className="relative w-36 h-36 mb-3">
        <Image
          src="/images/mascot/maskot-peluk-hati.png"
          alt="Request Received"
          fill
          className="object-contain"
        />
      </div>

      <div className="inline-flex items-center gap-1.5 bg-[#DDF1E5] text-[#2A6E37] text-xs font-semibold px-3 py-1 rounded-[2px] mb-3">
        <Check className="w-3.5 h-3.5" />
        <span>Request Submitted Successfully (Ref: {requestRef})</span>
      </div>

      <h2 className="text-2xl font-medium text-[#4A2A1C] mb-2">Thank you, {customerName}!</h2>

      <p className="text-xs text-[#7A5644] max-w-md mx-auto mb-6 leading-relaxed">
        Your request for <strong>&ldquo;{bookTitle}&rdquo;</strong> has been logged by BabyShalls
        curators. We will contact your WhatsApp number <strong>{whatsapp}</strong> within 24 hours.
      </p>

      <div className="flex gap-3 w-full max-w-xs">
        <button
          type="button"
          onClick={onReset}
          className="flex-1 py-2.5 border border-[#4A2A1C] text-[#4A2A1C] text-xs font-semibold rounded-[2px] hover:bg-[#FFF6EA] transition-colors cursor-pointer"
        >
          Request Another Book
        </button>
        <Link
          href="/account"
          className="flex-1 py-2.5 bg-[#B05A26] text-white text-xs font-semibold rounded-[2px] hover:bg-[#8E431A] transition-colors flex items-center justify-center"
        >
          View in Profile
        </Link>
      </div>
    </div>
  );
}

