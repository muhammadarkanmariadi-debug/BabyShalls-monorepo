'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Check, MessageCircle } from 'lucide-react';

export function CheckoutHeader() {
  return (
    <header className="bg-white border-b border-[#F2E4D6] py-4 px-6 sm:px-12 sticky top-0 z-40">
      <div className="max-w-[1200px] mx-auto flex items-center justify-between">
        <Link href="/" className="inline-block relative py-0.5" aria-label="BabyShalls Home">
          <div className="relative w-[105px] sm:w-[125px] h-[38px] sm:h-[44px]">
            <Image
              src="/images/brand/babyshalls-logo.webp"
              alt="Baby Shall's"
              fill
              sizes="(max-width: 640px) 105px, 125px"
              priority
              className="object-contain object-left"
            />
          </div>
        </Link>

        <div className="hidden md:flex items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 text-[#2A6E37] font-medium">
            <span className="w-5 h-5 rounded-full bg-[#DDF1E5] text-[#2A6E37] flex items-center justify-center">
              <Check className="w-3 h-3" />
            </span>
            <span>Cart</span>
          </div>
          <div className="w-10 h-0.5 bg-[#B05A26]" />
          <div className="flex items-center gap-1.5 text-[#B05A26] font-semibold">
            <span className="w-5 h-5 rounded-full bg-[#B05A26] text-white flex items-center justify-center text-[10px]">
              2
            </span>
            <span>Checkout</span>
          </div>
          <div className="w-10 h-0.5 bg-[#E6D2C0]" />
          <div className="flex items-center gap-1.5 text-[#7A5644]">
            <span className="w-5 h-5 rounded-full bg-[#FFF6EA] border border-[#E6D2C0] text-[#7A5644] flex items-center justify-center text-[10px]">
              3
            </span>
            <span>Payment</span>
          </div>
        </div>

        <a
          href="https://wa.me/6281234567890?text=Hello%20BabyShalls%20Admin,%20I%20need%20assistance%20with%20checkout"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B05A26] hover:underline"
        >
          <MessageCircle className="w-4 h-4 text-[#2A6E37]" />
          <span>Need help?</span>
        </a>
      </div>
    </header>
  );
}

