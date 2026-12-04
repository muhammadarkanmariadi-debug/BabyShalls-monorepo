'use client';

import React from 'react';
import Link from 'next/link';
import { Edit2, Trash2 } from 'lucide-react';
import type { AdminProduct } from '@/hooks/useAdminDashboard';
import { formatIDR } from '@/lib/utils';
import { getCategoryBadge, getStockBadge } from './catalog-badges';

interface CatalogGridCardsProps {
  products: AdminProduct[];
  adjustingId: string | null;
  onAdjustStock: (id: string, nextStock: number) => void;
  onDelete: (product: AdminProduct) => void;
}

export function CatalogGridCards({
  products,
  adjustingId,
  onAdjustStock,
  onDelete,
}: CatalogGridCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {products.map((p) => {
        const thumb =
          Array.isArray(p.images) && p.images[0] ? p.images[0] : '/images/placeholder-book.jpg';
        const isBusy = adjustingId === p.id;
        return (
          <div
            key={p.id}
            className="bg-white border border-[#E6D2C0] hover:border-[#B05A26] rounded-md overflow-hidden flex flex-col justify-between transition-colors shadow-xs"
          >
            <div>
              <div className="relative aspect-square bg-[#FFFBF5] border-b border-[#F2E4D6] overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={thumb} alt={p.name} className="w-full h-full object-cover" />
                <span
                  className={`absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md text-[10px] font-bold ${getCategoryBadge(p.category)}`}
                >
                  {p.category}
                </span>
                <span
                  className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${getStockBadge(p.stock)}`}
                >
                  {p.stock > 5 ? 'In Stock' : p.stock > 0 ? 'Low Stock' : 'Out of Stock'}
                </span>
              </div>

              <div className="p-4 space-y-2">
                <div>
                  <h3 className="font-heading text-sm font-bold text-[#4A2A1C] line-clamp-2 leading-snug">
                    {p.name}
                  </h3>
                  <p className="text-[11px] text-[#7A5644] mt-0.5 truncate">
                    {[p.authorOrBrand, p.sku ? `SKU: ${p.sku}` : null]
                      .filter(Boolean)
                      .join(' · ') || 'BabyShalls Curated'}
                  </p>
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#7A5644]">
                  <span>{p.ageGroup}</span>
                  <span className="tabular-nums">{p.weight || 300}g</span>
                </div>

                <div className="flex items-baseline gap-2 pt-0.5 tabular-nums">
                  <span className="text-sm font-bold text-[#B05A26]">{formatIDR(p.price)}</span>
                  {p.originalPrice && p.originalPrice > p.price && (
                    <span className="text-[11px] line-through text-[#C9B3A5]">
                      {formatIDR(p.originalPrice)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="px-4 py-3 border-t border-[#F2E4D6] bg-[#FFFBF5] flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1 rounded-md bg-white border border-[#E6D2C0] p-0.5">
                <button
                  type="button"
                  disabled={isBusy || p.stock <= 0 || p.condition === 'PRELOVED'}
                  onClick={() => onAdjustStock(p.id, p.stock - 1)}
                  aria-label={`Decrease stock for ${p.name}`}
                  className="w-6 h-6 rounded-sm flex items-center justify-center font-bold text-[#4A2A1C] hover:bg-[#FFF6EA] disabled:opacity-40 cursor-pointer"
                >
                  -
                </button>
                <span className="font-bold w-6 text-center text-xs text-[#4A2A1C] tabular-nums">
                  {p.stock}
                </span>
                <button
                  type="button"
                  disabled={isBusy || p.condition === 'PRELOVED'}
                  onClick={() => onAdjustStock(p.id, p.stock + 1)}
                  aria-label={`Increase stock for ${p.name}`}
                  className="w-6 h-6 rounded-sm flex items-center justify-center font-bold text-[#4A2A1C] hover:bg-[#FFF6EA] disabled:opacity-40 cursor-pointer"
                >
                  +
                </button>
              </div>

              <div className="inline-flex items-center gap-1.5">
                <Link
                  href={`/admin/products/${p.id}/edit`}
                  className="p-1.5 rounded-md border border-[#92B2F3] bg-white text-[#3F5FA0] hover:bg-[#E4ECFB] transition-colors"
                  title="Edit Product"
                  aria-label={`Edit ${p.name}`}
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => onDelete(p)}
                  className="p-1.5 rounded-md border border-[#FBA6B2] bg-white text-[#C0392B] hover:bg-[#FDF0ED] transition-colors cursor-pointer"
                  title="Delete Product"
                  aria-label={`Delete ${p.name}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

