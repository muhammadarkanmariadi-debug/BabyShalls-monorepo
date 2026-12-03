'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { DEFAULT_CMS_VALUES, usePublicCms } from '@/hooks/useCms';
import { useCms } from '@/context/CmsContext';
import { GoogleReviewsSection } from '@/components/common/GoogleReviewsSection';

interface EditorialPhotoProps {
  src: string;
  fallbackSrc: string;
  alt: string;
  aspectClass: string;
}

const EditorialPhoto: React.FC<EditorialPhotoProps> = ({
  src,
  fallbackSrc,
  alt,
  aspectClass,
}) => {
  const [imgSrc, setImgSrc] = useState(src || fallbackSrc);

  React.useEffect(() => {
    setImgSrc(src || fallbackSrc);
  }, [src, fallbackSrc]);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-sm bg-[#FFFBF5] border border-[#F2E4D6] ${aspectClass}`}
    >
      <Image
        src={imgSrc}
        alt={alt}
        fill
        sizes="(max-width: 768px) 100vw, 440px"
        onError={() => {
          if (imgSrc !== fallbackSrc) {
            setImgSrc(fallbackSrc);
          }
        }}
        className="object-cover"
      />
    </div>
  );
};

interface AboutViewProps {
  initialCms?: Record<string, string>;
}

export function AboutView({ initialCms }: AboutViewProps) {
  const { data: liveCms } = usePublicCms();
  const { cms } = useCms();

  const content = useMemo(
    () => ({
      ...DEFAULT_CMS_VALUES,
      ...(initialCms || {}),
      ...(liveCms || {}),
    }),
    [initialCms, liveCms]
  );

  const waNumber =
    cms.store.whatsappNumber || process.env.NEXT_PUBLIC_WA_NUMBER || '6281234567890';
  const waUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    'Hello BabyShalls, I would love to ask about visiting your Citraland Malang boutique.'
  )}`;
  const mapsUrl =
    cms.store.googleMapsUrl ||
    'https://www.google.com/maps/search/?api=1&query=Baby+Shall%27s+Books+%26+Gifts+Malang';

  const sameWeekendHours =
    !content.about_hours_weekend ||
    content.about_hours_weekend.trim() === content.about_hours_weekday.trim();

  return (
    <div className="min-h-screen bg-[#FFFFFF] flex flex-col font-sans text-[#4A2A1C]">
      {/* 1. Unified Hero Header */}
      <section className="bg-[#FFF6EA] py-12 sm:py-16 border-b border-[#F2E4D6]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="flex-1 max-w-2xl text-center md:text-left">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#B05A26] block mb-2">
                ABOUT BABYSHALLS
              </span>
              <h1 className="font-heading text-3xl sm:text-4xl lg:text-[44px] font-medium text-[#4A2A1C] leading-tight tracking-tight mb-3">
                {content.about_banner_title}
              </h1>
              <p className="text-base sm:text-lg text-[#7A5644] leading-relaxed">
                {content.about_intro_1}
              </p>
            </div>

            <div className="relative w-52 h-44 sm:w-64 sm:h-52 shrink-0">
              <Image
                src="/images/mascot/maskot-peluk-hati.png"
                alt="BabyShalls Boutique Mascot"
                fill
                priority
                className="object-contain"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Centered Editorial Intro */}
      <section className="max-w-[660px] mx-auto px-6 pt-12 sm:pt-14 pb-12 sm:pb-16 text-center">
        <p className="text-sm sm:text-[15px] text-[#7A5644] leading-[1.85]">
          {content.about_intro_2}
        </p>
      </section>

      {/* 3. Alternating Editorial Zig-Zag Story Blocks */}
      <section className="max-w-[920px] mx-auto w-full px-6 pb-16 sm:pb-24 space-y-16 sm:space-y-24">
        {/* Block 1: Photo Left, Text Right — The Shop */}
        <article className="grid grid-cols-1 md:grid-cols-12 gap-8 sm:gap-14 items-center">
          <div className="md:col-span-6">
            <EditorialPhoto
              src={content.about_block_1_image}
              fallbackSrc="/images/store/toko-tampak-depan.webp"
              alt="BabyShalls Citraland Malang Boutique"
              aspectClass="aspect-[4/4]"
            />
          </div>

          <div className="md:col-span-6 space-y-4 text-left">
            <h2 className="font-heading text-lg sm:text-xl font-bold text-[#4A2A1C]">
              {content.about_block_1_title}
            </h2>
            <p className="text-sm text-[#7A5644] leading-[1.85]">
              {content.about_block_1_p1}
            </p>
            <p className="text-sm text-[#7A5644] leading-[1.85]">
              {content.about_block_1_p2}
            </p>
          </div>
        </article>

        {/* Block 2: Text Left, Photo Right — The Books & Toys */}
        <article className="grid grid-cols-1 md:grid-cols-12 gap-8 sm:gap-14 items-center">
          <div className="md:col-span-6 md:order-1 space-y-4 text-left">
            <h2 className="font-heading text-lg sm:text-xl font-bold text-[#4A2A1C]">
              {content.about_block_2_title}
            </h2>
            <p className="text-sm text-[#7A5644] leading-[1.85]">
              {content.about_block_2_p1}
            </p>
            <p className="text-sm text-[#7A5644] leading-[1.85]">
              {content.about_block_2_p2}{' '}
              <Link
                href="/request-a-book"
                className="font-semibold text-[#B05A26] hover:text-[#8E431A] underline underline-offset-4 transition-colors"
              >
                Request a specific book &rarr;
              </Link>
            </p>
          </div>

          <div className="md:col-span-6 md:order-2">
            <EditorialPhoto
              src={content.about_block_2_image}
              fallbackSrc="/images/store/toko-interior-rak.webp"
              alt="Curated Bookshelves and Wooden Toys at BabyShalls"
              aspectClass="aspect-[4/4.3]"
            />
          </div>
        </article>

        {/* Block 3: Photo Left, Text Right — The Community */}
        <article className="grid grid-cols-1 md:grid-cols-12 gap-8 sm:gap-14 items-center">
          <div className="md:col-span-6">
            <EditorialPhoto
              src={content.about_block_3_image}
              fallbackSrc="/images/store/toko-area-bermain.webp"
              alt="BabyShalls Family Reading Corner and Workshops"
              aspectClass="aspect-[4/3.6]"
            />
          </div>

          <div className="md:col-span-6 space-y-4 text-left">
            <h2 className="font-heading text-lg sm:text-xl font-bold text-[#4A2A1C]">
              {content.about_block_3_title}
            </h2>
            <p className="text-sm text-[#7A5644] leading-[1.85]">
              {content.about_block_3_p1}
            </p>
            <p className="text-sm text-[#7A5644] leading-[1.85]">
              {content.about_block_3_p2}{' '}
              <a
                href={`mailto:${content.about_block_3_email}`}
                className="font-bold text-[#4A2A1C] hover:text-[#B05A26] underline underline-offset-4 transition-colors"
              >
                {content.about_block_3_email}
              </a>
            </p>
          </div>
        </article>
      </section>

      {/* 4. Google Maps Reviews */}
      <GoogleReviewsSection variant="about" />

      {/* 5. Minimal Visit Us Section */}
      <section className="w-full bg-[#FFFBF5] border-t border-[#F2E4D6] py-14 sm:py-16 px-6">
        <div className="max-w-[640px] mx-auto text-center space-y-3">
          <h2 className="font-heading text-xl sm:text-2xl font-bold text-[#4A2A1C]">
            {content.about_visit_title}
          </h2>
          <p className="text-sm text-[#7A5644]">
            {content.about_visit_address}
          </p>
          <div className="text-xs text-[#7A5644] space-y-0.5 pt-1">
            <p>
              <strong className="text-[#4A2A1C]">Opening Hours:</strong>{' '}
              {content.about_hours_weekday}
            </p>
            {!sameWeekendHours && <p>{content.about_hours_weekend}</p>}
          </div>

          <div className="pt-5 flex flex-wrap items-center justify-center gap-3">
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-2.5 bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold rounded-md transition-colors"
            >
              Google Maps Directions
            </a>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-2.5 bg-[#FFFFFF] border border-[#E6D2C0] hover:border-[#B05A26] text-[#4A2A1C] text-xs font-semibold rounded-md transition-colors"
            >
              Chat on WhatsApp
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

