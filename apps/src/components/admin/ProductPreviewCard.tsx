'use client';

import React from 'react';
import { Eye, Package } from 'lucide-react';
import { formatIDR } from '@/lib/utils';
import type { PrismaAgeGroup, ProductCondition } from '@/hooks/useAdminDashboard';

const AGE_GROUP_LABELS: Record<PrismaAgeGroup, string> = {
  NEWBORN_PLUS: 'Newborn+ (0-12 mos)',
  AGES_1_3: 'Ages 1-3',
  AGES_3_PLUS: 'Ages 3+',
  AGES_6_PLUS: 'Ages 6+',
  ALL_AGES: 'All Ages',
};

interface ProductPreviewCardProps {
  name: string;
  authorOrBrand: string;
  category: string;
  ageGroup: PrismaAgeGroup;
  condition: ProductCondition;
  prelovedGrade: string;
  coverImage?: string;
  price: number;
  originalPrice: number | null;
  stock: number;
  isNewArrival: boolean;
  isBestSeller: boolean;
  weightGrams: number;
}

export function ProductPreviewCard({
  name,
  authorOrBrand,
  category,
  ageGroup,
  condition,
  prelovedGrade,
  coverImage,
  price,
  originalPrice,
  stock,
  isNewArrival,
  isBestSeller,
  weightGrams,
}: ProductPreviewCardProps) {
  const hasDiscount = originalPrice !== null && originalPrice > price && price > 0;
  const discountPct = hasDiscount ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;

  return (
    <div className="bg-white border border-[#F2E4D6] rounded-md p-4 shadow-xs space-y-3">
      <div className="flex items-center justify-between border-b border-[#F2E4D6] pb-2.5">
        <div className="flex items-center gap-1.5">
          <Eye className="w-3.5 h-3.5 text-[#B05A26]" />
          <span className="font-heading text-xs font-bold text-[#4A2A1C]">
            Live Storefront Preview
          </span>
        </div>
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#FFF6EA] text-[#7A5644] border border-[#E6D2C0]">
          /shop Card
        </span>
      </div>

      <div className="rounded-md border border-[#E6D2C0] bg-white overflow-hidden">
        <div className="relative aspect-square bg-[#FFFBF5] border-b border-[#F2E4D6] flex items-center justify-center overflow-hidden">
          {coverImage ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={coverImage} alt={name || 'Product cover preview'} className="w-full h-full object-cover" />
            </>
          ) : (
            <div className="flex flex-col items-center gap-1.5 text-[#C9B3A5]">
              <Package className="w-8 h-8" />
              <span className="text-[11px] font-medium">No Cover Photo Yet</span>
            </div>
          )}

          <div className="absolute top-2 left-2 flex flex-wrap gap-1">
            {condition === 'PRELOVED' ? (
              <span className="px-2 py-0.5 rounded-sm bg-[#DDF1E5] text-[#2A6E37] border border-[#82BC85] text-[10px] font-bold">
                Preloved · {prelovedGrade}
              </span>
            ) : isBestSeller ? (
              <span className="px-2 py-0.5 rounded-sm bg-[#FFF1C7] text-[#8A5A00] border border-[#F7C94B] text-[10px] font-bold">
                Best Seller
              </span>
            ) : isNewArrival ? (
              <span className="px-2 py-0.5 rounded-sm bg-[#E4ECFB] text-[#3F5FA0] border border-[#92B2F3] text-[10px] font-bold">
                New Arrival
              </span>
            ) : null}
          </div>

          {hasDiscount && discountPct > 0 && (
            <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded-sm bg-[#C0392B] text-white text-[10px] font-bold">
              -{discountPct}%
            </span>
          )}
        </div>

        <div className="p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="px-2 py-0.5 rounded-sm bg-[#FFF6EA] text-[#B05A26] border border-[#F2E4D6] text-[10px] font-semibold">
              {category || 'Books'}
            </span>
            <span className="px-2 py-0.5 rounded-sm bg-[#FFFBF5] text-[#7A5644] border border-[#F2E4D6] text-[10px] font-medium">
              {AGE_GROUP_LABELS[ageGroup]}
            </span>
          </div>

          <div>
            <h3 className="font-heading text-sm font-bold text-[#4A2A1C] line-clamp-2 leading-snug">
              {name.trim() || 'Untitled BabyShalls Curated Item'}
            </h3>
            <p className="text-[11px] text-[#7A5644] mt-0.5 truncate">
              {authorOrBrand.trim() || 'BabyShalls Malang Selection'}
            </p>
          </div>

          <div className="pt-1 flex items-baseline gap-2 flex-wrap">
            <span className="text-base font-bold text-[#B05A26] tabular-nums">
              {price > 0 ? formatIDR(price) : 'Rp 0'}
            </span>
            {hasDiscount && originalPrice !== null && (
              <span className="text-xs text-[#C9B3A5] line-through tabular-nums">
                {formatIDR(originalPrice)}
              </span>
            )}
          </div>

          <div className="pt-2 border-t border-[#F2E4D6] flex items-center justify-between text-[11px] text-[#7A5644]">
            <span className={stock > 0 ? 'text-[#2A6E37] font-semibold' : 'text-[#C0392B] font-semibold'}>
              {stock > 0 ? `${stock} in stock` : 'Out of stock'}
            </span>
            <span className="tabular-nums">{weightGrams || 300}g · Malang</span>
          </div>
        </div>
      </div>

      <p className="text-[11px] text-[#7A5644] leading-relaxed">
        Preview updates live as you complete photos, pricing, and badges.
      </p>
    </div>
  );
}

