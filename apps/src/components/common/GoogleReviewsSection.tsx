'use client';

import React, { useState } from 'react';
import { Star, ExternalLink, MessageSquarePlus, ChevronDown, ChevronUp } from 'lucide-react';
import { useGoogleReviews, type GoogleReviewItem } from '@/hooks/useGoogleReviews';

interface GoogleReviewsSectionProps {
  variant?: 'home' | 'about';
}

const ReviewCard: React.FC<{ review: GoogleReviewItem }> = ({ review }) => {
  const [expanded, setExpanded] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const isLong = review.text.length > 180;
  const displayedText =
    isLong && !expanded ? `${review.text.slice(0, 177).trimEnd()}...` : review.text;

  const initial = review.authorName.trim().charAt(0).toUpperCase() || 'B';

  return (
    <article className="bg-[#FFFFFF] border border-[#F2E4D6] rounded-md p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-xs">
      <div className="space-y-3.5">
        {/* Reviewer Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#FBE6D8] border border-[#E6D2C0] text-[#B05A26] font-heading font-bold text-sm flex items-center justify-center shrink-0 overflow-hidden">
              {review.authorAvatar && !avatarFailed ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={review.authorAvatar}
                  alt={review.authorName}
                  onError={() => setAvatarFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                initial
              )}
            </div>

            <div className="min-w-0">
              <h3 className="font-heading font-bold text-sm text-[#4A2A1C] truncate">
                {review.authorName}
              </h3>
              <p className="text-[11px] text-[#7A5644] truncate">
                {review.relativeTime}
              </p>
            </div>
          </div>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/icons/icon-google.svg"
            alt="Google Maps"
            className="w-4 h-4 shrink-0 mt-0.5"
          />
        </div>

        {/* Star Rating */}
        <div
          className="flex items-center gap-0.5"
          aria-label={`${review.rating} out of 5 stars`}
        >
          {Array.from({ length: 5 }, (_, idx) => {
            const filled = idx < Math.round(review.rating);
            return (
              <Star
                key={idx}
                className={`w-3.5 h-3.5 ${filled
                    ? 'fill-[#F7C94B] text-[#D89F29]'
                    : 'fill-[#F2E4D6] text-[#E6D2C0]'
                  }`}
              />
            );
          })}
        </div>

        {/* Review Text */}
        <div className="text-xs sm:text-[13px] text-[#7A5644] leading-relaxed">
          <p>&ldquo;{displayedText}&rdquo;</p>
          {isLong && (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="mt-1.5 font-semibold text-[#B05A26] hover:text-[#8E431A] hover:underline cursor-pointer"
            >
              {expanded ? 'Show less' : 'Read more'}
            </button>
          )}
        </div>
      </div>

      {/* Footer Attribution */}
      <div className="pt-3 border-t border-[#F2E4D6] flex items-center justify-between text-[11px] text-[#C9B3A5]">
        <span>Baby Shall&apos;s Books &amp; Gifts</span>
        <span>Google Maps</span>
      </div>
    </article>
  );
};

export const GoogleReviewsSection: React.FC<GoogleReviewsSectionProps> = ({
  variant = 'home',
}) => {
  const { data, isLoading } = useGoogleReviews();
  const [showAll, setShowAll] = useState(false);

  const isAbout = variant === 'about';
  const reviews = data?.reviews ?? [];
  const visibleReviews = showAll ? reviews.slice(0, 6) : reviews.slice(0, 3);
  const mapsUri =
    data?.googleMapsUri ||
    'https://www.google.com/maps/search/?api=1&query=Baby+Shall%27s+Books+%26+Gifts+Malang';

  const sectionClass = isAbout
    ? 'w-full bg-[#FFFFFF] border-t border-[#F2E4D6] py-14 sm:py-16 px-6'
    : 'w-full bg-[#FFFBF5] border-y border-[#F2E4D6] py-14 sm:py-16';

  const containerClass = isAbout
    ? 'max-w-[920px] mx-auto'
    : 'max-w-[1200px] mx-auto px-4 sm:px-8';

  return (
    <section id="google-reviews" className={sectionClass}>
      <div className={containerClass}>
        {/* Section Header + Google Rating Summary */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-9">
          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#B05A26] block">
              GOOGLE MAPS REVIEWS
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#4A2A1C] tracking-tight">
              Loved by Families in Malang
            </h2>

            <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs">
              <span className="inline-flex items-center gap-1.5 bg-[#FFFFFF] border border-[#E6D2C0] px-3 py-1 rounded-full">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/icons/icon-google.svg"
                  alt="Google"
                  className="w-3.5 h-3.5"
                />
                <span className="font-heading font-bold text-sm text-[#4A2A1C]">
                  {(data?.rating ?? 5.0).toFixed(1)}
                </span>
                <span className="inline-flex items-center gap-0.5">
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star
                      key={i}
                      className="w-3 h-3 fill-[#F7C94B] text-[#D89F29]"
                    />
                  ))}
                </span>
              </span>

              <span className="text-[#7A5644]">
                {data && data.userRatingCount > 0
                  ? `Based on ${data.userRatingCount} Google Maps reviews`
                  : 'Verified boutique reviews · Citraland Malang'}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href={mapsUri}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#B05A26] hover:bg-[#8E431A] text-[#FFFFFF] text-xs font-semibold rounded-md transition-colors"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              <span>Write a Review</span>
            </a>

            <a
              href={mapsUri}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#FFFFFF] border border-[#E6D2C0] hover:border-[#B05A26] text-[#4A2A1C] text-xs font-semibold rounded-md transition-colors"
            >
              <span>Read All on Maps</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#7A5644]" />
            </a>
          </div>
        </div>

        {/* Review Cards Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-[#FFFFFF] border border-[#F2E4D6] rounded-md p-6 h-48 animate-pulse space-y-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#FBE6D8]" />
                  <div className="space-y-1.5 flex-1">
                    <div className="h-3.5 w-28 bg-[#F2E4D6] rounded" />
                    <div className="h-2.5 w-20 bg-[#FFF6EA] rounded" />
                  </div>
                </div>
                <div className="h-3 w-24 bg-[#FFF1C7] rounded" />
                <div className="space-y-2 pt-1">
                  <div className="h-3 w-full bg-[#FFF6EA] rounded" />
                  <div className="h-3 w-5/6 bg-[#FFF6EA] rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : visibleReviews.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {visibleReviews.map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))}
            </div>

            {reviews.length > 3 && (
              <div className="mt-7 text-center">
                <button
                  type="button"
                  onClick={() => setShowAll((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#FFFFFF] border border-[#E6D2C0] hover:border-[#B05A26] text-[#4A2A1C] text-xs font-semibold rounded-md transition-colors cursor-pointer"
                >
                  {showAll ? (
                    <>
                      <span>Show Fewer Reviews</span>
                      <ChevronUp className="w-3.5 h-3.5" />
                    </>
                  ) : (
                    <>
                      <span>Show More Reviews ({reviews.length - 3} more)</span>
                      <ChevronDown className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            )}
          </>
        ) : null}
      </div>
    </section>
  );
};

