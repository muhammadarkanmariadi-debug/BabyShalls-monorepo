'use client';

import React, { Suspense, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { CampaignBanner } from '@/components/home/CampaignBanner';
import { ShopFilterSidebar } from '@/features/catalog/components/ShopFilterSidebar';
import { ShopHeroHeader } from '@/features/catalog/components/ShopHeroHeader';
import { ShopToolbarAndGrid } from '@/features/catalog/components/ShopToolbarAndGrid';
import {
  AGE_OPTIONS,
  CONDITION_OPTIONS,
  useCatalogFilters,
} from '@/features/catalog/hooks/useCatalogFilters';
import type { Product } from '@/types';

interface ShopContentProps {
  initialProducts?: Product[];
}

function ShopContent({ initialProducts }: ShopContentProps) {
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const filters = useCatalogFilters(initialProducts);

  return (
    <div className="min-h-screen bg-[#FFFFFF] flex flex-col font-sans">
      <ShopHeroHeader
        heading={filters.activeCopy.heading}
        description={filters.activeCopy.description}
        totalCount={filters.filteredProducts.length}
        categoryOptions={filters.categoryOptions}
        activeCategory={filters.activeCategory}
        onSelectCategory={filters.setActiveCategory}
      />

      <section className="py-10 sm:py-14 flex-1">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
          <div className="flex flex-col lg:flex-row items-start gap-8 lg:gap-12">
            <div className="w-full lg:hidden flex items-center justify-between gap-3 border-b border-[#F2E4D6] pb-4">
              <button
                type="button"
                onClick={() => setIsFilterDrawerOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#FFF6EA] text-[#B05A26] border border-[#E6D2C0] text-sm font-medium rounded-[2px] cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>Filters &amp; Categories</span>
              </button>

              <span className="text-xs text-[#7A5644]">
                Showing {filters.displayedProducts.length} of {filters.filteredProducts.length} items
              </span>
            </div>

            <ShopFilterSidebar
              isFilterDrawerOpen={isFilterDrawerOpen}
              onCloseDrawer={() => setIsFilterDrawerOpen(false)}
              searchQuery={filters.searchQuery}
              onSearchChange={filters.setSearchQuery}
              ageOptions={AGE_OPTIONS}
              selectedAge={filters.selectedAge}
              onSelectAge={filters.setSelectedAge}
              categoryOptions={filters.categoryOptions}
              activeCategory={filters.activeCategory}
              onSelectCategory={filters.setActiveCategory}
              conditionOptions={CONDITION_OPTIONS}
              selectedCondition={filters.selectedCondition}
              onSelectCondition={filters.setSelectedCondition}
              minPrice={filters.minPrice}
              maxPrice={filters.maxPrice}
              onMinPriceChange={filters.setMinPrice}
              onMaxPriceChange={filters.setMaxPrice}
              onlyInStock={filters.onlyInStock}
              onOnlyInStockChange={filters.setOnlyInStock}
              onlyDiscount={filters.onlyDiscount}
              onOnlyDiscountChange={filters.setOnlyDiscount}
              onResetFilters={filters.resetFilters}
            />

            <ShopToolbarAndGrid
              hasActiveFilters={filters.hasActiveFilters}
              activeCategory={filters.activeCategory}
              selectedAge={filters.selectedAge}
              selectedCondition={filters.selectedCondition}
              sortBy={filters.sortBy}
              onClearCategory={() => filters.setActiveCategory('All Categories')}
              onClearAge={() => filters.setSelectedAge('All')}
              onClearCondition={() => filters.setSelectedCondition('All')}
              onResetFilters={filters.resetFilters}
              onSortChange={filters.setSortBy}
              displayedProducts={filters.displayedProducts}
              filteredTotal={filters.filteredProducts.length}
              nextPageHref={filters.nextPageHref}
              onLoadMore={() => filters.setVisibleCount((prev) => prev + 9)}
            />
          </div>
        </div>
      </section>

      <CampaignBanner />
    </div>
  );
}

export function ShopView({ initialProducts }: ShopContentProps) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <ShopContent initialProducts={initialProducts} />
    </Suspense>
  );
}
