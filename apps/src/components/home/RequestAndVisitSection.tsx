'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useCms } from '@/context/CmsContext';

export const RequestAndVisitSection: React.FC = () => {
  const { cms } = useCms();
  const home = cms.home;
  const store = cms.store;

  const waVisitUrl = `https://wa.me/${store.whatsappNumber || '6281234567890'}?text=${encodeURIComponent(
    'Hello BabyShalls, I would like to visit the store and get book recommendations.'
  )}`;
  const mapsUrl =
    store.googleMapsUrl ||
    'https://www.google.com/maps/search/?api=1&query=Baby+Shall%27s+Books+%26+Gifts+Malang';

  return (
    <section className="py-16 sm:py-20 bg-[#FFFFFF] w-full">
      <div className="max-w-[1240px] mx-auto px-6 sm:px-10 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Card 1: Request a Book */}
          <div className="flex flex-col sm:flex-row bg-[#FFFFFF] border border-[#F2E4D6] rounded-md overflow-hidden min-h-[260px] shadow-xs">
            <div className="flex-1 p-6 sm:p-7 flex flex-col justify-center space-y-3">
              <h3 className="font-heading text-xl sm:text-[22px] font-bold text-[#4A2A1C] leading-[1.25] whitespace-pre-line">
                {home.requestCardTitle || 'Looking for a book\nnot in our catalog?'}
              </h3>
              <p className="text-xs sm:text-sm text-[#7A5644] font-normal leading-relaxed">
                {home.requestCardSubtitle ||
                  'Tell us the title or author, and our curation team will help source it for you.'}
              </p>
              <div className="pt-2">
                <Link
                  href="/request-a-book"
                  className="inline-flex items-center justify-center whitespace-nowrap px-5 py-2.5 bg-[#B05A26] hover:bg-[#8E431A] text-[#FFFFFF] text-xs sm:text-[13px] font-semibold rounded-md transition-colors shadow-xs"
                >
                  {home.requestCardButtonText || 'Request a Book'}
                </Link>
              </div>
            </div>

            <div className="relative w-full sm:w-[200px] xl:w-[235px] h-[210px] sm:h-auto shrink-0 bg-[#FFF6EA]">
              <Image
                src="/images/prod-storybook.jpg"
                alt="BabyShalls Curated Bookshelf Malang"
                fill
                className="object-cover object-center"
                sizes="(max-width: 640px) 100vw, 235px"
              />
            </div>
          </div>

          {/* Card 2: Visit Our Boutique */}
          <div className="flex flex-col sm:flex-row bg-[#FFFFFF] border border-[#F2E4D6] rounded-md overflow-hidden min-h-[260px] shadow-xs">
            <div className="flex-1 p-6 sm:p-7 flex flex-col justify-center space-y-3">
              <h3 className="font-heading text-xl sm:text-[22px] font-bold text-[#4A2A1C] leading-[1.25]">
                {home.storeVisitTitle || 'Visit our boutique'}
              </h3>
              <p className="text-xs sm:text-sm text-[#7A5644] font-normal leading-relaxed">
                {home.storeVisitSubtitle ||
                  'Citraland Puncak Tidar HH-26, Malang. Complimentary indoor play area for your little one.'}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-2.5">
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center whitespace-nowrap px-4 py-2.5 bg-[#B05A26] hover:bg-[#8E431A] text-[#FFFFFF] text-xs sm:text-[13px] font-semibold rounded-md transition-colors shadow-xs"
                >
                  {home.storeVisitButtonText || 'Get Directions'}
                </a>
                <a
                  href={waVisitUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center whitespace-nowrap px-4 py-2.5 bg-[#FFFFFF] hover:bg-[#FFFBF5] text-[#4A2A1C] border border-[#E6D2C0] hover:border-[#B05A26] text-xs sm:text-[13px] font-semibold rounded-md transition-colors"
                >
                  Chat WhatsApp
                </a>
              </div>
            </div>

            <div className="relative w-full sm:w-[200px] xl:w-[235px] h-[210px] sm:h-auto shrink-0 bg-[#FFF6EA]">
              <Image
                src="/images/store/toko-tampak-depan.png"
                alt="BabyShalls Boutique Store Citraland Malang"
                fill
                className="object-cover object-center"
                sizes="(max-width: 640px) 100vw, 235px"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
