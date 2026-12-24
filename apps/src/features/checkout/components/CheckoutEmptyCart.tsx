'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';

export function CheckoutEmptyCart() {
  return (
    <main className="py-12 sm:py-20 flex-1 flex items-center justify-center px-4">
      <div className="max-w-lg w-full bg-[#FFFBF5] border border-[#F2E4D6] rounded-[2px] p-10 sm:p-14 text-center flex flex-col items-center">
        <div className="relative w-40 h-40 mb-4">
          <Image
            src="/images/mascot/maskot-keranjang-kosong.png"
            alt="Empty shopping cart"
            fill
            className="object-contain"
          />
        </div>
        <h1 className="font-heading text-2xl font-medium text-[#4A2A1C] mb-2">
          Your cart is empty
        </h1>
        <p className="text-sm text-[#7A5644] max-w-sm mb-6 leading-relaxed">
          Add curated children&apos;s books, Montessori wooden toys, or gift hampers to your bag
          before proceeding to checkout.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/shop"
            className="px-6 py-2.5 bg-[#B05A26] hover:bg-[#8E431A] text-white text-sm font-medium rounded-[2px] transition-colors"
          >
            Browse Shop
          </Link>
          <Link
            href="/cart"
            className="px-6 py-2.5 bg-white border border-[#E6D2C0] hover:border-[#B05A26] text-[#4A2A1C] text-sm font-medium rounded-[2px] transition-colors"
          >
            Back to Cart
          </Link>
        </div>
      </div>
    </main>
  );
}

