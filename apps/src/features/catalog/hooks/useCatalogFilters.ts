'use client';

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useStorefrontProducts } from '@/hooks/useProducts';
import { MAIN_CATEGORIES, resolveProductTaxonomy } from '@/lib/catalog-categories';
import type { Product } from '@/types';

export type ShopSortOption = 'newest' | 'price-asc' | 'price-desc' | 'name';

export const CATEGORY_COPY: Record<string, { heading: string; description: string }> = {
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

export const AGE_OPTIONS = ['All', '0–1 yrs', '1–3 yrs', '3+ yrs', '6+ yrs'];
export const CONDITION_OPTIONS = ['All', 'New', 'Preloved'];

export function useCatalogFilters(initialProducts?: Product[]) {
  const searchParams = useSearchParams();
  const initialCategoryParam = searchParams.get('category');
  const initialAgeParam = searchParams.get('age');
  const initialSearchParam = searchParams.get('q');
  const initialPageParam = Number(searchParams.get('page') || '1');
  const initialVisible =
    Number.isFinite(initialPageParam) && initialPageParam > 1
      ? Math.min(initialPageParam, 10) * 9
      : 9;

  const { products: catalogItems } = useStorefrontProducts(initialProducts);

  const [activeCategory, setActiveCategory] = useState(initialCategoryParam || 'All Categories');
  const [selectedAge, setSelectedAge] = useState(initialAgeParam || 'All');
  const [selectedCondition, setSelectedCondition] = useState('All');
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [onlyDiscount, setOnlyDiscount] = useState(false);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState<ShopSortOption>('newest');
  const [searchQuery, setSearchQuery] = useState(initialSearchParam || '');
  const [visibleCount, setVisibleCount] = useState(initialVisible);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const cat = searchParams.get('category');
      const cond = searchParams.get('condition');
      const age = searchParams.get('age');
      const q = searchParams.get('q');

      const normalizedCat =
        cat === 'Buku' ? 'Books' : cat === 'Mainan' ? 'Toys' : cat || 'All Categories';
      setActiveCategory(normalizedCat);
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
    });
    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  const categoryOptions = useMemo(() => ['All Categories', ...MAIN_CATEGORIES], []);

  const resetFilters = () => {
    setActiveCategory('All Categories');
    setSelectedAge('All');
    setSelectedCondition('All');
    setOnlyInStock(false);
    setOnlyDiscount(false);
    setMinPrice('');
    setMaxPrice('');
    setSearchQuery('');
    setSortBy('newest');
  };

  const hasActiveFilters =
    activeCategory !== 'All Categories' ||
    selectedAge !== 'All' ||
    selectedCondition !== 'All' ||
    onlyInStock ||
    onlyDiscount ||
    minPrice !== '' ||
    maxPrice !== '' ||
    searchQuery !== '';

  const filteredProducts = useMemo(() => {
    const result = catalogItems.filter((product) => {
      if (onlyInStock && !product.inStock) return false;
      if (onlyDiscount && !(product.discountPercent && product.discountPercent > 0)) return false;

      const { mainCategory } = resolveProductTaxonomy(product);
      if (
        activeCategory !== 'All Categories' &&
        mainCategory.toLowerCase() !== activeCategory.toLowerCase()
      ) {
        return false;
      }

      if (selectedAge !== 'All') {
        const pAge = product.ageGroup || '';
        if (
          selectedAge === '0–1 yrs' &&
          !pAge.includes('0–1') &&
          !pAge.includes('0–2') &&
          !pAge.toLowerCase().includes('newborn')
        ) {
          return false;
        }
        if (selectedAge === '1–3 yrs' && !pAge.includes('1–3') && !pAge.includes('1-3')) return false;
        if (selectedAge === '3+ yrs' && !pAge.includes('3–5') && !pAge.includes('3+')) return false;
        if (selectedAge === '6+ yrs' && !pAge.includes('6+')) return false;
      }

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

      if (minPrice && product.price < Number(minPrice)) return false;
      if (maxPrice && product.price > Number(maxPrice)) return false;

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

    if (sortBy === 'price-asc') result.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price-desc') result.sort((a, b) => b.price - a.price);
    else if (sortBy === 'name') result.sort((a, b) => a.title.localeCompare(b.title));

    return result;
  }, [
    catalogItems,
    onlyInStock,
    onlyDiscount,
    activeCategory,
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

  return {
    activeCategory,
    setActiveCategory,
    selectedAge,
    setSelectedAge,
    selectedCondition,
    setSelectedCondition,
    onlyInStock,
    setOnlyInStock,
    onlyDiscount,
    setOnlyDiscount,
    minPrice,
    setMinPrice,
    maxPrice,
    setMaxPrice,
    sortBy,
    setSortBy,
    searchQuery,
    setSearchQuery,
    setVisibleCount,
    categoryOptions,
    resetFilters,
    hasActiveFilters,
    filteredProducts,
    displayedProducts,
    activeCopy,
    nextPageHref,
  };
}

