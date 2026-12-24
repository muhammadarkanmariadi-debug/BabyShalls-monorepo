'use client';

import React from 'react';
import { Check, Gift, Heart, Package, Store, Truck } from 'lucide-react';
import { formatIDR } from '@/lib/utils';
import type { Product } from '@/types';
import { getProductAgeBadge } from '../utils/product-helpers';

export { getProductAgeBadge };

interface ProductPurchasePanelProps {
  product: Product;
  isPreloved: boolean;
  isOutOfStock: boolean;
  selectedFormat: string;
  onSelectFormat: (fmt: string) => void;
  quantity: number;
  onQuantityChange: (nextQty: number) => void;
  isAdded: boolean;
  isWishlisted: boolean;
  isWishlistPending: boolean;
  onAddToCart: () => void;
  onBuyNow: () => void;
  onToggleWishlist: () => void;
}

export function ProductPurchasePanel({
  product,
  isPreloved,
  isOutOfStock,
  selectedFormat,
  onSelectFormat,
  quantity,
  onQuantityChange,
  isAdded,
  isWishlisted,
  isWishlistPending,
  onAddToCart,
  onBuyNow,
  onToggleWishlist,
}: ProductPurchasePanelProps) {
  const ageBadge = getProductAgeBadge(product.ageGroup);
  const hasDiscount = Boolean(product.discountPercent && product.discountPercent > 0);

  return (
    <>
      <div className="flex items-center gap-2 flex-wrap mb-3">
        <span className={`${ageBadge.bg} ${ageBadge.text} text-xs font-semibold px-2.5 py-1 rounded-[2px]`}>
          {ageBadge.label}
        </span>
        <span className="bg-[#FFF6EA] text-[#7A5644] border border-[#E6D2C0] text-xs font-medium px-2.5 py-1 rounded-[2px]">
          {product.category}
        </span>
        {isPreloved ? (
          <span className="border border-[#2A6E37] text-[#2A6E37] text-xs font-medium px-2.5 py-1 rounded-[2px]">
            Preloved · {product.prelovedGrade || 'Like New'}
          </span>
        ) : (
          <span className="bg-[#DDF1E5] text-[#2A6E37] text-xs font-medium px-2.5 py-1 rounded-[2px]">
            Brand New
          </span>
        )}
        {product.featured && (
          <span className="bg-[#FBE6D8] text-[#B05A26] border border-[#E6D2C0] text-xs font-medium px-2.5 py-1 rounded-[2px]">
            Featured
          </span>
        )}
      </div>
      <h1 className="text-2xl sm:text-3xl font-medium text-[#4A2A1C] leading-tight mb-2 tracking-tight">
        {product.title}
      </h1>
      {(product.author || product.publisher || product.publicationYear) && (
        <p className="text-sm text-[#7A5644] mb-3">
          {product.author && <>by <span className="font-medium text-[#4A2A1C]">{product.author}</span></>}
          {product.publisher && ` · ${product.publisher}`}
          {product.publicationYear && ` (${product.publicationYear})`}
        </p>
      )}
      {isPreloved && product.conditionNote && (
        <div className="bg-[#FFFBF5] border border-[#E6D2C0] rounded-[2px] px-3.5 py-2.5 mb-4 text-xs text-[#4A2A1C]">
          <span className="font-semibold">Curator&apos;s Condition Note: </span>{product.conditionNote}
        </div>
      )}
      <div className="flex items-center gap-2 text-xs text-[#7A5644] mb-5">
        <span>Stock: {product.stock ?? (product.inStock ? 'Available' : 'Sold Out')}</span>
      </div>

      <div className="flex items-baseline gap-3 pb-6 border-b border-[#F2E4D6] mb-6">
        <span className="text-3xl font-bold text-[#4A2A1C]">{formatIDR(product.price)}</span>
        {product.originalPrice && (
          <span className="text-base text-[#C9B3A5] line-through font-normal">
            {formatIDR(product.originalPrice)}
          </span>
        )}
        {hasDiscount && (
          <span className="bg-[#C0392B] text-white text-xs font-semibold px-2 py-0.5 rounded-[2px]">
            Save {product.discountPercent}%
          </span>
        )}
      </div>

      {product.format && (
        <div className="mb-6">
          <label className="block text-xs font-semibold text-[#4A2A1C] mb-2 uppercase tracking-wider">
            Select Format:
          </label>
          <div className="flex items-center gap-2 flex-wrap">
            {product.format
              .split(',')
              .map((fmt) => fmt.trim())
              .filter(Boolean)
              .map((fmt) => {
                const isActive = selectedFormat === fmt;
                return (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => onSelectFormat(fmt)}
                    className={`px-4 py-2 text-xs font-medium rounded-[2px] transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#B05A26] text-white border border-[#B05A26]'
                        : 'bg-white text-[#4A2A1C] border border-[#E6D2C0] hover:border-[#B05A26]'
                    }`}
                  >
                    {fmt}
                  </button>
                );
              })}
          </div>
        </div>
      )}

      {product.stock !== undefined && product.stock <= 0 ? (
        <div className="flex items-center gap-2 text-xs text-[#C0392B] font-medium mb-4">
          <span className="w-2 h-2 rounded-full bg-[#C0392B]" />
          <span>Currently out of stock at Citraland Malang Boutique</span>
        </div>
      ) : (
        <div className="flex items-center gap-2 text-xs text-[#2A6E37] font-medium mb-4">
          <span className="w-2 h-2 rounded-full bg-[#2A6E37] animate-pulse" />
          <span>
            In stock at Citraland Malang Boutique
            {typeof product.stock === 'number' ? ` (${product.stock} items left)` : ''}
          </span>
        </div>
      )}

      <div className="flex flex-col gap-3 mb-6">
        <div className="flex items-center gap-3">
          <div className={`flex items-center border border-[#E6D2C0] rounded-[2px] h-12 w-28 sm:w-36 shrink-0 justify-between px-2 sm:px-3 ${isOutOfStock ? 'bg-[#FFF6EA] opacity-60' : 'bg-white'}`}>
            <button
              type="button"
              disabled={isOutOfStock || quantity <= 1}
              onClick={() => onQuantityChange(Math.max(1, quantity - 1))}
              className="text-lg text-[#7A5644] hover:text-[#B05A26] disabled:text-[#C9B3A5] disabled:cursor-not-allowed font-medium px-1.5 cursor-pointer"
              aria-label="Decrease quantity"
            >-</button>
            <span className="text-sm font-semibold text-[#4A2A1C] min-w-[20px] text-center">{isOutOfStock ? 0 : quantity}</span>
            <button
              type="button"
              disabled={isOutOfStock || (typeof product.stock === 'number' && quantity >= product.stock)}
              onClick={() => onQuantityChange(typeof product.stock === 'number' ? Math.min(product.stock, quantity + 1) : quantity + 1)}
              className="text-lg text-[#7A5644] hover:text-[#B05A26] disabled:text-[#C9B3A5] disabled:cursor-not-allowed font-medium px-1.5 cursor-pointer"
              aria-label="Increase quantity"
            >+</button>
          </div>

          <button
            type="button"
            onClick={onAddToCart}
            disabled={isOutOfStock}
            className="flex-1 h-12 bg-[#B05A26] hover:bg-[#8E431A] disabled:bg-[#E6D2C0] disabled:text-[#7A5644] disabled:cursor-not-allowed text-white font-medium text-xs sm:text-sm rounded-[2px] transition-colors flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer shadow-sm px-3 sm:px-4"
          >
            {isOutOfStock ? (
              <span>Sold Out</span>
            ) : isAdded ? (
              <>
                <Check className="w-4 h-4" />
                <span>Added!</span>
              </>
            ) : (
              <span>+ Add to Bag</span>
            )}
          </button>

          <button
            type="button"
            disabled={isWishlistPending}
            onClick={onToggleWishlist}
            aria-label="Wishlist"
            className={`h-12 w-12 border rounded-[2px] flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-60 ${
              isWishlisted
                ? 'border-[#C0392B] bg-[#FDE3E8] text-[#C0392B]'
                : 'border-[#E6D2C0] text-[#7A5644] hover:text-[#B05A26] hover:border-[#B05A26]'
            }`}
          >
            <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-current' : ''}`} />
          </button>
        </div>

        <button
          type="button"
          onClick={onBuyNow}
          disabled={isOutOfStock}
          className="w-full h-12 border border-[#4A2A1C] text-[#4A2A1C] hover:bg-[#FFF6EA] disabled:border-[#E6D2C0] disabled:text-[#C9B3A5] disabled:hover:bg-white disabled:cursor-not-allowed font-medium text-sm rounded-[2px] transition-colors cursor-pointer flex items-center justify-center"
        >
          {isOutOfStock ? 'Sold Out' : 'Buy Now'}
        </button>
      </div>

      <div className="bg-[#FFFBF5] border border-[#F2E4D6] rounded-[2px] p-4 flex flex-col gap-3 mb-8 text-xs text-[#4A2A1C]">
        <div className="flex items-center gap-3">
          <Truck className="w-4 h-4 text-[#B05A26] shrink-0" />
          <span>
            Shipped directly from <strong>Citraland Puncak Tidar, Malang</strong>
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Package className="w-4 h-4 text-[#B05A26] shrink-0" />
          <span>
            Product weight: <strong>± {product.weightInGrams || 300} grams</strong> (secure
            dual-layer bubble wrap)
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Gift className="w-4 h-4 text-[#B05A26] shrink-0" />
          <span>
            Complimentary <strong>gift wrapping &amp; custom greeting card</strong> available at
            checkout
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Store className="w-4 h-4 text-[#B05A26] shrink-0" />
          <span>
            <strong>Store Pick-up (Self Pick-up)</strong> option with zero shipping fee
          </span>
        </div>
      </div>
    </>
  );
}
