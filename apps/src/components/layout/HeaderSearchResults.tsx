'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Calendar, ShoppingBag, BookOpen, Loader2 } from 'lucide-react';
import type { Product } from '@/types';
import type { PublicEventDto } from '@/lib/event-types';
import { formatIDR } from '@/lib/utils';

interface HeaderSearchResultsProps {
  trimmedQuery: string;
  isLoading: boolean;
  matchedProducts: Product[];
  totalProducts: number;
  matchedEvents: PublicEventDto[];
  totalEvents: number;
  onClose: () => void;
}

function formatShortDate(rawDate: string): string {
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return rawDate;
  return parsed.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** Instant dropdown displaying matched products, workshops, or Book Request fallback CTA. */
export const HeaderSearchResults: React.FC<HeaderSearchResultsProps> = ({
  trimmedQuery,
  isLoading,
  matchedProducts,
  totalProducts,
  matchedEvents,
  totalEvents,
  onClose,
}) => {
  const hasMatches = matchedProducts.length > 0 || matchedEvents.length > 0;

  return (
    <div className="mt-2.5 bg-[#FFFFFF] border border-[#E6D2C0] rounded-md shadow-md overflow-hidden max-h-[65vh] overflow-y-auto">
      {isLoading ? (
        <div className="py-8 flex items-center justify-center gap-2 text-xs text-[#7A5644]">
          <Loader2 className="w-4 h-4 animate-spin text-[#B05A26]" />
          <span>Searching catalog and workshops...</span>
        </div>
      ) : hasMatches ? (
        <div>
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
                  const thumb = p.coverImage || p.images?.[0] || '/images/products/p-1-little-bear.png';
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
                          <img src={thumb} alt={p.title} className="w-full h-full object-cover" />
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
                            src={ev.bannerImage || '/images/events/event-workshop-alam.png'}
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
                      <span className={`text-xs font-bold shrink-0 ${isFree ? 'text-[#2A6E37]' : 'text-[#B05A26]'}`}>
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
  );
};
