'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Heart, Trash2 } from 'lucide-react';
import { formatIDR } from '@/lib/utils';
import type { CartItem } from '@/types';

interface CartItemRowProps {
  item: CartItem;
  onUpdateQuantity: (productId: string, delta: number) => void;
  onRequestDelete: (productId: string) => void;
  onSaveWishlist: () => void;
}

export function CartItemRow({
  item,
  onUpdateQuantity,
  onRequestDelete,
  onSaveWishlist,
}: CartItemRowProps) {
  const productHref = `/product/${encodeURIComponent(item.product.slug || item.product.id)}`;
  const maxStock =
    typeof item.product.stock === 'number' && Number.isFinite(item.product.stock)
      ? Math.max(0, item.product.stock)
      : null;
  const isAtMaxStock = maxStock !== null && item.quantity >= maxStock;

  return (
    <div className="py-5 first:pt-3 last:pb-0 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
        <Link
          href={productHref}
          className="relative w-20 h-20 bg-[#FFF6EA] rounded-[2px] overflow-hidden shrink-0 border border-[#E6D2C0]"
        >
          <Image
            src={item.product.coverImage || item.product.images?.[0] || '/images/prod-boardbook.jpg'}
            alt={item.product.title}
            fill
            className="object-cover"
          />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 mb-1">
            <span className="bg-[#FFF1C7] text-[#8A5A00] text-[10px] font-bold px-2 py-0.5 rounded-[2px]">
              {item.product.category || 'Board Book'}
            </span>
            {item.product.condition === 'preloved' && (
              <span className="bg-[#FDE3E8] text-[#B83246] text-[10px] font-bold px-2 py-0.5 rounded-[2px]">
                UV Sterilized Preloved
              </span>
            )}
          </div>

          <Link
            href={productHref}
            className="font-medium text-sm text-[#4A2A1C] hover:text-[#B05A26] transition-colors line-clamp-2"
          >
            {item.product.title}
          </Link>

          <span className="text-xs text-[#7A5644] block mt-0.5">
            {item.product.authorOrBrand ? `By ${item.product.authorOrBrand}` : 'Format: Board Book'}
          </span>

          <span className="text-xs font-semibold text-[#B05A26] block sm:hidden mt-1.5">
            {formatIDR(item.product.price)}
          </span>

          <div className="flex items-center gap-3 pt-2 text-[11px] text-[#7A5644]">
            <button
              type="button"
              onClick={onSaveWishlist}
              className="hover:text-[#B05A26] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Heart size={12} />
              <span>Save to Wishlist</span>
            </button>
            <span>&bull;</span>
            <button
              type="button"
              onClick={() => onRequestDelete(item.product.id)}
              className="hover:text-[#C0392B] hover:underline flex items-center gap-1 text-[#C0392B] cursor-pointer"
            >
              <Trash2 size={12} />
              <span>Remove</span>
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-col items-end gap-1 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-[#F2E4D6]">
        <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto">
          <div className="flex items-center border border-[#E6D2C0] rounded-[2px] bg-white h-9 px-1">
            <button
              type="button"
              onClick={() => {
                if (item.quantity > 1) onUpdateQuantity(item.product.id, -1);
                else onRequestDelete(item.product.id);
              }}
              className="text-base text-[#7A5644] hover:text-[#B05A26] px-2.5 font-medium cursor-pointer"
              aria-label="Decrease quantity"
            >
              -
            </button>
            <span className="text-xs font-semibold text-[#4A2A1C] px-2 min-w-[24px] text-center">
              {item.quantity}
            </span>
            <button
              type="button"
              disabled={isAtMaxStock}
              onClick={() => onUpdateQuantity(item.product.id, 1)}
              className="text-base text-[#7A5644] hover:text-[#B05A26] disabled:text-[#C9B3A5] disabled:hover:text-[#C9B3A5] disabled:cursor-not-allowed px-2.5 font-medium cursor-pointer"
              aria-label="Increase quantity"
              title={isAtMaxStock && maxStock !== null ? `Max stock (${maxStock}) reached` : 'Increase quantity'}
            >
              +
            </button>
          </div>

          <span className="text-sm font-semibold text-[#4A2A1C] min-w-[100px] text-right">
            {formatIDR(item.product.price * item.quantity)}
          </span>
        </div>
        {isAtMaxStock && maxStock !== null && (
          <span className="text-[11px] text-[#B05A26] font-medium">
            Max stock ({maxStock}) reached
          </span>
        )}
      </div>
    </div>
  );
}

