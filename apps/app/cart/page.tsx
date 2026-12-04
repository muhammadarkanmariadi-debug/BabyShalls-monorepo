'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Gift, Package } from 'lucide-react';
import toast from 'react-hot-toast';
import { HampersBanner } from '@/components/home/HampersBanner';
import { useCart } from '@/context/CartContext';
import { CartItemRow } from '@/features/cart/components/CartItemRow';
import { CartSummaryCard } from '@/features/cart/components/CartSummaryCard';
import { RemoveCartItemModal } from '@/features/cart/components/RemoveCartItemModal';
import { hasCustomerToken } from '@/lib/auth-storage';

export default function CartPage() {
  const router = useRouter();
  const { items, removeFromCart, updateQuantity, subtotal } = useCart();
  const [deletingProductId, setDeletingProductId] = useState<string | null>(null);

  const itemToDelete = items.find((i) => i.product.id === deletingProductId);

  const handleConfirmDelete = () => {
    if (!deletingProductId) return;
    removeFromCart(deletingProductId);
    setDeletingProductId(null);
    toast.success('Item removed from shopping bag');
  };

  const handleMoveToWishlist = () => {
    if (!deletingProductId) return;
    removeFromCart(deletingProductId);
    setDeletingProductId(null);
    toast.success('Item moved to Wishlist');
  };

  const handleCheckout = () => {
    if (!hasCustomerToken()) {
      router.push('/login?redirect=/checkout');
      return;
    }
    router.push('/checkout');
  };

  const totalCount = items.reduce((acc, i) => acc + i.quantity, 0);

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans">
      <main className="py-6 sm:py-10 flex-1 bg-[#FFFBF5]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
          <div className="flex items-baseline gap-3 mb-6 sm:mb-8 pb-4 border-b border-[#F2E4D6]">
            <h1 className="text-2xl sm:text-3xl font-medium text-[#4A2A1C] tracking-tight">
              Shopping Bag
            </h1>
            <span className="text-sm text-[#7A5644]">
              {totalCount} {totalCount === 1 ? 'item' : 'items'}
            </span>
          </div>

          {items.length > 0 ? (
            <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 items-start">
              <div className="flex-1 w-full bg-white border border-[#F2E4D6] rounded-[2px] p-5 sm:p-7 shadow-xs">
                <div className="flex items-center justify-between pb-3 mb-2 border-b border-[#F2E4D6] text-xs">
                  <span className="font-semibold text-[#4A2A1C]">Items ({totalCount})</span>
                  <span className="inline-flex items-center gap-1.5 text-[#7A5644] bg-[#FFF6EA] px-2.5 py-1 rounded-[2px] font-medium">
                    <Package className="w-3.5 h-3.5 text-[#B05A26]" />
                    <span>Dispatched from Citraland Boutique, Malang</span>
                  </span>
                </div>

                <div className="divide-y divide-[#F2E4D6]">
                  {items.map((item) => (
                    <CartItemRow
                      key={item.product.id}
                      item={item}
                      onUpdateQuantity={updateQuantity}
                      onRequestDelete={setDeletingProductId}
                      onSaveWishlist={() => toast.success('Saved to Wishlist')}
                    />
                  ))}
                </div>

                <div className="mt-6 pt-4 border-t border-[#F2E4D6] flex items-center gap-2.5 text-xs text-[#2A6E37] bg-[#FFFBF5] p-3 rounded-[2px]">
                  <Gift className="w-4 h-4 text-[#B05A26] shrink-0" />
                  <span>
                    <strong>Complimentary Gift Wrapping:</strong> Every purchase of children&apos;s
                    books and educational toys includes free gift wrapping and personalized greeting
                    card at checkout.
                  </span>
                </div>
              </div>

              <CartSummaryCard
                totalCount={totalCount}
                subtotal={subtotal}
                onProceedToCheckout={handleCheckout}
              />
            </div>
          ) : (
            <div className="rounded-[2px] p-10 sm:p-16 text-center max-w-xl mx-auto flex flex-col items-center">
              <div className="relative w-44 h-44 mb-4">
                <Image
                  src="/images/mascot/maskot-keranjang-kosong.png"
                  alt="Empty Cart"
                  fill
                  className="object-contain"
                />
              </div>

              <h2 className="text-xl font-medium text-[#4A2A1C] mb-2 tracking-tight">
                Your shopping bag is empty
              </h2>

              <p className="text-xs sm:text-sm text-[#7A5644] mb-6 leading-relaxed max-w-sm">
                Discover curated picture books, montessori wooden toys, and hamper gifts to
                accompany your little one&apos;s growth.
              </p>

              <Link
                href="/shop"
                className="px-8 py-3 bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold rounded-[2px] transition-colors shadow-sm"
              >
                Start Shopping
              </Link>
            </div>
          )}
        </div>
      </main>

      <RemoveCartItemModal
        productTitle={itemToDelete?.product.title || null}
        onClose={() => setDeletingProductId(null)}
        onMoveToWishlist={handleMoveToWishlist}
        onConfirmDelete={handleConfirmDelete}
      />

      <HampersBanner />
    </div>
  );
}
