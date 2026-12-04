'use client';

import React from 'react';
import Image from 'next/image';

const HOW_IT_WORKS_STEPS = [
  'Submit the book title, author, or cover photo you are searching for.',
  'BabyShalls checks distributor stocks and calculates estimated pricing (within 24 hours).',
  'We share an offer via WhatsApp. If you love it, we reserve and order the book for you.',
];

export function RequestBookIntroColumn() {
  return (
    <div className="w-full lg:w-[460px] shrink-0 flex flex-col gap-6">
      <div>
        <span className="text-xs font-semibold uppercase tracking-wider text-[#B05A26] block mb-2">
          BESPOKE CURATION SERVICE
        </span>
        <h1 className="text-3xl sm:text-4xl font-medium text-[#4A2A1C] tracking-tight leading-tight mb-3">
          Looking for a specific book? We&apos;ll find it for you.
        </h1>
        <p className="text-sm sm:text-base text-[#7A5644] leading-relaxed">
          Send us the title, author, or a photo of the book you dream of for your little one. The
          BabyShalls team will check local distributors and overseas publishers, then confirm pricing
          directly via WhatsApp.
        </p>
      </div>

      <div className="relative w-full h-56 bg-[#FFF6EA] border border-[#F2E4D6] rounded-[2px] p-4 flex items-center justify-center overflow-hidden">
        <Image
          src="/images/mascot/maskot-menulis-surat.png"
          alt="BabyShalls Book Request Mascot"
          fill
          className="object-contain p-2"
        />
      </div>

      <div className="bg-white border border-[#F2E4D6] rounded-[2px] p-5 flex flex-col gap-3.5">
        <h2 className="text-xs font-semibold text-[#4A2A1C] uppercase tracking-wider">
          How Book Requests Work:
        </h2>

        {HOW_IT_WORKS_STEPS.map((text, idx) => (
          <div key={idx} className="flex items-start gap-3">
            <span className="w-5 h-5 rounded-full bg-[#FFF6EA] text-[#B05A26] font-bold text-xs flex items-center justify-center shrink-0">
              {idx + 1}
            </span>
            <p className="text-xs text-[#7A5644] leading-relaxed">{text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

