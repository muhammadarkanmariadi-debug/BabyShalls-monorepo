'use client';

import React, { useState } from 'react';
import { Camera } from 'lucide-react';
import { AdminModal } from './AdminModal';
import { MultiImageUploader } from './MultiImageUploader';

interface CmsAboutCanvasProps {
  fields: Record<string, string>;
  setField: (key: string, val: string) => void;
}

const DEFAULT_BLOCK_IMAGES: Record<1 | 2 | 3, string> = {
  1: '/images/store/toko-tampak-depan.png',
  2: '/images/store/toko-interior-rak.png',
  3: '/images/store/toko-area-bermain.png',
};

export function CmsAboutCanvas({ fields, setField }: CmsAboutCanvasProps) {
  const [editingBlockImg, setEditingBlockImg] = useState<1 | 2 | 3 | null>(null);

  return (
    <div className="border border-[#E6D2C0] rounded-lg overflow-hidden bg-white shadow-sm text-[#4A2A1C]">
      {/* 1. Unified Primary Brand Header Band */}
      <section className="w-full bg-[#FFF6EA] py-8 px-4 border-b border-[#F2E4D6] text-center">
        <div className="max-w-3xl mx-auto space-y-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#B05A26] block">
            ABOUT BABYSHALLS
          </span>
          <input
            type="text"
            value={fields.about_banner_title || ''}
            onChange={(e) => setField('about_banner_title', e.target.value)}
            className="w-full text-center font-heading text-2xl sm:text-3xl font-bold text-[#4A2A1C] bg-white/50 hover:bg-white/85 focus:bg-white rounded-md px-3 py-1.5 border border-transparent focus:border-[#B05A26] focus:outline-none"
          />
        </div>
      </section>

      {/* 2. Centered Editorial Intro */}
      <section className="max-w-2xl mx-auto px-4 sm:px-6 pt-8 pb-10 text-center space-y-3">
        <textarea
          rows={3}
          value={fields.about_intro_1 || ''}
          onChange={(e) => setField('about_intro_1', e.target.value)}
          className="w-full text-center text-sm text-[#7A5644] leading-relaxed bg-transparent border border-transparent hover:border-[#E6D2C0] focus:border-[#B05A26] rounded-md p-2 focus:outline-none"
        />
        <textarea
          rows={2}
          value={fields.about_intro_2 || ''}
          onChange={(e) => setField('about_intro_2', e.target.value)}
          className="w-full text-center text-sm text-[#7A5644] leading-relaxed bg-transparent border border-transparent hover:border-[#E6D2C0] focus:border-[#B05A26] rounded-md p-2 focus:outline-none"
        />
      </section>

      {/* 3. Alternating Zig-Zag Editorial Blocks */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 space-y-12 pb-12">
        {([1, 2, 3] as const).map((idx) => {
          const isEven = idx === 2;
          const imgSrc = fields[`about_block_${idx}_image`] || DEFAULT_BLOCK_IMAGES[idx];

          return (
            <div key={idx} className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div
                onClick={() => setEditingBlockImg(idx)}
                className={`relative aspect-[4/3.6] w-full overflow-hidden rounded-sm bg-[#FFFBF5] border border-[#F2E4D6] group cursor-pointer ${
                  isEven ? 'md:order-2' : ''
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imgSrc}
                  alt={fields[`about_block_${idx}_title`] || `Story block ${idx}`}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <span className="px-4 py-2 rounded-full bg-white text-[#4A2A1C] text-xs font-bold inline-flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-[#B05A26]" />
                    <span>Change Block {idx} Photo</span>
                  </span>
                </div>
              </div>

              <div className={`space-y-2 text-left ${isEven ? 'md:order-1' : ''}`}>
                <input
                  type="text"
                  value={fields[`about_block_${idx}_title`] || ''}
                  onChange={(e) => setField(`about_block_${idx}_title`, e.target.value)}
                  className="w-full font-heading text-lg font-bold text-[#4A2A1C] bg-transparent border border-transparent hover:border-[#E6D2C0] focus:border-[#B05A26] rounded-md px-2 py-1 focus:outline-none"
                />
                <textarea
                  rows={3}
                  value={fields[`about_block_${idx}_p1`] || ''}
                  onChange={(e) => setField(`about_block_${idx}_p1`, e.target.value)}
                  className="w-full text-sm text-[#7A5644] leading-relaxed bg-transparent border border-transparent hover:border-[#E6D2C0] focus:border-[#B05A26] rounded-md px-2 py-1 focus:outline-none"
                />
                <textarea
                  rows={2}
                  value={fields[`about_block_${idx}_p2`] || ''}
                  onChange={(e) => setField(`about_block_${idx}_p2`, e.target.value)}
                  className="w-full text-sm text-[#7A5644] leading-relaxed bg-transparent border border-transparent hover:border-[#E6D2C0] focus:border-[#B05A26] rounded-md px-2 py-1 focus:outline-none"
                />
                {idx === 3 && (
                  <input
                    type="email"
                    value={fields.about_block_3_email || ''}
                    onChange={(e) => setField('about_block_3_email', e.target.value)}
                    className="w-full text-xs font-bold underline bg-[#FFFBF5] border border-[#E6D2C0] text-[#4A2A1C] rounded-md px-2.5 py-1.5 focus:outline-none focus:border-[#B05A26]"
                  />
                )}
              </div>
            </div>
          );
        })}
      </section>

      {/* 4. Visit Us */}
      <section className="max-w-xl mx-auto px-4 sm:px-6 py-8 text-center space-y-2 border-t border-[#F2E4D6]">
        <input
          type="text"
          value={fields.about_visit_title || ''}
          onChange={(e) => setField('about_visit_title', e.target.value)}
          className="w-full text-center font-heading text-lg font-bold text-[#4A2A1C] bg-transparent border border-transparent hover:border-[#E6D2C0] focus:border-[#B05A26] rounded-md px-2 py-1 focus:outline-none"
        />
        <input
          type="text"
          value={fields.about_visit_address || ''}
          onChange={(e) => setField('about_visit_address', e.target.value)}
          className="w-full text-center text-xs sm:text-sm text-[#7A5644] bg-transparent border border-transparent hover:border-[#E6D2C0] focus:border-[#B05A26] rounded-md px-2 py-1 focus:outline-none"
        />
        <div className="pt-2 space-y-1 text-xs text-[#7A5644]">
          <p className="font-bold text-[#4A2A1C]">Opening Hours:</p>
          <input
            type="text"
            value={fields.about_hours_weekday || ''}
            onChange={(e) => setField('about_hours_weekday', e.target.value)}
            className="w-full text-center bg-transparent border border-transparent hover:border-[#E6D2C0] focus:border-[#B05A26] rounded-md px-2 py-0.5 focus:outline-none"
          />
          <input
            type="text"
            value={fields.about_hours_weekend || ''}
            onChange={(e) => setField('about_hours_weekend', e.target.value)}
            className="w-full text-center bg-transparent border border-transparent hover:border-[#E6D2C0] focus:border-[#B05A26] rounded-md px-2 py-0.5 focus:outline-none"
          />
        </div>
      </section>

      <AdminModal
        isOpen={editingBlockImg !== null}
        onClose={() => setEditingBlockImg(null)}
        title={`Change Block #${editingBlockImg || 1} Photo`}
        size="md"
      >
        {editingBlockImg && (
          <MultiImageUploader
            images={
              fields[`about_block_${editingBlockImg}_image`]
                ? [fields[`about_block_${editingBlockImg}_image`]]
                : []
            }
            onChange={(imgs) => setField(`about_block_${editingBlockImg}_image`, imgs[0] || '')}
            folder="babyshalls/cms"
            maxImages={1}
            label={`Block ${editingBlockImg} Photo`}
          />
        )}
      </AdminModal>
    </div>
  );
}
