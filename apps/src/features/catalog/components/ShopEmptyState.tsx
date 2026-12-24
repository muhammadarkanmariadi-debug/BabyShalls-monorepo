'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';

interface ShopEmptyStateProps {
  onResetFilters: () => void;
}

export function ShopEmptyState({ onResetFilters }: ShopEmptyStateProps) {
  return (
    <div className="text-center py-16 px-4 bg-[#FFFBF5] rounded-[2px] border border-[#F2E4D6] flex flex-col items-center">
      <div className="relative w-32 h-32 mb-4">
        <Image
          src="/images/mascot/maskot-kaca-pembesar.png"
          alt="No matching products found"
          fill
          className="object-contain"
        />
      </div>
      <h3 className="font-heading text-lg font-medium text-[#4A2A1C] mb-1">No Products Found</h3>
      <p className="text-sm text-[#7A5644] max-w-sm mb-6 leading-relaxed">
        We couldn&apos;t find any products matching your current filter combination or search query.
        Looking for a specific title? Ask our Malang curators to source it for you.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onResetFilters}
          className="px-6 py-2.5 bg-[#B05A26] text-white text-sm font-medium rounded-[2px] hover:bg-[#8E431A] transition-colors cursor-pointer"
        >
          Reset Filters
        </button>
        <Link
          href="/request-a-book"
          className="px-6 py-2.5 bg-[#FFF6EA] text-[#4A2A1C] border border-[#E6D2C0] text-sm font-medium rounded-[2px] hover:border-[#B05A26] hover:text-[#B05A26] transition-colors"
        >
          Request a Book
        </Link>
      </div>
    </div>
  );
}

