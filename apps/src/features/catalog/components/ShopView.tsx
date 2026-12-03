'use client';

import React, { useState, useMemo, useEffect, Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { CampaignBanner } from '@/components/home/CampaignBanner';
import { WireProductCard } from '@/components/common/WireProductCard';
import { ShopFilterSidebar } from '@/features/catalog/components/ShopFilterSidebar';
import { useStorefrontProducts } from '@/hooks/useProducts';
import { MAIN_CATEGORIES, resolveProductTaxonomy } from '@/lib/catalog-categories';
import { ChevronDown, X, SlidersHorizontal } from 'lucide-react';
import { Product } from '@/types';

type ShopSortOption = 'terbaru' | 'harga-rendah' | 'harga-tinggi' | 'nama';

const CATEGORY_COPY: Record<string, { heading: string; description: string }> = {
  'All Categories': {
    heading: 'Books & Collection',
    description:
      'Board books, picture books, Montessori wooden toys, gift hampers, and UV-C sanitized preloved books curated by our Malang boutique.',
  },
  Books: {
    heading: 'Curated Children’s Books',
    description:
      'Sturdy board books, illustrated picture books, and early readers selected to nurture curiosity and reading joy at every age.',
  },
  Toys: {
    heading: 'Montessori & Wooden Toys',
    description:
      'Child-safe, non-toxic educational wooden toys, sensory play sets, and stacking puzzles designed for hands-on developmental play.',
  },
  Hampers: {
    heading: 'Curated Gift Hampers',
    description:
      'Ready-to-gift newborn and birthday book-and-toy hampers, complete with keepsake packaging, satin ribbon, and handwritten card.',
  },
  Preloved: {
    heading: 'UV-C Sanitized Preloved',
    description:
      'Like-new imported children’s books inspected page-by-page, cleaned with child-safe sanitizers, and UV-C sterilized in Malang.',
  },
};

interface ShopContentProps {
  initialProducts?: Product[];
}

function ShopContent({ initialProducts }: ShopContentProps) {
  const searchParams = useSearchParams();
  const initialCategoryParam = searchParams.get('category');
  const initialAgeParam = searchParams.get('age');
  const initialSearchParam = searchParams.get('q');
  const initialPageParam = Number(searchParams.get('page') || '1');
  const initialVisible = Number.isFinite(initialPageParam) && initialPageParam > 1
    ? Math.min(initialPageParam, 10) * 9
    : 9;

  // Load catalog items from PostgreSQL API via React Query
  const { products: catalogItems } = useStorefrontProducts(initialProducts);

  // State Filters
  const [activeSubcategory, setActiveSubcategory] = useState<string>('All');
  const [activeCategory, setActiveCategory] = useState<string>(initialCategoryParam || 'All Categories');
  const [selectedAge, setSelectedAge] = useState<string>(initialAgeParam || 'All');
  const [selectedCondition, setSelectedCondition] = useState<string>('All');
  const [onlyInStock, setOnlyInStock] = useState<boolean>(false);
  const [onlyDiscount, setOnlyDiscount] = useState<boolean>(false);
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [sortBy, setSortBy] = useState<ShopSortOption>('terbaru');
  const [searchQuery, setSearchQuery] = useState<string>(initialSearchParam || '');
  const [visibleCount, setVisibleCount] = useState<number>(initialVisible);
  const [showAllSubcategories, setShowAllSubcategories] = useState<boolean>(false);
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState<boolean>(false);

  // Sync URL query params when navigating from Header/MegaMenu
  useEffect(() => {
    const cat = searchParams.get('category');
    const subCat = searchParams.get('subCategory');
    const cond = searchParams.get('condition');
    const age = searchParams.get('age');
    const q = searchParams.get('q');
    
    // Normalize Indonesian query params if present
    const normalizedCat =
      cat === 'Buku' ? 'Books' : cat === 'Mainan' ? 'Toys' : cat || 'All Categories';
    setActiveCategory(normalizedCat);
    setActiveSubcategory(subCat || 'All');
    setSelectedCondition(cond === 'Baru' ? 'New' : cond || 'All');
    if (age) {
      const normalizedAge =
        age === '0-12m' || age === '0–1 th'
          ? '0–1 yrs'
          : age === '1-3y' || age === '1–3 th'
            ? '1–3 yrs'
            : age === '3-5y' || age === '3+ th'
              ? '3+ yrs'
              : age === '6y' || age === '6+ th'
                ? '6+ yrs'
                : age;
      setSelectedAge(normalizedAge);
    } else {
      setSelectedAge('All');
    }
    if (q !== null) setSearchQuery(q);
  }, [searchParams]);

  // Top-level categories: strictly 4 product types (Books, Toys, Hampers, Preloved)
  const categoryOptions = useMemo(() => ['All Categories', ...MAIN_CATEGORIES], []);

  // Subcategories scoped strictly to the selected main category
  const subCategories = useMemo(() => {
    if (activeCategory === 'All Categories') {
      return ['All'];
    }
    const set = new Set<string>();
    catalogItems.forEach((p) => {
      const { mainCategory, subCategory } = resolveProductTaxonomy(p);
      if (mainCategory.toLowerCase() === activeCategory.toLowerCase() && subCategory) {
        set.add(subCategory);
      }
    });
    return ['All', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [catalogItems, activeCategory]);

  // Age options matching DB AgeGroup
  const ageOptions = ['All', '0–1 yrs', '1–3 yrs', '3+ yrs', '6+ yrs'];

  // Condition options
  const conditionOptions = ['All', 'New', 'Preloved'];

  // Reset all filters
  const resetFilters = () => {
    setActiveSubcategory('All');
    setActiveCategory('All Categories');
    setSelectedAge('All');
    setSelectedCondition('All');
    setOnlyInStock(false);
    setOnlyDiscount(false);
    setMinPrice('');
    setMaxPrice('');
    setSearchQuery('');
    setSortBy('terbaru');
  };

  // Check if any filter is active
  const hasActiveFilters =
    activeSubcategory !== 'All' ||
    activeCategory !== 'All Categories' ||
    selectedAge !== 'All' ||
    selectedCondition !== 'All' ||
    onlyInStock ||
    onlyDiscount ||
    minPrice !== '' ||
    maxPrice !== '' ||
    searchQuery !== '';

  // Filtered & Sorted Products
  const filteredProducts = useMemo(() => {
    const result = catalogItems.filter((product) => {
      // Stock filter
      if (onlyInStock && !product.inStock) return false;

      // Discount filter
      if (onlyDiscount && !(product.discountPercent && product.discountPercent > 0)) return false;

      const { mainCategory, subCategory } = resolveProductTaxonomy(product);

      // Category filter (4 main types: Books, Toys, Hampers, Preloved)
      if (
        activeCategory !== 'All Categories' &&
        mainCategory.toLowerCase() !== activeCategory.toLowerCase()
      ) {
        return false;
      }

      // Subcategory filter (scoped under main category)
      if (
        activeSubcategory !== 'All' &&
        (subCategory || '').toLowerCase() !== activeSubcategory.toLowerCase()
      ) {
        return false;
      }

      // Age filter
      if (selectedAge !== 'All') {
        const pAge = product.ageGroup || '';
        if (selectedAge === '0–1 yrs' && !pAge.includes('0–1') && !pAge.includes('0–2') && !pAge.toLowerCase().includes('newborn')) return false;
        if (selectedAge === '1–3 yrs' && !pAge.includes('1–3') && !pAge.includes('1-3')) return false;
        if (selectedAge === '3+ yrs' && !pAge.includes('3–5') && !pAge.includes('3+')) return false;
        if (selectedAge === '6+ yrs' && !pAge.includes('6+')) return false;
      }

      // Condition filter
      if (selectedCondition !== 'All') {
        const isPre = Boolean(
          product.isPreloved ||
            product.condition === 'preloved' ||
            product.category.toLowerCase().includes('preloved') ||
            product.title.toLowerCase().includes('[preloved]')
        );
        if (selectedCondition === 'New' && isPre) return false;
        if (selectedCondition === 'Preloved' && !isPre) return false;
      }

      // Price range
      if (minPrice && product.price < Number(minPrice)) return false;
      if (maxPrice && product.price > Number(maxPrice)) return false;

      // Search query
      if (searchQuery) {
        const q = searchQuery.toLowerCase().trim();
        const matches =
          product.title.toLowerCase().includes(q) ||
          (product.author || product.authorOrBrand || '').toLowerCase().includes(q) ||
          product.category.toLowerCase().includes(q) ||
          (product.subCategory || '').toLowerCase().includes(q);
        if (!matches) return false;
      }

      return true;
    });

    // Sort
    switch (sortBy) {
      case 'harga-rendah':
        result.sort((a, b) => a.price - b.price);
        break;
      case 'harga-tinggi':
        result.sort((a, b) => b.price - a.price);
        break;
      case 'nama':
        result.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case 'terbaru':
      default:
        // maintain list
        break;
    }

    return result;
  }, [
    catalogItems,
    onlyInStock,
    onlyDiscount,
    activeCategory,
    activeSubcategory,
    selectedAge,
    selectedCondition,
    minPrice,
    maxPrice,
    searchQuery,
    sortBy,
  ]);

  const displayedProducts = filteredProducts.slice(0, visibleCount);
  const activeCopy = CATEGORY_COPY[activeCategory] || CATEGORY_COPY['All Categories'];
  const currentPageNum = Math.max(1, Math.ceil(visibleCount / 9));
  const nextPageHref =
    activeCategory !== 'All Categories'
      ? `/shop?category=${encodeURIComponent(activeCategory)}&page=${currentPageNum + 1}`
      : `/shop?page=${currentPageNum + 1}`;

  return (
    <div className="min-h-screen bg-[#FFFFFF] flex flex-col font-sans">

      {/* Unified Hero Header with Mascot */}
      <section className="bg-[#FFF6EA] py-10 sm:py-14 border-b border-[#F2E4D6]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="flex-1 max-w-2xl w-full">
              {/* Breadcrumbs */}
              <nav aria-label="Breadcrumb" className="text-[13px] text-[#7A5644] mb-2">
                <ol className="flex items-center flex-wrap gap-2">
                  <li><Link href="/" className="hover:underline">Home</Link></li>
                  <li aria-hidden="true">/</li>
                  <li><Link href="/shop" className="hover:underline">Shop</Link></li>
                  <li aria-hidden="true">/</li>
                  <li aria-current="page" className="font-semibold text-[#4A2A1C]">
                    {activeCopy.heading}
                  </li>
                </ol>
              </nav>

              {/* Title & Count */}
              <div className="flex flex-wrap items-baseline gap-3 mb-2">
                <h1 className="font-heading text-3xl sm:text-4xl lg:text-[42px] font-medium text-[#4A2A1C] tracking-tight">
                  {activeCopy.heading}
                </h1>
                <span className="text-[16px] text-[#7A5644]">
                  {filteredProducts.length} items
                </span>
              </div>

              {/* Adaptive Category Description */}
              <p className="text-[15px] sm:text-[16px] text-[#7A5644] max-w-2xl mb-5 leading-relaxed">
                {activeCopy.description}
              </p>

              {/* Crawlable Category Quick Links */}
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
                      onClick={() => {
                        setActiveCategory(cat);
                        setActiveSubcategory('All');
                      }}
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

              {/* Sub-category Chips (dinamis dari subCategory DB) */}
              {subCategories.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1 mt-1 scrollbar-none">
                  {subCategories.map((sub) => {
                    const isActive = activeSubcategory === sub;
                    return (
                      <button
                        key={sub}
                        onClick={() => setActiveSubcategory(sub)}
                        type="button"
                        className={`px-4 py-2 rounded-[2px] text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#B05A26] text-white border border-[#B05A26]'
                            : 'bg-white text-[#4A2A1C] border border-[#E6D2C0] hover:border-[#B05A26]'
                        }`}
                      >
                        {sub}
                      </button>
                    );
                  })}
                </div>
              )}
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

      {/* Main Catalog Content (Figma Node 133:353) */}
      <section className="py-10 sm:py-14 flex-1">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
          <div className="flex flex-col lg:flex-row items-start gap-8 lg:gap-12">
            
            {/* Mobile Filter Toggle Button */}
            <div className="w-full lg:hidden flex items-center justify-between gap-3 border-b border-[#F2E4D6] pb-4">
              <button
                onClick={() => setIsFilterDrawerOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#FFF6EA] text-[#B05A26] border border-[#E6D2C0] text-sm font-medium rounded-[2px]"
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>Filters & Categories</span>
              </button>

              <span className="text-xs text-[#7A5644]">
                Showing {displayedProducts.length} of {filteredProducts.length} items
              </span>
            </div>

            {/* Left Filter Sidebar */}
            <ShopFilterSidebar
              isFilterDrawerOpen={isFilterDrawerOpen}
              onCloseDrawer={() => setIsFilterDrawerOpen(false)}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              ageOptions={ageOptions}
              selectedAge={selectedAge}
              onSelectAge={setSelectedAge}
              categoryOptions={categoryOptions}
              activeCategory={activeCategory}
              onSelectCategory={(cat) => {
                setActiveCategory(cat);
                setActiveSubcategory('All');
                setShowAllSubcategories(false);
              }}
              subCategories={subCategories}
              activeSubcategory={activeSubcategory}
              onSelectSubcategory={setActiveSubcategory}
              showAllSubcategories={showAllSubcategories}
              onToggleShowAllSubcategories={() => setShowAllSubcategories((prev) => !prev)}
              conditionOptions={conditionOptions}
              selectedCondition={selectedCondition}
              onSelectCondition={setSelectedCondition}
              minPrice={minPrice}
              maxPrice={maxPrice}
              onMinPriceChange={setMinPrice}
              onMaxPriceChange={setMaxPrice}
              onlyInStock={onlyInStock}
              onOnlyInStockChange={setOnlyInStock}
              onlyDiscount={onlyDiscount}
              onOnlyDiscountChange={setOnlyDiscount}
              onResetFilters={resetFilters}
            />

            {/* Right Products Content (Figma Node 133:455) */}
            <div className="flex-1 min-w-0">
              
              {/* Toolbar: Active Filters & Sorting */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-[#F2E4D6]">
                
                {/* Active filter pills */}
                <div className="flex items-center gap-2 flex-wrap">
                  {hasActiveFilters && (
                    <span className="text-xs text-[#7A5644] font-medium">Active filters:</span>
                  )}

                  {activeCategory !== 'All Categories' && (
                    <span className="inline-flex items-center gap-1 bg-[#FFF6EA] border border-[#E6D2C0] text-[#B05A26] text-xs px-2.5 py-1 rounded-[2px]">
                      {activeCategory}
                      <button onClick={() => setActiveCategory('All Categories')} className="hover:text-black">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  )}

                  {selectedAge !== 'All' && (
                    <span className="inline-flex items-center gap-1 bg-[#FFF6EA] border border-[#E6D2C0] text-[#B05A26] text-xs px-2.5 py-1 rounded-[2px]">
                      {selectedAge}
                      <button onClick={() => setSelectedAge('All')} className="hover:text-black">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  )}

                  {activeSubcategory !== 'All' && (
                    <span className="inline-flex items-center gap-1 bg-[#FFF6EA] border border-[#E6D2C0] text-[#B05A26] text-xs px-2.5 py-1 rounded-[2px]">
                      {activeSubcategory}
                      <button onClick={() => setActiveSubcategory('All')} className="hover:text-black">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  )}

                  {selectedCondition !== 'All' && (
                    <span className="inline-flex items-center gap-1 bg-[#FFF6EA] border border-[#E6D2C0] text-[#B05A26] text-xs px-2.5 py-1 rounded-[2px]">
                      {selectedCondition}
                      <button onClick={() => setSelectedCondition('All')} className="hover:text-black">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  )}

                  {hasActiveFilters && (
                    <button
                      onClick={resetFilters}
                      className="text-xs text-[#C0392B] hover:underline ml-1"
                    >
                      Clear All
                    </button>
                  )}
                </div>

                {/* Sort Dropdown & Count */}
                <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto">
                  <div className="relative">
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as ShopSortOption)}
                      aria-label="Sort products"
                      className="appearance-none bg-white border border-[#E6D2C0] text-[#4A2A1C] text-xs font-medium pl-3 pr-8 py-2 rounded-[2px] focus:outline-none focus:border-[#B05A26] cursor-pointer"
                    >
                      <option value="terbaru">Sort: Newest</option>
                      <option value="harga-rendah">Price: Low to High</option>
                      <option value="harga-tinggi">Price: High to Low</option>
                      <option value="nama">Name: A - Z</option>
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-[#7A5644] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Counter Text */}
              <div className="text-xs text-[#7A5644] mb-6">
                Showing {displayedProducts.length} of {filteredProducts.length} items
              </div>

              {/* Products 3-Column Grid (Figma Node 133:485) */}
              {displayedProducts.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-x-5 gap-y-10 sm:gap-x-7 sm:gap-y-12">
                  {displayedProducts.map((product) => (
                    <WireProductCard key={product.id} product={product} />
                  ))}
                </div>
              ) : (
                /* Empty State (Figma Node 134:4856) */
                <div className="text-center py-16 px-4 bg-[#FFFBF5] rounded-[2px] border border-[#F2E4D6] flex flex-col items-center">
                  <div className="relative w-32 h-32 mb-4">
                    <Image
                      src="/images/mascot/maskot-kaca-pembesar.png"
                      alt="Not found"
                      fill
                      className="object-contain"
                    />
                  </div>
                  <h3 className="text-lg font-medium text-[#4A2A1C] mb-1">
                    No Products Found
                  </h3>
                  <p className="text-sm text-[#7A5644] max-w-sm mb-6 leading-relaxed">
                    We couldn&apos;t find any products matching your current filter combination or search query.
                  </p>
                  <button
                    onClick={resetFilters}
                    className="px-6 py-2.5 bg-[#B05A26] text-white text-sm font-medium rounded-[2px] hover:bg-[#8E431A] transition-colors"
                  >
                    Reset Filters
                  </button>
                </div>
              )}

              {/* Load More + Crawlable Next Page Link */}
              {displayedProducts.length < filteredProducts.length && (
                <div className="flex flex-col items-center gap-3 mt-12 pt-8 border-t border-[#F2E4D6]">
                  <span className="text-xs text-[#7A5644]">
                    Showing {displayedProducts.length} of {filteredProducts.length} items
                  </span>
                  <div className="w-48 h-1 bg-[#F2E4D6] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#B05A26] transition-all duration-300"
                      style={{
                        width: `${(displayedProducts.length / filteredProducts.length) * 100}%`,
                      }}
                    />
                  </div>
                  <div className="flex items-center gap-3 mt-1">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((prev) => prev + 9)}
                      className="px-8 py-2.5 border border-[#C9B3A5] text-[#4A2A1C] text-sm font-medium rounded-[2px] hover:border-[#B05A26] hover:text-[#B05A26] transition-colors cursor-pointer"
                    >
                      Load More
                    </button>
                    <Link
                      href={nextPageHref}
                      onClick={(e) => {
                        e.preventDefault();
                        setVisibleCount((prev) => prev + 9);
                      }}
                      className="sr-only"
                    >
                      View next page of products
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Campaign Banner (Figma Node 150:1332) */}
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

