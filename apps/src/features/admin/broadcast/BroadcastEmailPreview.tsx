'use client';

import React from 'react';

interface BroadcastEmailPreviewProps {
  type: 'PROMO' | 'EVENT' | 'CUSTOM';
  headline: string;
  messageHtml: string;
  highlightCode: string;
}

export function BroadcastEmailPreview({
  type,
  headline,
  messageHtml,
  highlightCode,
}: BroadcastEmailPreviewProps) {
  const badgeText =
    type === 'PROMO'
      ? 'LATEST PROMO'
      : type === 'EVENT'
        ? 'EVENTS & WORKSHOPS'
        : 'BABYSHALLS NEWS';

  const renderedBody =
    messageHtml && messageHtml !== '<p></p>'
      ? messageHtml
      : '<p>Your formatted broadcast message will appear here.</p>';

  return (
    <div className="bg-[#FFF6EA] border border-[#F2E4D6] rounded-md p-4 sm:p-6">
      <div className="max-w-[600px] mx-auto bg-white border border-[#E6D2C0] border-t-4 border-t-[#B05A26] rounded-lg overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-[#F2E4D6] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/brand/babyshalls-logo.webp"
              alt="BabyShalls"
              className="h-9 w-auto object-contain"
            />
            <div>
              <p className="font-heading text-base font-bold text-[#4A2A1C] leading-tight">
                BabyShalls
              </p>
              <p className="text-[11px] text-[#7A5644]">
                Curated Children&apos;s Books &amp; Educational Wooden Toys
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-[#FFFBF5] border border-[#F2E4D6] text-[10px] font-semibold text-[#7A5644]">
            Malang Boutique
          </span>
        </div>

        <div className="p-6 space-y-4">
          <span className="inline-block px-3 py-1 rounded-full bg-[#FBE6D8] border border-[#EFA27A] text-[#8E431A] text-[10px] font-bold uppercase tracking-wider">
            {badgeText}
          </span>

          <h3 className="font-heading text-xl font-bold text-[#4A2A1C] leading-snug">
            {headline.trim() || 'Main Email Headline Preview'}
          </h3>

          <div
            className="prose prose-sm max-w-none text-[#7A5644] leading-relaxed"
            dangerouslySetInnerHTML={{ __html: renderedBody }}
          />

          {highlightCode.trim() && (
            <div className="p-4 rounded-md bg-[#FFF6EA] border-2 border-dashed border-[#B05A26] text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#7A5644]">
                Exclusive Voucher Code
              </div>
              <div className="mt-1 font-mono text-lg font-bold tracking-[0.2em] text-[#4A2A1C]">
                {highlightCode.trim().toUpperCase()}
              </div>
              <div className="text-[11px] text-[#7A5644] mt-1">
                Apply this code at checkout on babyshalls.com
              </div>
            </div>
          )}

          <div className="pt-2 text-center">
            <span className="inline-block px-6 py-2.5 rounded-md bg-[#B05A26] text-white font-semibold text-xs">
              Explore Curated Collection
            </span>
          </div>
        </div>

        <div className="px-6 py-4 bg-[#FFFBF5] border-t border-[#F2E4D6] text-center text-[11px] text-[#7A5644] space-y-1">
          <p className="font-semibold text-[#4A2A1C]">BabyShalls Boutique Malang</p>
          <p>
            Citraland Puncak Tidar Blok HH-26, Malang City, East Java · Open Daily 10:00 AM – 5:00 PM WIB
          </p>
        </div>
      </div>
    </div>
  );
}

