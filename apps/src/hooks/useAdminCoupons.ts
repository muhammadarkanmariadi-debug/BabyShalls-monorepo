'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../lib/query-keys';
import { type CouponDto } from './useCoupons';
import {
  type CreateCouponPayload,
  type UpdateCouponPayload,
  fetchAdminCoupons,
  createAdminCoupon,
  updateAdminCoupon,
  deleteAdminCoupon,
} from '../services/admin/coupons.service';

export type { CreateCouponPayload, UpdateCouponPayload };

export function useAdminCoupons(enabled: boolean) {
  return useQuery<CouponDto[]>({
    queryKey: queryKeys.admin.coupons,
    enabled,
    queryFn: fetchAdminCoupons,
  });
}

export function useCreateCoupon() {
  const queryClient = useQueryClient();
  return useMutation<CouponDto, unknown, CreateCouponPayload>({
    mutationFn: createAdminCoupon,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.coupons });
      void queryClient.invalidateQueries({ queryKey: queryKeys.coupons.active });
    },
  });
}

export function useUpdateCoupon() {
  const queryClient = useQueryClient();
  return useMutation<CouponDto, unknown, UpdateCouponPayload>({
    mutationFn: ({ id, data }) => updateAdminCoupon(id, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.coupons });
      void queryClient.invalidateQueries({ queryKey: queryKeys.coupons.active });
    },
  });
}

export function useDeleteCoupon() {
  const queryClient = useQueryClient();
  return useMutation<{ id: string }, unknown, string>({
    mutationFn: deleteAdminCoupon,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.coupons });
      void queryClient.invalidateQueries({ queryKey: queryKeys.coupons.active });
    },
  });
}
