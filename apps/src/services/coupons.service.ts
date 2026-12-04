import { apiClient } from '../lib/axios';

export type DiscountType = 'PERCENTAGE' | 'FIXED_AMOUNT' | 'SHIPPING_SUBSIDY';

export interface CouponDto {
  id: string;
  code: string;
  description: string | null;
  discountType: DiscountType;
  discountValue: number;
  maxDiscount: number | null;
  minOrder: number;
  maxUsage: number | null;
  usedCount: number;
  expiresAt: string | null;
  isActive: boolean;
}

export interface ValidateCouponPayload {
  code: string;
  subtotal: number;
  shippingCost?: number;
  items?: Array<{ productId: string; quantity: number }>;
}

export interface ValidateCouponResult {
  valid: boolean;
  coupon: CouponDto;
  discountAmount: number;
  effectiveSubtotal?: number;
  productDiscountWaived?: number;
}

export async function fetchActiveCoupons(): Promise<CouponDto[]> {
  const response = await apiClient.get<{ success: boolean; data: CouponDto[] }>('/coupons/active');
  return response.data.data;
}

export async function validateCoupon(payload: ValidateCouponPayload): Promise<ValidateCouponResult> {
  const response = await apiClient.post<{ success: boolean; data: ValidateCouponResult }>(
    '/coupons/validate',
    payload
  );
  return response.data.data;
}

