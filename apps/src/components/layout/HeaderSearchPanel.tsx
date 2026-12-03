'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  Search,
  X,
  ArrowRight,
  Calendar,
  ShoppingBag,
  BookOpen,
  Loader2,
} from 'lucide-react';
import { useStorefrontProducts } from '@/hooks/useProducts';
import { usePublicEvents } from '@/hooks/useEvents';
import { formatIDR } from '@/lib/utils';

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

function formatShortDate(rawDate: string): string {
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return rawDate;
  return parsed.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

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
    const filtered = products.filter((p) => {
      const hay = [
        p.title,
        p.author,
        p.authorOrBrand,
        p.category,
        p.subCategory,
        p.ageGroup,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(lowerQuery);
    });
    return {
      matchedProducts: filtered.slice(0, 5),
      totalProducts: filtered.length,
    };
  }, [products, lowerQuery]);

  const { matchedEvents, totalEvents } = useMemo(() => {
    if (!lowerQuery) return { matchedEvents: [], totalEvents: 0 };
    const filtered = events.filter((ev) => {
      const hay = [ev.title, ev.category, ev.location, ev.description]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(lowerQuery);
    });
    return {
      matchedEvents: filtered.slice(0, 3),
      totalEvents: filtered.length,
    };
  }, [events, lowerQuery]);

  const isLoading = isProductsLoading && isEventsLoading;
  const hasMatches = matchedProducts.length > 0 || matchedEvents.length > 0;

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
              if (e.key === 'Escape') {
                onClose();
              }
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

        {/* Empty Query: Popular Suggestion Chips */}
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

        {/* Live Preview Dropdown */}
        {trimmedQuery && (
          <div className="mt-2.5 bg-[#FFFFFF] border border-[#E6D2C0] rounded-md shadow-md overflow-hidden max-h-[65vh] overflow-y-auto">
            {isLoading ? (
              <div className="py-8 flex items-center justify-center gap-2 text-xs text-[#7A5644]">
                <Loader2 className="w-4 h-4 animate-spin text-[#B05A26]" />
                <span>Searching catalog and workshops...</span>
              </div>
            ) : hasMatches ? (
              <div>
                {/* Matching Products */}
                {matchedProducts.length > 0 && (
                  <div>
                    <div className="px-4 py-2 bg-[#FFFBF5] border-b border-[#F2E4D6] flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-heading font-bold text-[#4A2A1C]">
                        <ShoppingBag className="w-3.5 h-3.5 text-[#B05A26]" />
                        <span>Products ({totalProducts})</span>
                      </span>
                      <Link
                        href={`/shop?q=${encodeURIComponent(trimmedQuery)}`}
                        onClick={onClose}
                        className="inline-flex items-center gap-1 font-semibold text-[#B05A26] hover:text-[#8E431A] hover:underline"
                      >
                        <span>See all in Shop</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>

                    <div className="divide-y divide-[#F2E4D6]">
                      {matchedProducts.map((p) => {
                        const thumb =
                          p.coverImage ||
                          p.images?.[0] ||
                          '/images/products/p-1-little-bear.png';
                        return (
                          <Link
                            key={p.id}
                            href={`/product/${encodeURIComponent(p.slug || p.id)}`}
                            onClick={onClose}
                            className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-[#FFFBF5] transition-colors group"
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <div className="w-12 h-12 rounded bg-[#FFF6EA] border border-[#F2E4D6] overflow-hidden shrink-0">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={thumb}
                                  alt={p.title}
                                  className="w-full h-full object-cover"
                                />
                              </div>

                              <div className="min-w-0 flex-1">
                                <p className="text-xs sm:text-sm font-semibold text-[#4A2A1C] group-hover:text-[#B05A26] truncate transition-colors">
                                  {p.title}
                                </p>
                                <p className="text-[11px] text-[#7A5644] truncate">
                                  {p.category}
                                  {p.ageGroup ? ` · ${p.ageGroup}` : ''}
                                </p>
                              </div>
                            </div>

                            <span className="text-xs sm:text-sm font-bold text-[#B05A26] shrink-0">
                              {formatIDR(p.price)}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Matching Events & Workshops */}
                {matchedEvents.length > 0 && (
                  <div>
                    <div
                      className={`px-4 py-2 bg-[#FFFBF5] border-b border-[#F2E4D6] flex items-center justify-between text-xs ${
                        matchedProducts.length > 0 ? 'border-t' : ''
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 font-heading font-bold text-[#4A2A1C]">
                        <Calendar className="w-3.5 h-3.5 text-[#B05A26]" />
                        <span>Events &amp; Workshops ({totalEvents})</span>
                      </span>
                      <Link
                        href="/events"
                        onClick={onClose}
                        className="inline-flex items-center gap-1 font-semibold text-[#B05A26] hover:text-[#8E431A] hover:underline"
                      >
                        <span>View all Events</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>

                    <div className="divide-y divide-[#F2E4D6]">
                      {matchedEvents.map((ev) => {
                        const price = Number(ev.price || 0);
                        const isFree = price === 0;
                        return (
                          <Link
                            key={ev.id}
                            href={`/events/${encodeURIComponent(ev.slug || ev.id)}`}
                            onClick={onClose}
                            className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-[#FFFBF5] transition-colors group"
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <div className="w-12 h-12 rounded bg-[#FFF6EA] border border-[#F2E4D6] overflow-hidden shrink-0">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={
                                    ev.bannerImage ||
                                    '/images/events/event-workshop-alam.png'
                                  }
                                  alt={ev.title}
                                  className="w-full h-full object-cover"
                                />
                              </div>

                              <div className="min-w-0 flex-1">
                                <p className="text-xs sm:text-sm font-semibold text-[#4A2A1C] group-hover:text-[#B05A26] truncate transition-colors">
                                  {ev.title}
                                </p>
                                <p className="text-[11px] text-[#7A5644] truncate">
                                  {formatShortDate(ev.eventDate)} · {ev.category}
                                </p>
                              </div>
                            </div>

                            <span
                              className={`text-xs font-bold shrink-0 ${
                                isFree ? 'text-[#2A6E37]' : 'text-[#B05A26]'
                              }`}
                            >
                              {isFree ? 'FREE' : formatIDR(price)}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="py-8 px-4 text-center space-y-2.5">
                <div className="w-10 h-10 rounded-full bg-[#FFF6EA] text-[#B05A26] flex items-center justify-center mx-auto">
                  <BookOpen className="w-5 h-5" />
                </div>
                <p className="text-xs sm:text-sm font-semibold text-[#4A2A1C]">
                  No books, toys, or workshops matched &ldquo;{trimmedQuery}&rdquo;
                </p>
                <p className="text-xs text-[#7A5644]">
                  Looking for a specific title? Our curators can source it for you.
                </p>
                <div className="pt-1">
                  <Link
                    href={`/request-a-book?title=${encodeURIComponent(trimmedQuery)}`}
                    onClick={onClose}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B05A26] hover:text-[#8E431A] underline underline-offset-4"
                  >
                    <span>Request this book</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

