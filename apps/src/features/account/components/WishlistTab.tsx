'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Heart, ShoppingBag, Trash2, Loader2 } from 'lucide-react';
import { WireProductCard } from '@/components/common/WireProductCard';
import { useCart } from '@/context/CartContext';
import { useUpdateAccountWishlist } from '@/hooks/useAccount';
import type { Product } from '@/types';
import type { ToastState } from './ToastNotification';

interface WishlistTabProps {
  wishlistIds: string[];
  isLoading: boolean;
  storefrontProducts: Product[];
  onToast: (toast: ToastState) => void;
}

export const WishlistTab: React.FC<WishlistTabProps> = ({
  wishlistIds,
  isLoading,
  storefrontProducts,
  onToast,
}) => {
  const { addToCart } = useCart();
  const updateWishlistMutation = useUpdateAccountWishlist();
  const [removingId, setRemovingId] = useState<string | null>(null);

  const wishlistProducts = useMemo(() => {
    if (!wishlistIds.length || !storefrontProducts.length) return [];
    const idSet = new Set(wishlistIds);
    return storefrontProducts.filter(
      (p) => idSet.has(p.id) || (p.slug ? idSet.has(p.slug) : false)
    );
  }, [wishlistIds, storefrontProducts]);

  const handleRemove = async (product: Product) => {
    setRemovingId(product.id);
    const nextIds = wishlistIds.filter(
      (id) => id !== product.id && id !== product.slug
    );
    try {
      await updateWishlistMutation.mutateAsync(nextIds);
      onToast({
        type: 'success',
        message: `"${product.title}" removed from your wishlist.`,
      });
    } catch {
      onToast({
        type: 'error',
        message: 'Failed to remove item from wishlist.',
      });
    } finally {
      setRemovingId(null);
    }
  };

  const handleMoveToBag = (product: Product) => {
    const isOutOfStock =
      product.stock !== undefined ? product.stock <= 0 : product.inStock === false;
    if (isOutOfStock) {
      onToast({
        type: 'info',
        message: `"${product.title}" is currently out of stock.`,
      });
      return;
    }
    addToCart(product, 1);
    onToast({
      type: 'success',
      message: `"${product.title}" added to your shopping bag!`,
    });
  };

  return (
    <div className="bg-white border border-[#F2E4D6] rounded-md shadow-xs overflow-hidden">
      {/* Header */}
      <div className="px-6 py-5 border-b border-[#F2E4D6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-lg font-bold text-[#4A2A1C]">
            My Wishlist ({wishlistProducts.length})
          </h1>
          <p className="text-xs text-[#7A5644] mt-0.5">
            Your saved curated books, wooden toys, and gift ideas
          </p>
        </div>

        <Link
          href="/shop"
          className="text-xs font-semibold text-[#B05A26] hover:underline self-start sm:self-auto"
        >
          Explore Catalog →
        </Link>
      </div>

      {/* Body */}
      <div className="p-6">
        {isLoading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-[#7A5644]">
            <Loader2 className="w-6 h-6 text-[#B05A26] animate-spin" />
            <span>Loading your saved favorites...</span>
          </div>
        ) : wishlistProducts.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-5 sm:gap-6">
            {wishlistProducts.map((product) => {
              const isRemoving = removingId === product.id;
              const isOutOfStock =
                product.stock !== undefined
                  ? product.stock <= 0
                  : product.inStock === false;

              return (
                <div
                  key={product.id}
                  className="flex flex-col border border-[#F2E4D6] rounded-md p-3 bg-[#FFFBF5]"
                >
                  <WireProductCard product={product} />

                  <div className="mt-3 pt-2.5 border-t border-[#F2E4D6] flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isOutOfStock}
                      onClick={() => handleMoveToBag(product)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 bg-[#B05A26] hover:bg-[#8E431A] disabled:bg-[#E6D2C0] text-white text-[11px] font-semibold rounded-md transition-colors cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>{isOutOfStock ? 'Sold Out' : 'Add to Bag'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isRemoving}
                      onClick={() => handleRemove(product)}
                      aria-label={`Remove ${product.title} from wishlist`}
                      title="Remove from wishlist"
                      className="p-2 border border-[#E6D2C0] bg-white hover:border-[#F5C2B8] hover:bg-[#FDF0ED] text-[#7A5644] hover:text-[#C0392B] rounded-md transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {isRemoving ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-12 text-center">
            <div className="w-12 h-12 rounded-full bg-[#FDE3E8] text-[#B83246] flex items-center justify-center mx-auto mb-3">
              <Heart className="w-5 h-5" />
            </div>
            <h3 className="font-heading text-sm font-bold text-[#4A2A1C] mb-1">
              Your Wishlist Is Empty
            </h3>
            <p className="text-xs text-[#7A5644] mb-4 max-w-sm mx-auto">
              Save your favorite books and wooden toys while browsing so you can find them easily later.
            </p>
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold rounded-md transition-colors"
            >
              <span>Explore Books &amp; Toys</span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};
