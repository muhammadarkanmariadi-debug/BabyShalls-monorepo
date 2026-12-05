'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Check, ChevronDown, X } from 'lucide-react';
import { WireProductCard } from '@/components/common/WireProductCard';
import type { Product } from '@/types';
import type { ShopSortOption } from '../hooks/useCatalogFilters';

interface ShopToolbarAndGridProps {
  hasActiveFilters: boolean;
  activeCategory: string;
  selectedAge: string;
  selectedCondition: string;
  sortBy: ShopSortOption;
  onClearCategory: () => void;
  onClearAge: () => void;
  onClearCondition: () => void;
  onResetFilters: () => void;
  onSortChange: (val: ShopSortOption) => void;
  displayedProducts: Product[];
  filteredTotal: number;
  nextPageHref: string;
  onLoadMore: () => void;
}

const SORT_OPTIONS: Array<{ value: ShopSortOption; label: string }> = [
  { value: 'newest', label: 'Sort: Newest' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'name', label: 'Name: A - Z' },
];

export function ShopToolbarAndGrid({
  hasActiveFilters,
  activeCategory,
  selectedAge,
  selectedCondition,
  sortBy,
  onClearCategory,
  onClearAge,
  onClearCondition,
  onResetFilters,
  onSortChange,
  displayedProducts,
  filteredTotal,
  nextPageHref,
  onLoadMore,
}: ShopToolbarAndGridProps) {
  const [isSortOpen, setIsSortOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isSortOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setIsSortOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsSortOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSortOpen]);

  const activeSortLabel =
    SORT_OPTIONS.find((opt) => opt.value === sortBy)?.label || 'Sort: Newest';
  return (
    <div className="flex-1 min-w-0 w-full">
      {hasActiveFilters && (
        <div className="flex items-center gap-2 flex-wrap mb-4 pb-3 border-b border-[#F2E4D6]">
          <span className="text-xs text-[#7A5644] font-medium">Active filters:</span>
          {activeCategory !== 'All Categories' && (
            <span className="inline-flex items-center gap-1 bg-[#FFF6EA] border border-[#E6D2C0] text-[#B05A26] text-xs px-2.5 py-1 rounded-[2px]">
              {activeCategory}
              <button
                type="button"
                onClick={onClearCategory}
                aria-label="Clear category filter"
                className="hover:text-[#4A2A1C] cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {selectedAge !== 'All' && (
            <span className="inline-flex items-center gap-1 bg-[#FFF6EA] border border-[#E6D2C0] text-[#B05A26] text-xs px-2.5 py-1 rounded-[2px]">
              {selectedAge}
              <button
                type="button"
                onClick={onClearAge}
                aria-label="Clear age filter"
                className="hover:text-[#4A2A1C] cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {selectedCondition !== 'All' && (
            <span className="inline-flex items-center gap-1 bg-[#FFF6EA] border border-[#E6D2C0] text-[#B05A26] text-xs px-2.5 py-1 rounded-[2px]">
              {selectedCondition}
              <button
                type="button"
                onClick={onClearCondition}
                aria-label="Clear condition filter"
                className="hover:text-[#4A2A1C] cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          <button
            type="button"
            onClick={onResetFilters}
            className="text-xs text-[#C0392B] hover:underline ml-1 cursor-pointer"
          >
            Clear All
          </button>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 mb-6 pb-3 border-b border-[#F2E4D6]">
        <div className="text-xs text-[#7A5644]">
          Showing {displayedProducts.length} of {filteredTotal} items
        </div>

        <div ref={sortRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setIsSortOpen((prev) => !prev)}
            aria-haspopup="listbox"
            aria-expanded={isSortOpen}
            aria-label="Sort products"
            className="inline-flex items-center gap-2 bg-white border border-[#E6D2C0] hover:border-[#B05A26] text-[#4A2A1C] text-xs font-medium pl-3 pr-2.5 py-2 rounded-[2px] focus:outline-none focus:border-[#B05A26] cursor-pointer transition-colors"
          >
            <span>{activeSortLabel}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-[#7A5644] transition-transform duration-150 ${
                isSortOpen ? 'rotate-180 text-[#B05A26]' : ''
              }`}
            />
          </button>

          {isSortOpen && (
            <ul
              role="listbox"
              aria-label="Sort options"
              className="absolute right-0 top-full mt-1.5 w-48 bg-white border border-[#E6D2C0] rounded-[2px] shadow-md py-1 z-30"
            >
              {SORT_OPTIONS.map((option) => {
                const isSelected = option.value === sortBy;
                return (
                  <li key={option.value} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onClick={() => {
                        onSortChange(option.value);
                        setIsSortOpen(false);
                      }}
                      className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#FFF6EA] text-[#B05A26] font-semibold'
                          : 'text-[#4A2A1C] hover:bg-[#FFFBF5]'
                      }`}
                    >
                      <span>{option.label}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-[#B05A26]" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {displayedProducts.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-x-5 gap-y-10 sm:gap-x-7 sm:gap-y-12">
          {displayedProducts.map((product) => (
            <WireProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 px-4 bg-[#FFFBF5] rounded-[2px] border border-[#F2E4D6] flex flex-col items-center">
          <div className="relative w-32 h-32 mb-4">
            <Image
              src="/images/mascot/maskot-kaca-pembesar.png"
              alt="Not found"
              fill
              className="object-contain"
            />
          </div>
          <h3 className="text-lg font-medium text-[#4A2A1C] mb-1">No Products Found</h3>
          <p className="text-sm text-[#7A5644] max-w-sm mb-6 leading-relaxed">
            We couldn&apos;t find any products matching your current filter combination or search
            query.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="px-6 py-2.5 bg-[#B05A26] text-white text-sm font-medium rounded-[2px] hover:bg-[#8E431A] transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      )}

      {displayedProducts.length < filteredTotal && (
        <div className="flex flex-col items-center gap-3 mt-12 pt-8 border-t border-[#F2E4D6]">
          <span className="text-xs text-[#7A5644]">
            Showing {displayedProducts.length} of {filteredTotal} items
          </span>
          <div className="w-48 h-1 bg-[#F2E4D6] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#B05A26] transition-all duration-300"
              style={{ width: `${(displayedProducts.length / filteredTotal) * 100}%` }}
            />
          </div>
          <div className="flex items-center gap-3 mt-1">
            <button
              type="button"
              onClick={onLoadMore}
              className="px-8 py-2.5 border border-[#C9B3A5] text-[#4A2A1C] text-sm font-medium rounded-[2px] hover:border-[#B05A26] hover:text-[#B05A26] transition-colors cursor-pointer"
            >
              Load More
            </button>
            <Link
              href={nextPageHref}
              onClick={(e) => {
                e.preventDefault();
                onLoadMore();
              }}
              className="sr-only"
            >
              View next page of products
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

