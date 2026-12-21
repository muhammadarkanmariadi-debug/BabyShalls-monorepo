'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { X } from 'lucide-react';
import { CartItem } from '@/types';
import { formatIDR } from '@/lib/utils';

interface CheckoutSummaryCardProps {
  items: CartItem[];
  couponInput: string;
  onCouponInputChange: (val: string) => void;
  onApplyCoupon: () => void;
  onRemoveCoupon?: () => void;
  isCouponPending: boolean;
  couponStatusMsg: string;
  couponErrorMsg: string;
  subtotal: number;
  productDiscountWaived?: number;
  courierName: string;
  shippingFee: number;
  discountAmount: number;
  appliedCouponCode: string | null;
  isGift: boolean;
  calculatedGrandTotal: number;
  isRatesLoading?: boolean;
  isSubmitting: boolean;
  onPayOrder: (e: React.FormEvent) => void;
}

export const CheckoutSummaryCard: React.FC<CheckoutSummaryCardProps> = ({
  items,
  couponInput,
  onCouponInputChange,
  onApplyCoupon,
  onRemoveCoupon,
  isCouponPending,
  couponStatusMsg,
  couponErrorMsg,
  subtotal,
  productDiscountWaived = 0,
  courierName,
  shippingFee,
  discountAmount,
  appliedCouponCode,
  isGift,
  calculatedGrandTotal,
  isRatesLoading = false,
  isSubmitting,
  onPayOrder,
}) => {
  return (
    <aside className="w-full lg:w-[400px] shrink-0 sticky top-24">
      <div className="bg-white p-6 sm:p-7 border border-[#F2E4D6] rounded-[2px] flex flex-col gap-5">
        <h3 className="text-lg font-medium text-[#4A2A1C]">
          Order Summary
        </h3>

        {/* Items Mini-list */}
        <div className="flex flex-col gap-3.5 max-h-72 overflow-y-auto pr-1">
          {items.length > 0 ? (
            items.map((item) => {
              const displayUnitPrice =
                appliedCouponCode &&
                item.product.originalPrice &&
                item.product.originalPrice > item.product.price
                  ? item.product.originalPrice
                  : item.product.price;

              return (
                <div key={item.product.id} className="flex items-center gap-3">
                  <div className="relative w-14 h-14 bg-[#F0F0F0] rounded-[2px] overflow-hidden shrink-0">
                    <Image
                      src={item.product.coverImage || item.product.images?.[0] || '/images/prod-boardbook.jpg'}
                      alt={item.product.title}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-medium text-[#4A2A1C] truncate">
                      {item.product.title}
                    </h4>
                    <span className="text-[11px] text-[#7A5644] block">
                      {item.quantity} × {formatIDR(displayUnitPrice)}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-[#4A2A1C] shrink-0">
                    {formatIDR(displayUnitPrice * item.quantity)}
                  </span>
                </div>
              );
            })
          ) : (
            <div className="py-4 text-center space-y-2.5 bg-[#FFFBF5] rounded-[2px] p-3 border border-[#F2E4D6]">
              <p className="text-xs text-[#7A5644]">Your shopping bag is empty.</p>
              <Link
                href="/shop"
                className="block w-full py-2 bg-[#FFF6EA] hover:bg-[#FBE6D8] border border-[#B05A26] text-[#B05A26] text-xs font-semibold rounded-[2px] transition-colors"
              >
                Browse Catalog
              </Link>
            </div>
          )}
        </div>

        {/* Coupon Code Input */}
        <div className="border-t border-[#F2E4D6] pt-4">
          <label className="block text-xs font-semibold text-[#4A2A1C] mb-1.5">
            Coupon / Voucher Code
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={couponInput}
              onChange={(e) => onCouponInputChange(e.target.value.toUpperCase())}
              placeholder="e.g. SAVE10"
              className="flex-1 text-xs px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] uppercase focus:outline-none focus:border-[#B05A26]"
            />
            <button
              type="button"
              onClick={onApplyCoupon}
              disabled={isCouponPending || isSubmitting}
              className="px-3.5 py-2 bg-[#FFF6EA] border border-[#B05A26] text-[#B05A26] hover:bg-[#B05A26] hover:text-white text-xs font-semibold rounded-[2px] transition-colors cursor-pointer disabled:opacity-50"
            >
              {isCouponPending ? '...' : 'Apply'}
            </button>
          </div>
          {appliedCouponCode && (
            <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-[#2A6E37]">
              <span>{couponStatusMsg || `Coupon ${appliedCouponCode} applied.`}</span>
              {onRemoveCoupon && (
                <button
                  type="button"
                  onClick={onRemoveCoupon}
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-0.5 text-[#C0392B] hover:underline font-medium shrink-0 cursor-pointer disabled:opacity-50"
                  aria-label="Remove coupon"
                >
                  <X className="w-3 h-3" />
                  <span>Remove</span>
                </button>
              )}
            </div>
          )}
          {!appliedCouponCode && couponStatusMsg && (
            <p className="text-[11px] text-[#2A6E37] mt-1">{couponStatusMsg}</p>
          )}
          {couponErrorMsg && (
            <p className="text-[11px] text-[#C0392B] mt-1">{couponErrorMsg}</p>
          )}
          {appliedCouponCode && productDiscountWaived > 0 && (
            <div className="mt-2 px-3 py-2 bg-[#FFF1C7] border border-[#F7C94B] rounded-[2px] text-[11px] text-[#8A5A00] leading-relaxed">
              Product discounts do not apply when a promo code is used. Items are calculated at regular price.
            </div>
          )}
        </div>

        {/* Price Breakdown */}
        <div className="border-t border-[#F2E4D6] pt-4 flex flex-col gap-2.5 text-xs">
          <div className="flex items-center justify-between text-[#7A5644]">
            <span>Product Subtotal</span>
            <span className="font-medium text-[#4A2A1C]">{formatIDR(subtotal)}</span>
          </div>

          <div className="flex items-center justify-between text-[#7A5644]">
            <span>Shipping Fee ({courierName})</span>
            <span className="font-medium text-[#4A2A1C]">
              {shippingFee === 0 ? 'FREE' : formatIDR(shippingFee)}
            </span>
          </div>

          {discountAmount > 0 && (
            <div className="flex items-center justify-between text-[#2A6E37]">
              <span>Coupon Discount ({appliedCouponCode})</span>
              <span className="font-semibold">-{formatIDR(discountAmount)}</span>
            </div>
          )}

          <div className="flex items-center justify-between text-[#7A5644]">
            <span>Gift Wrapping &amp; Card</span>
            <span className="font-medium text-[#2A6E37]">
              {isGift ? 'FREE (Promo)' : '-'}
            </span>
          </div>
        </div>

        {/* Total */}
        <div className="border-t border-[#F2E4D6] pt-4 flex items-center justify-between">
          <span className="text-sm font-semibold text-[#4A2A1C]">Total Due</span>
          <span className="text-xl font-bold text-[#B05A26]">
            {formatIDR(calculatedGrandTotal)}
          </span>
        </div>

        {/* Submit Button */}
        <button
          type="button"
          onClick={onPayOrder}
          disabled={isSubmitting || items.length === 0 || isRatesLoading}
          className="w-full py-3.5 bg-[#B05A26] hover:bg-[#8E431A] disabled:bg-gray-300 text-white font-semibold text-sm rounded-[2px] transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm disabled:cursor-not-allowed"
        >
          {isRatesLoading ? (
            <span>Calculating Shipping...</span>
          ) : isSubmitting ? (
            <span>Processing Order...</span>
          ) : (
            <span>Pay Now ({formatIDR(calculatedGrandTotal)})</span>
          )}
        </button>

        <p className="text-[11px] text-[#7A5644] text-center leading-relaxed">
          By clicking &quot;Pay Now&quot;, you agree to BabyShalls&apos;{' '}
          <Link
            href="/terms-and-policy"
            className="font-medium text-[#B05A26] hover:text-[#8E431A] underline underline-offset-2 transition-colors"
          >
            Terms &amp; Policy
          </Link>{' '}
          and{' '}
          <Link
            href="/refund-policy"
            className="font-medium text-[#B05A26] hover:text-[#8E431A] underline underline-offset-2 transition-colors"
          >
            Refund Policy
          </Link>
          .
        </p>
      </div>
    </aside>
  );
};
