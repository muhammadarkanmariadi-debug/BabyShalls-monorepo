import { apiClient } from '../../lib/axios';
import type { CouponDto, DiscountType } from '../coupons.service';

export interface CreateCouponPayload {
  code: string;
  description?: string | null;
  discountType: DiscountType;
  discountValue: number;
  maxDiscount?: number | null;
  minOrder?: number;
  maxUsage?: number | null;
  expiresAt?: string | null;
  isActive?: boolean;
  broadcastEmail?: boolean;
}

export interface UpdateCouponPayload {
  id: string;
  data: Partial<CreateCouponPayload>;
}

export async function fetchAdminCoupons(): Promise<CouponDto[]> {
  const response = await apiClient.get<{ success: boolean; data: CouponDto[] }>('/admin/coupons');
  return response.data.data;
}

export async function createAdminCoupon(payload: CreateCouponPayload): Promise<CouponDto> {
  const response = await apiClient.post<{ success: boolean; data: CouponDto }>(
    '/admin/coupons',
    payload
  );
  return response.data.data;
}

export async function updateAdminCoupon(
  id: string,
  data: Partial<CreateCouponPayload>
): Promise<CouponDto> {
  const response = await apiClient.patch<{ success: boolean; data: CouponDto }>(
    `/admin/coupons/${id}`,
    data
  );
  return response.data.data;
}

export async function deleteAdminCoupon(id: string): Promise<{ id: string }> {
  const response = await apiClient.delete<{ success: boolean; data: { id: string } }>(
    `/admin/coupons/${id}`
  );
  return response.data.data;
}

