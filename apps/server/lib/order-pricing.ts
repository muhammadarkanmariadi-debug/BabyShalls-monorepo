import { DiscountType } from '@/server/generated/prisma/client';

/**
 * Resolves the authoritative unit price for a product.
 * Business rule: Product-level sale discounts (originalPrice -> price) do not stack
 * with promo/coupon codes. When a promo code is applied, eligible discounted items
 * revert to their regular pre-discount price (originalPrice).
 */
export function resolveEffectiveUnitPrice(
  product: {
    price: number | unknown;
    originalPrice?: number | unknown | null;
  },
  hasPromoCode: boolean
): number {
  const salePrice = Number(product.price);
  const origPrice =
    product.originalPrice !== null && product.originalPrice !== undefined
      ? Number(product.originalPrice)
      : null;

  if (hasPromoCode && origPrice !== null && Number.isFinite(origPrice) && origPrice > salePrice) {
    return origPrice;
  }

  return salePrice;
}

export function calculateCouponDiscount(params: {
  discountType: DiscountType;
  discountValue: number;
  maxDiscount: number | null;
  subtotal: number;
  shippingCost: number;
}): number {
  const { discountType, discountValue, maxDiscount, subtotal, shippingCost } = params;

  if (discountType === DiscountType.PERCENTAGE) {
    const raw = Math.round((subtotal * discountValue) / 100);
    const capped = maxDiscount !== null ? Math.min(raw, maxDiscount) : raw;
    return Math.min(capped, subtotal);
  }

  if (discountType === DiscountType.SHIPPING_SUBSIDY) {
    return Math.min(discountValue, shippingCost);
  }

  return Math.min(discountValue, subtotal);
}

