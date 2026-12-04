'use client';

import React, { useMemo } from 'react';
import { Search, X } from 'lucide-react';
import { useStorefrontProducts } from '@/hooks/useProducts';
import { usePublicEvents } from '@/hooks/useEvents';
import { HeaderSearchResults } from '@/components/layout/HeaderSearchResults';

interface HeaderSearchPanelProps {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
}

const SUGGESTION_CHIPS = [
  'Board Books',
  'Wooden Toys',
  'Hampers',
  'Preloved',
  'Story Time',
];

export const HeaderSearchPanel: React.FC<HeaderSearchPanelProps> = ({
  searchQuery,
  setSearchQuery,
  onSubmit,
  onClose,
  inputRef,
}) => {
  const { products, isLoading: isProductsLoading } = useStorefrontProducts();
  const { data: events = [], isLoading: isEventsLoading } = usePublicEvents();

  const trimmedQuery = searchQuery.trim();
  const lowerQuery = trimmedQuery.toLowerCase();

  const { matchedProducts, totalProducts } = useMemo(() => {
    if (!lowerQuery) return { matchedProducts: [], totalProducts: 0 };
    const filtered = products.filter((p) =>
      [p.title, p.author, p.authorOrBrand, p.category, p.subCategory, p.ageGroup]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(lowerQuery)
    );
    return {
      matchedProducts: filtered.slice(0, 5),
      totalProducts: filtered.length,
    };
  }, [products, lowerQuery]);

  const { matchedEvents, totalEvents } = useMemo(() => {
    if (!lowerQuery) return { matchedEvents: [], totalEvents: 0 };
    const filtered = events.filter((ev) =>
      [ev.title, ev.category, ev.location, ev.description]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(lowerQuery)
    );
    return {
      matchedEvents: filtered.slice(0, 3),
      totalEvents: filtered.length,
    };
  }, [events, lowerQuery]);

  return (
    <div className="border-t border-[#F2E4D6] bg-[#FFFBF5] px-4 sm:px-6 py-4 animate-in fade-in duration-150">
      <div className="max-w-[780px] mx-auto">
        <form onSubmit={onSubmit} className="relative flex items-center">
          <Search
            className="w-4 h-4 text-[#7A5644] absolute left-3.5 pointer-events-none"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
            }}
            placeholder="Search book titles, wooden toys, or workshops..."
            className="w-full bg-[#FFFFFF] border border-[#E6D2C0] rounded-md py-3 pl-10 pr-28 text-sm text-[#4A2A1C] placeholder:text-[#C9B3A5] focus:outline-none focus:border-[#B05A26] shadow-xs"
          />

          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search query"
              className="absolute right-24 p-1.5 text-[#7A5644] hover:text-[#4A2A1C] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <button
            type="submit"
            className="absolute right-1.5 px-4 py-1.5 bg-[#B05A26] hover:bg-[#8E431A] text-[#FFFFFF] text-xs font-semibold rounded-md transition-colors cursor-pointer"
          >
            Search
          </button>
        </form>

        {!trimmedQuery && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#7A5644] font-medium">Popular:</span>
            {SUGGESTION_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => {
                  setSearchQuery(chip);
                  inputRef.current?.focus();
                }}
                className="px-3 py-1 rounded-full bg-[#FFFFFF] border border-[#E6D2C0] hover:border-[#B05A26] text-[#4A2A1C] hover:text-[#B05A26] transition-colors cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>
        )}

        {trimmedQuery && (
          <HeaderSearchResults
            trimmedQuery={trimmedQuery}
            isLoading={isProductsLoading && isEventsLoading}
            matchedProducts={matchedProducts}
            totalProducts={totalProducts}
            matchedEvents={matchedEvents}
            totalEvents={totalEvents}
            onClose={onClose}
          />
        )}
      </div>
    </div>
  );
};
