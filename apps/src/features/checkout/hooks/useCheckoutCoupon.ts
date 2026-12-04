'use client';

import { useEffect, useMemo, useState } from 'react';
import type { CartItem } from '@/types';
import { useCouponValidationQuery, useValidateCoupon } from '@/hooks/useCoupons';
import { extractApiError } from '@/lib/axios';
import { formatIDR } from '@/lib/utils';

export function useCheckoutCoupon({
  items,
  subtotal,
  normalSubtotal,
  shippingFee,
}: {
  items: CartItem[];
  subtotal: number;
  normalSubtotal: number;
  shippingFee: number;
}) {
  const validateCouponMutation = useValidateCoupon();

  const [couponInput, setCouponInput] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [couponEffectiveSubtotal, setCouponEffectiveSubtotal] = useState<number | null>(null);
  const [productDiscountWaived, setProductDiscountWaived] = useState(0);
  const [couponStatusMsg, setCouponStatusMsg] = useState('');
  const [couponErrorMsg, setCouponErrorMsg] = useState('');

  const couponValidationPayload = useMemo(
    () =>
      appliedCouponCode
        ? {
            code: appliedCouponCode,
            subtotal: normalSubtotal,
            shippingCost: shippingFee,
            items: items.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
          }
        : null,
    [appliedCouponCode, normalSubtotal, shippingFee, items]
  );

  const couponRevalidationQuery = useCouponValidationQuery(
    couponValidationPayload,
    Boolean(appliedCouponCode)
  );

  useEffect(() => {
    if (!appliedCouponCode) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      if (couponRevalidationQuery.data) {
        const result = couponRevalidationQuery.data;
        setDiscountAmount(result.discountAmount);
        setCouponEffectiveSubtotal(
          typeof result.effectiveSubtotal === 'number' ? result.effectiveSubtotal : normalSubtotal
        );
        setProductDiscountWaived(
          typeof result.productDiscountWaived === 'number'
            ? result.productDiscountWaived
            : Math.max(0, normalSubtotal - subtotal)
        );
        setCouponStatusMsg(
          `Coupon ${result.coupon.code} applied (-${formatIDR(result.discountAmount)}).`
        );
        setCouponErrorMsg('');
      } else if (couponRevalidationQuery.isError) {
        setAppliedCouponCode(null);
        setDiscountAmount(0);
        setCouponEffectiveSubtotal(null);
        setProductDiscountWaived(0);
        setCouponStatusMsg('');
        setCouponErrorMsg(
          extractApiError(couponRevalidationQuery.error, 'Coupon is no longer valid for this order.')
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, [
    appliedCouponCode,
    couponRevalidationQuery.data,
    couponRevalidationQuery.isError,
    couponRevalidationQuery.error,
    normalSubtotal,
    subtotal,
  ]);

  const handleApplyCoupon = async () => {
    setCouponErrorMsg('');
    setCouponStatusMsg('');
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setCouponErrorMsg('Please enter a coupon code.');
      return;
    }
    try {
      const res = await validateCouponMutation.mutateAsync({
        code,
        subtotal: normalSubtotal,
        shippingCost: shippingFee,
        items: items.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
      });
      setAppliedCouponCode(res.coupon.code);
      setDiscountAmount(res.discountAmount);
      setCouponEffectiveSubtotal(
        typeof res.effectiveSubtotal === 'number' ? res.effectiveSubtotal : normalSubtotal
      );
      setProductDiscountWaived(
        typeof res.productDiscountWaived === 'number'
          ? res.productDiscountWaived
          : Math.max(0, normalSubtotal - subtotal)
      );
      setCouponStatusMsg(`Coupon ${res.coupon.code} applied (-${formatIDR(res.discountAmount)}).`);
    } catch (err: unknown) {
      setAppliedCouponCode(null);
      setDiscountAmount(0);
      setCouponEffectiveSubtotal(null);
      setProductDiscountWaived(0);
      setCouponErrorMsg(extractApiError(err, 'Invalid coupon code.'));
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCouponCode(null);
    setDiscountAmount(0);
    setCouponEffectiveSubtotal(null);
    setProductDiscountWaived(0);
    setCouponStatusMsg('');
    setCouponErrorMsg('');
    setCouponInput('');
  };

  const effectiveSubtotal = appliedCouponCode
    ? (couponEffectiveSubtotal ?? normalSubtotal)
    : subtotal;

  return {
    couponInput,
    setCouponInput,
    appliedCouponCode,
    discountAmount,
    productDiscountWaived: appliedCouponCode ? productDiscountWaived : 0,
    couponStatusMsg,
    couponErrorMsg,
    effectiveSubtotal,
    isCouponPending: validateCouponMutation.isPending,
    handleApplyCoupon,
    handleRemoveCoupon,
  };
}

