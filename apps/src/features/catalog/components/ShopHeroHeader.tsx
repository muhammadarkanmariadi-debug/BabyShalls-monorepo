'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';

interface ShopHeroHeaderProps {
  heading: string;
  description: string;
  totalCount: number;
  categoryOptions: readonly string[];
  activeCategory: string;
  onSelectCategory: (cat: string) => void;
}

export function ShopHeroHeader({
  heading,
  description,
  totalCount,
  categoryOptions,
  activeCategory,
  onSelectCategory,
}: ShopHeroHeaderProps) {
  return (
    <section className="bg-[#FFF6EA] py-10 sm:py-14 border-b border-[#F2E4D6]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="flex-1 max-w-2xl w-full">
            <nav aria-label="Breadcrumb" className="text-[13px] text-[#7A5644] mb-2">
              <ol className="flex items-center flex-wrap gap-2">
                <li>
                  <Link href="/" className="hover:underline">
                    Home
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <Link href="/shop" className="hover:underline">
                    Shop
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li aria-current="page" className="font-semibold text-[#4A2A1C]">
                  {heading}
                </li>
              </ol>
            </nav>

            <div className="flex flex-wrap items-baseline gap-3 mb-2">
              <h1 className="font-heading text-3xl sm:text-4xl lg:text-[42px] font-medium text-[#4A2A1C] tracking-tight">
                {heading}
              </h1>
              <span className="text-[16px] text-[#7A5644]">{totalCount} items</span>
            </div>

            <p className="text-[15px] sm:text-[16px] text-[#7A5644] max-w-2xl mb-5 leading-relaxed">
              {description}
            </p>

            <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
              {categoryOptions.map((cat) => {
                const isActive = activeCategory === cat;
                const href =
                  cat === 'All Categories'
                    ? '/shop'
                    : `/shop?category=${encodeURIComponent(cat)}`;
                return (
                  <Link
                    key={cat}
                    href={href}
                    onClick={() => onSelectCategory(cat)}
                    className={`px-3.5 py-1.5 rounded-[2px] text-xs font-semibold whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-[#B05A26] text-white border border-[#B05A26]'
                        : 'bg-white text-[#4A2A1C] border border-[#E6D2C0] hover:border-[#B05A26]'
                    }`}
                  >
                    {cat}
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="relative w-48 h-40 sm:w-60 sm:h-48 shrink-0">
            <Image
              src="/images/mascot/maskot-balik-halaman.png"
              alt="BabyShalls Curated Catalog Mascot"
              fill
              priority
              className="object-contain"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

