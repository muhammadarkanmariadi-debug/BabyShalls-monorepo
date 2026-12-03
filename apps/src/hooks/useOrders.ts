'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { apiClient } from '../lib/axios';

export interface CreateOrderPayload {
  items: Array<{
    productId: string;
    quantity: number;
  }>;
  shippingAddress: {
    recipientName: string;
    phone: string;
    email?: string;
    address: string;
    city: string;
    postalCode?: string;
    destinationId?: string;
    isGift?: boolean;
    giftNote?: string;
    orderNotes?: string;
  };
  destinationId?: string;
  courierCode: string;
  courierService: string;
  shippingCost?: number;
  couponCode?: string | null;
  isGift?: boolean;
  giftNote?: string;
  orderNotes?: string;
}

export interface CreateOrderResult {
  orderId: string;
  orderNumber: string;
  status: 'PENDING_PAYMENT' | 'PAID' | 'PROCESSING' | 'SHIPPED' | 'COMPLETED' | 'CANCELLED';
  totalAmount: number;
  discountAmount: number;
  shippingCost: number;
  grandTotal: number;
  snapToken: string | null;
  redirectUrl: string | null;
  paymentExpiresAt?: string;
}

export interface OrderDetailItem {
  id: string;
  productId: string;
  price: number;
  quantity: number;
  product?: {
    id: string;
    name: string;
    slug: string;
    images: unknown;
  };
}

export interface OrderDetailResult {
  id: string;
  orderNumber: string;
  totalAmount: number;
  discountAmount: number;
  couponCode: string | null;
  shippingCost: number;
  grandTotal: number;
  status: 'PENDING_PAYMENT' | 'PAID' | 'PROCESSING' | 'SHIPPED' | 'COMPLETED' | 'CANCELLED';
  snapToken: string | null;
  paymentMethod: string | null;
  paidAt: string | null;
  courierCode: string | null;
  courierService: string | null;
  waybillNumber: string | null;
  paymentExpiresAt?: string;
  shippingAddress: {
    recipientName?: string;
    phone?: string;
    email?: string;
    address?: string;
    city?: string;
    postalCode?: string;
    destinationId?: string;
    isGift?: boolean;
    giftNote?: string;
    orderNotes?: string;
  };
  items: OrderDetailItem[];
  createdAt: string;
}

export function useCreateOrder() {
  return useMutation<CreateOrderResult, unknown, CreateOrderPayload & { idempotencyKey?: string }>({
    mutationFn: async ({ idempotencyKey, ...payload }) => {
      const response = await apiClient.post<{ success: boolean; data: CreateOrderResult }>(
        '/orders',
        payload,
        idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : undefined
      );
      return response.data.data;
    },
  });
}

export function useOrderDetail(orderNumber: string, enabled: boolean, shouldPoll = false) {
  return useQuery<OrderDetailResult>({
    queryKey: ['order-detail', orderNumber],
    enabled: Boolean(orderNumber) && enabled,
    refetchInterval: shouldPoll ? 3000 : false,
    queryFn: async () => {
      const response = await apiClient.get<{ success: boolean; data: OrderDetailResult }>(
        `/orders/${encodeURIComponent(orderNumber)}`
      );
      return response.data.data;
    },
  });
}
