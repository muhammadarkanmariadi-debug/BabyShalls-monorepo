'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import { useCms } from '@/context/CmsContext';

export const HampersBanner: React.FC = () => {
  const { cms } = useCms();
  const hampers = cms.home;
  const store = cms.store;
  const waCustomHampersUrl = `https://wa.me/${store.whatsappNumber || '6281234567890'}?text=${encodeURIComponent(
    'Hello BabyShalls, I am interested in ordering custom hampers.'
  )}`;

  return (
    <section
      className="relative w-full h-[460px] sm:h-[500px] lg:h-[520px] overflow-hidden"
      style={{ backgroundColor: hampers.hampersBannerBgColor || '#FFFBF5' }}
    >
      <div className="absolute inset-0 w-full h-full">
        <Image
          src={hampers.hampersBannerImage || '/images/hampers-gift.jpg'}
          alt="BabyShalls Gift Hampers"
          fill
          priority
          className="object-cover object-right lg:object-center"
          sizes="100vw"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(255,251,245,0.95) 0%, rgba(255,251,245,0.82) 55%, rgba(255,251,245,0.22) 100%)',
          }}
        />
      </div>

      {/* Text Overlay on Left */}
      <div className="relative max-w-[1440px] mx-auto h-full px-6 sm:px-12 lg:px-20 flex flex-col justify-center items-start z-10">
        <div className="max-w-[620px] space-y-5">
          <h2 className="text-[28px] sm:text-[32px] font-medium text-[#4A2A1C] leading-[1.25] tracking-tight">
            {hampers.hampersBannerTitle || 'GIFT HAMPERS FOR EVERY MOMENT'}
          </h2>

          <p className="text-[16px] sm:text-[18px] text-[#7A5644] font-normal leading-[1.5]">
            {hampers.hampersBannerSubtitle ||
              'Curated book and toy sets, gift-ready and tailored to your child’s age. Complimentary gift wrapping and greeting card included.'}
          </p>

          <div className="pt-2">
            <Link
              href="/shop?category=Hampers"
              className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#B05A26] hover:bg-[#8E431A] text-white text-[16px] font-medium rounded-[2px] transition-colors shadow-xs"
            >
              <span>{hampers.hampersBannerButtonText || 'EXPLORE HAMPERS'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="pt-1">
            <a
              href={waCustomHampersUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center text-[#B05A26] hover:text-[#8E431A] text-[16px] font-normal transition-colors"
            >
              Want a custom hamper? Chat with us on WhatsApp →
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};

