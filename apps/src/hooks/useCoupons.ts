'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryKeys } from '../lib/query-keys';
import {
  type DiscountType,
  type CouponDto,
  type ValidateCouponPayload,
  type ValidateCouponResult,
  fetchActiveCoupons,
  validateCoupon,
} from '../services/coupons.service';

export type { DiscountType, CouponDto, ValidateCouponPayload, ValidateCouponResult };

export const CLAIMED_VOUCHERS_STORAGE_KEY = 'babyshalls_claimed_vouchers_v1';
const VOUCHERS_CHANGED_EVENT = 'babyshalls-vouchers-changed';

export function useClaimedVouchers() {
  const [claimedCodes, setClaimedCodes] = useState<string[]>([]);
  const isHydratedRef = useRef(false);

  const readFromStorage = useCallback(() => {
    try {
      const saved = localStorage.getItem(CLAIMED_VOUCHERS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setClaimedCodes(parsed.map((c) => String(c).toUpperCase()));
          return;
        }
      }
      setClaimedCodes([]);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      readFromStorage();
      isHydratedRef.current = true;
    });
    const onSync = () => readFromStorage();
    window.addEventListener('storage', onSync);
    window.addEventListener(VOUCHERS_CHANGED_EVENT, onSync);
    return () => {
      cancelled = true;
      window.removeEventListener('storage', onSync);
      window.removeEventListener(VOUCHERS_CHANGED_EVENT, onSync);
    };
  }, [readFromStorage]);

  const claimVoucher = useCallback((code: string) => {
    const normalized = code.trim().toUpperCase();
    if (!normalized) return;
    setClaimedCodes((prev) => {
      if (prev.includes(normalized)) return prev;
      const next = [...prev, normalized];
      if (isHydratedRef.current) {
        try {
          localStorage.setItem(CLAIMED_VOUCHERS_STORAGE_KEY, JSON.stringify(next));
          window.dispatchEvent(new Event(VOUCHERS_CHANGED_EVENT));
        } catch {
          // ignore
        }
      }
      return next;
    });
  }, []);

  const isClaimed = useCallback(
    (code: string) => claimedCodes.includes(code.trim().toUpperCase()),
    [claimedCodes]
  );

  return { claimedCodes, claimVoucher, isClaimed };
}

export function useActiveCoupons() {
  return useQuery<CouponDto[]>({
    queryKey: queryKeys.coupons.active,
    queryFn: fetchActiveCoupons,
  });
}

export function useValidateCoupon() {
  return useMutation<ValidateCouponResult, unknown, ValidateCouponPayload>({
    mutationFn: validateCoupon,
  });
}

export function useCouponValidationQuery(
  payload: ValidateCouponPayload | null,
  enabled: boolean
) {
  const itemsKey = payload?.items
    ? payload.items.map((item) => `${item.productId}:${item.quantity}`).join(',')
    : '';

  return useQuery<ValidateCouponResult>({
    queryKey: queryKeys.coupons.validate({
      code: payload?.code ?? '',
      subtotal: payload?.subtotal ?? 0,
      shippingCost: payload?.shippingCost ?? 0,
      itemsKey,
    }),
    enabled: Boolean(enabled && payload?.code),
    retry: false,
    staleTime: 10_000,
    queryFn: () => {
      if (!payload) {
        throw new Error('Missing coupon validation payload');
      }
      return validateCoupon(payload);
    },
  });
}
