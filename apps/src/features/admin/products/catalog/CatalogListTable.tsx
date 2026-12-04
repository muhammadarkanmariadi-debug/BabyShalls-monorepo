'use client';

import React from 'react';
import Link from 'next/link';
import { Edit2, Trash2 } from 'lucide-react';
import type { AdminProduct } from '@/hooks/useAdminDashboard';
import { formatIDR } from '@/lib/utils';
import { getCategoryBadge, getStockBadge } from './catalog-badges';

interface CatalogViewProps {
  products: AdminProduct[];
  adjustingId: string | null;
  onAdjustStock: (id: string, nextStock: number) => void;
  onDelete: (product: AdminProduct) => void;
}

export function CatalogListTable({
  products,
  adjustingId,
  onAdjustStock,
  onDelete,
}: CatalogViewProps) {
  return (
    <div className="overflow-x-auto rounded-md border border-[#E6D2C0]">
      <table className="w-full text-left text-xs">
        <thead className="bg-[#FFFBF5] text-[#4A2A1C] font-semibold border-b border-[#E6D2C0]">
          <tr>
            <th className="py-3 px-3.5">Product</th>
            <th className="py-3 px-3.5">Category &amp; Age</th>
            <th className="py-3 px-3.5">Price</th>
            <th className="py-3 px-3.5">Weight</th>
            <th className="py-3 px-3.5">Stock &amp; Status</th>
            <th className="py-3 px-3.5 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F2E4D6]">
          {products.map((p) => {
            const thumb =
              Array.isArray(p.images) && p.images[0]
                ? p.images[0]
                : '/images/placeholder-book.jpg';
            const isBusy = adjustingId === p.id;
            return (
              <tr key={p.id} className="hover:bg-[#FFFBF5] transition-colors">
                <td className="py-3 px-3.5">
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumb}
                      alt={p.name}
                      className="w-10 h-10 rounded-md object-cover border border-[#E6D2C0] shrink-0"
                    />
                    <div>
                      <div className="font-bold text-[#4A2A1C] line-clamp-1">{p.name}</div>
                      <div className="text-[11px] text-[#7A5644]">
                        {[p.authorOrBrand, p.sku ? `SKU: ${p.sku}` : null]
                          .filter(Boolean)
                          .join(' · ') || 'BabyShalls Curated'}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-3.5">
                  <span
                    className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-bold ${getCategoryBadge(p.category)}`}
                  >
                    {p.category}
                  </span>
                  <div className="text-[11px] text-[#7A5644] mt-1">{p.ageGroup}</div>
                </td>
                <td className="py-3 px-3.5 tabular-nums">
                  <div className="font-bold text-[#4A2A1C]">{formatIDR(p.price)}</div>
                  {p.originalPrice && p.originalPrice > p.price && (
                    <div className="text-[10px] line-through text-[#C9B3A5]">
                      {formatIDR(p.originalPrice)}
                    </div>
                  )}
                </td>
                <td className="py-3 px-3.5 text-[#7A5644] tabular-nums">{p.weight || 300}g</td>
                <td className="py-3 px-3.5">
                  <div className="flex items-center gap-2">
                    <div className="inline-flex items-center gap-1 rounded-md bg-[#FFFBF5] border border-[#E6D2C0] p-0.5">
                      <button
                        type="button"
                        disabled={isBusy || p.stock <= 0 || p.condition === 'PRELOVED'}
                        onClick={() => onAdjustStock(p.id, p.stock - 1)}
                        aria-label={`Decrease stock for ${p.name}`}
                        className="w-5 h-5 rounded-sm flex items-center justify-center font-bold text-[#4A2A1C] hover:bg-[#FFF6EA] disabled:opacity-40 cursor-pointer"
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
                        className="w-5 h-5 rounded-sm flex items-center justify-center font-bold text-[#4A2A1C] hover:bg-[#FFF6EA] disabled:opacity-40 cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${getStockBadge(p.stock)}`}
                    >
                      {p.stock > 5 ? 'In Stock' : p.stock > 0 ? 'Low Stock' : 'Out of Stock'}
                    </span>
                  </div>
                </td>
                <td className="py-3 px-3.5 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <Link
                      href={`/admin/products/${p.id}/edit`}
                      className="p-1.5 rounded-md border border-[#92B2F3] text-[#3F5FA0] hover:bg-[#E4ECFB] transition-colors"
                      title="Edit Product"
                      aria-label={`Edit ${p.name}`}
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => onDelete(p)}
                      className="p-1.5 rounded-md border border-[#FBA6B2] text-[#C0392B] hover:bg-[#FDF0ED] transition-colors cursor-pointer"
                      title="Delete Product"
                      aria-label={`Delete ${p.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

