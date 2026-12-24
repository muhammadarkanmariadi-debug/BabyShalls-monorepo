'use client';

import { useRef, useState } from 'react';
import type React from 'react';
import { useRouter } from 'next/navigation';
import type { CartItem } from '@/types';
import type { RegionOption } from '@/hooks/useShipping';
import { useCreateOrder, type CreateOrderPayload } from '@/hooks/useOrders';
import { extractApiError } from '@/lib/axios';
import { launchPayment } from '@/lib/payment-launcher';
import {
  CHECKOUT_IDEM_STORAGE_KEY,
  canonicalFingerprint,
  clearScopedIdempotencyKey,
  getOrCreateScopedIdempotencyKey,
  rotateScopedIdempotencyKey,
} from '@/lib/idempotency';
import type { CheckoutCourierOption } from './useCheckoutAddress';

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractErrorMeta(err: unknown): { status?: number; code?: string; message: string } {
  const anyErr = err as {
    response?: { status?: number; data?: { code?: string; error?: string; message?: string } };
  };
  return {
    status: anyErr?.response?.status,
    code: anyErr?.response?.data?.code,
    message: extractApiError(err, 'Failed to create order. Please check your details.'),
  };
}

interface UseCheckoutSubmitParams {
  isAuthChecked: boolean;
  items: CartItem[];
  isRatesLoading: boolean;
  recipientName: string;
  recipientPhone: string;
  recipientEmail: string;
  addressLine: string;
  city: string;
  postalCode: string;
  selectedRegion: RegionOption | null;
  currentCourier: CheckoutCourierOption;
  shippingFee: number;
  appliedCouponCode: string | null;
  isGift: boolean;
  giftNote: string;
  orderNotes: string;
  clearCart: () => void;
}

export function useCheckoutSubmit(params: UseCheckoutSubmitParams) {
  const router = useRouter();
  const createOrderMutation = useCreateOrder();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const submitLockRef = useRef(false);

  const handlePayOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!params.isAuthChecked || submitLockRef.current || isSubmitting || createOrderMutation.isPending) {
      return;
    }
    setErrorMsg('');

    if (params.items.length === 0) {
      setErrorMsg('Your shopping bag is empty.');
      return;
    }
    if (params.isRatesLoading) {
      setErrorMsg('Please wait while we finish calculating shipping rates.');
      return;
    }
    if (!params.recipientName.trim() || !params.recipientPhone.trim()) {
      setErrorMsg('Please complete recipient name and WhatsApp phone number.');
      return;
    }
    if (!/^[+\d][\d\s-]{7,19}$/.test(params.recipientPhone.trim())) {
      setErrorMsg('Please provide a valid WhatsApp phone number (digits only, 8–20 characters).');
      return;
    }
    if (params.currentCourier.courierCode !== 'pickup') {
      if (params.addressLine.trim().length < 5) {
        setErrorMsg('Please provide a complete shipping address (at least 5 characters).');
        return;
      }
      if (!params.selectedRegion?.rajaongkirId) {
        setErrorMsg('Please select a shipping destination district from the dropdown.');
        return;
      }
    }

    submitLockRef.current = true;
    setIsSubmitting(true);

    try {
      const deliveryAddress =
        params.currentCourier.courierCode === 'pickup'
          ? 'BabyShalls Boutique Citraland Puncak Tidar Blok HH-26 Malang'
          : `${params.addressLine.trim()}, ${params.city.trim()} ${params.postalCode.trim()}`.trim();

      const destinationId =
        params.currentCourier.courierCode === 'pickup'
          ? undefined
          : params.selectedRegion?.rajaongkirId || undefined;

      const orderPayload: CreateOrderPayload = {
        items: params.items.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
        shippingAddress: {
          recipientName: params.recipientName.trim(),
          phone: params.recipientPhone.trim(),
          email: params.recipientEmail.trim() || undefined,
          address: deliveryAddress,
          city: params.city.trim() || 'Kota Malang',
          postalCode: params.postalCode.trim() || undefined,
          destinationId,
          isGift: params.isGift,
          giftNote: params.isGift && params.giftNote.trim() ? params.giftNote.trim() : undefined,
          orderNotes: params.orderNotes.trim() || undefined,
        },
        destinationId,
        courierCode: params.currentCourier.courierCode,
        courierService: params.currentCourier.courierService,
        shippingCost: params.shippingFee,
        couponCode: params.appliedCouponCode,
        isGift: params.isGift,
        giftNote: params.isGift && params.giftNote.trim() ? params.giftNote.trim() : undefined,
        orderNotes: params.orderNotes.trim() || undefined,
      };

      const fingerprint = canonicalFingerprint(orderPayload);
      let idempotencyKey = getOrCreateScopedIdempotencyKey(
        CHECKOUT_IDEM_STORAGE_KEY,
        'order',
        fingerprint
      );

      let created: Awaited<ReturnType<typeof createOrderMutation.mutateAsync>> | null = null;
      const retryDelays = [1200, 2500];

      for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
        try {
          created = await createOrderMutation.mutateAsync({ ...orderPayload, idempotencyKey });
          break;
        } catch (err: unknown) {
          const meta = extractErrorMeta(err);
          if (meta.status === 409 && meta.code === 'IDEMPOTENCY_IN_PROGRESS' && attempt < retryDelays.length) {
            await sleep(retryDelays[attempt]);
            continue;
          }
          if (meta.status === 422 && meta.code === 'IDEMPOTENCY_CONFLICT') {
            idempotencyKey = rotateScopedIdempotencyKey(
              CHECKOUT_IDEM_STORAGE_KEY,
              'order',
              fingerprint
            );
          }
          throw err;
        }
      }

      if (!created) {
        throw new Error('Failed to create order. Please try again.');
      }

      clearScopedIdempotencyKey(CHECKOUT_IDEM_STORAGE_KEY);
      const isAlreadyPaid = created.grandTotal === 0 || created.status === 'PAID';
      const hasPromoApplied = Boolean(params.appliedCouponCode);

      if (typeof window !== 'undefined') {
        try {
          const snapshotOrder = {
            orderId: created.orderNumber,
            customerName: params.recipientName.trim(),
            customerPhone: params.recipientPhone.trim(),
            customerEmail: params.recipientEmail.trim(),
            deliveryMethod: params.currentCourier.name,
            deliveryAddress,
            paymentMethod:
              created.grandTotal === 0
                ? 'Free Promo'
                : created.paymentGateway === 'ipaymu'
                  ? 'iPaymu'
                  : 'Midtrans Snap',
            status: isAlreadyPaid ? 'PAID' : 'PENDING',
            courier: params.currentCourier.name,
            items: params.items.map((i) => {
              const unitPrice =
                hasPromoApplied &&
                i.product.originalPrice &&
                i.product.originalPrice > i.product.price
                  ? i.product.originalPrice
                  : i.product.price;
              return {
                productId: i.product.id,
                title: i.product.title,
                price: unitPrice,
                quantity: i.quantity,
                coverImage: i.product.coverImage,
              };
            }),
            subtotal: created.totalAmount,
            shippingFee: created.shippingCost,
            discountAmount: created.discountAmount,
            totalAmount: created.grandTotal,
            createdAt: new Date().toISOString(),
          };
          const existing = localStorage.getItem('babyshalls_orders');
          const parsed = existing ? JSON.parse(existing) : [];
          parsed.unshift(snapshotOrder);
          localStorage.setItem('babyshalls_orders', JSON.stringify(parsed));
        } catch {
          // ignore local snapshot write error
        }
      }

      params.clearCart();

      if (isAlreadyPaid) {
        router.push(`/order-success/${encodeURIComponent(created.orderNumber)}?status=paid`);
        return;
      }

      const payMode = launchPayment({
        gateway: created.paymentGateway,
        snapToken: created.snapToken,
        redirectUrl: created.redirectUrl,
        callbacks: {
          onSuccess: () => router.push(`/order-success/${encodeURIComponent(created!.orderNumber)}?status=paid`),
          onPending: () => router.push(`/order-success/${encodeURIComponent(created!.orderNumber)}?status=pending`),
          onClose: () => router.push(`/order-success/${encodeURIComponent(created!.orderNumber)}?status=pending`),
          onError: () => {
            setErrorMsg(
              'Payment processing failed. Your order has been saved as PENDING in Order History.'
            );
          },
        },
      });

      if (payMode === 'redirect' && created.paymentGateway === 'ipaymu') {
        return;
      }

      if (payMode === 'redirect' || payMode === 'unavailable') {
        router.push(`/order-success/${encodeURIComponent(created.orderNumber)}?status=pending`);
      }
    } catch (err: unknown) {
      setErrorMsg(extractErrorMeta(err).message);
    } finally {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  return {
    isSubmitting: isSubmitting || createOrderMutation.isPending,
    errorMsg,
    handlePayOrder,
  };
}

