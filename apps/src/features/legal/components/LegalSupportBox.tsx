'use client';

import React from 'react';
import Link from 'next/link';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useCms } from '@/context/CmsContext';

interface LegalSupportBoxProps {
  variant: 'terms' | 'refund';
}

export function LegalSupportBox({ variant }: LegalSupportBoxProps) {
  const { cms } = useCms();
  const store = cms.store;

  const waNumber =
    store.whatsappNumber || process.env.NEXT_PUBLIC_WA_NUMBER || '6281384086083';
  const phoneDisplay = store.phone || '081384086083';
  const email = store.email || 'halo@babyshalls.com';
  const address =
    store.address || 'Citraland Puncak Tidar Blok HH-26, Malang';
  const operatingHours = store.operatingHours || 'Daily 10:00 AM – 5:00 PM WIB';

  const waUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    `Hello BabyShalls Team, I have a question regarding your ${
      variant === 'terms' ? 'Terms & Privacy Policy' : 'Refund & Return Policy'
    }.`
  )}`;

  return (
    <div className="mt-6 p-6 sm:p-7 bg-[#FFF6EA] border border-[#F2E4D6] rounded-md space-y-4">
      <div>
        <h2 className="font-heading text-lg font-bold text-[#4A2A1C]">
          Questions About Our Policies or an Active Order?
        </h2>
        <p className="text-xs sm:text-sm text-[#7A5644] mt-1 leading-relaxed">
          Reach our Malang boutique team ({operatingHours}) or manage
          cancellations and refunds directly from your account.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 text-xs text-[#7A5644]">
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-[#B05A26] shrink-0" />
          <span>{address}</span>
        </span>
        <span className="hidden sm:inline text-[#E6D2C0]">|</span>
        <a
          href={`tel:+${waNumber.replace(/[^0-9]/g, '')}`}
          className="inline-flex items-center gap-1.5 text-[#4A2A1C] hover:text-[#B05A26] font-medium transition-colors"
        >
          <Phone className="w-3.5 h-3.5 text-[#B05A26] shrink-0" />
          <span>{phoneDisplay}</span>
        </a>
        <span className="hidden sm:inline text-[#E6D2C0]">|</span>
        <a
          href={`mailto:${email}`}
          className="inline-flex items-center gap-1.5 text-[#4A2A1C] hover:text-[#B05A26] font-medium transition-colors"
        >
          <Mail className="w-3.5 h-3.5 text-[#B05A26] shrink-0" />
          <span>{email}</span>
        </a>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold rounded-md transition-colors"
        >
          <MessageCircle className="w-4 h-4" />
          <span>Chat via WhatsApp</span>
        </a>
        <Link
          href="/account"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-[#E6D2C0] hover:border-[#B05A26] text-[#4A2A1C] text-xs font-semibold rounded-md transition-colors"
        >
          <span>Manage My Orders</span>
        </Link>
      </div>
    </div>
  );
}

