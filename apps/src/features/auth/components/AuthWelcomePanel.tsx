'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';

export function AuthWelcomePanel() {
  return (
    <div className="w-full md:w-1/2 bg-[#FBE6D8] md:min-h-screen p-6 sm:p-10 lg:p-14 flex flex-col justify-between relative overflow-hidden border-b md:border-b-0 md:border-r border-[#E6D2C0]">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#7A5644] hover:text-[#B05A26] transition-colors group"
        >
          <span className="text-[#B05A26] transition-transform group-hover:-translate-x-1">&larr;</span>
          <span>Back to Boutique</span>
        </Link>

        <Link href="/" className="inline-block relative md:hidden">
          <div className="relative w-28 h-9">
            <Image
              src="/images/brand/babyshalls-logo.webp"
              alt="Baby Shall's"
              fill
              sizes="112px"
              className="object-contain"
            />
          </div>
        </Link>
      </div>

      <div className="flex flex-col items-center justify-center text-center my-8 md:my-0">
        <div className="relative w-48 h-48 sm:w-60 sm:h-60 lg:w-64 lg:h-64 mb-4 shrink-0">
          <Image
            src="/images/mascot/maskot-melambai.png"
            alt="BabyShalls Mascot"
            fill
            priority
            className="object-contain"
          />
        </div>

        <h2 className="text-2xl sm:text-3xl font-bold text-[#4A2A1C] mb-3 tracking-tight">
          Hello, welcome!
        </h2>

        <p className="text-xs sm:text-sm text-[#7A5644] max-w-sm leading-relaxed">
          Sign in to track children&apos;s book orders, save curated wishlists, and access workshop
          QR tickets for your little one.
        </p>
      </div>

      <div className="hidden md:block text-center text-[11px] text-[#7A5644]/80">
        BabyShalls &bull; Children&apos;s Book Boutique &amp; Educational Toys Malang
      </div>
    </div>
  );
}

