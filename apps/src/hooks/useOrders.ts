'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../lib/query-keys';
import {
  type BankRefundInfo,
  type CreateOrderPayload,
  type CreateOrderResult,
  type OrderDetailItem,
  type OrderDetailResult,
  type OrderResolutionRecord,
  cancelCustomerOrder,
  confirmCustomerOrderDelivery,
  createCustomerRefundRequest,
  createOrder,
  fetchOrderDetail,
  submitCustomerReturnWaybill,
} from '../services/orders.service';

export type {
  BankRefundInfo,
  CreateOrderPayload,
  CreateOrderResult,
  OrderDetailItem,
  OrderDetailResult,
  OrderResolutionRecord,
};

export function useCreateOrder() {
  const queryClient = useQueryClient();
  return useMutation<CreateOrderResult, unknown, CreateOrderPayload & { idempotencyKey?: string }>({
    mutationFn: ({ idempotencyKey, ...payload }) => createOrder(payload, idempotencyKey),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.account.orders });
      void queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.products.storefront });
    },
  });
}

export function useOrderDetail(orderNumber: string, enabled: boolean, shouldPoll = false) {
  return useQuery<OrderDetailResult>({
    queryKey: queryKeys.orders.detail(orderNumber),
    enabled: Boolean(orderNumber) && enabled,
    retry: (failureCount, err) => {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 401 || status === 403 || status === 404) return false;
      return failureCount < 2;
    },
    refetchInterval: (query) =>
      shouldPoll && query.state.data?.status === 'PENDING_PAYMENT' ? 3000 : false,
    queryFn: () => fetchOrderDetail(orderNumber),
  });
}

export function useCancelOrder(orderNumber: string) {
  const qc = useQueryClient();
  return useMutation<
    { data: OrderResolutionRecord; message?: string },
    unknown,
    { reasonCode: string; reasonNote?: string | null; bankRefundInfo?: BankRefundInfo | null }
  >({
    mutationFn: (payload) => cancelCustomerOrder(orderNumber, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.orders.detail(orderNumber) });
      void qc.invalidateQueries({ queryKey: queryKeys.account.orders });
      void qc.invalidateQueries({ queryKey: queryKeys.notifications.all });
    },
  });
}

export function useCreateRefundRequest(orderNumber: string) {
  const qc = useQueryClient();
  return useMutation<
    { data: OrderResolutionRecord; message?: string },
    unknown,
    {
      type: 'REFUND_ONLY' | 'RETURN_AND_REFUND';
      reasonCode: string;
      reasonNote: string;
      items: Array<{ orderItemId: string; quantity: number }>;
      evidenceUrls: string[];
      includeShipping?: boolean;
      bankRefundInfo?: BankRefundInfo | null;
    }
  >({
    mutationFn: (payload) => createCustomerRefundRequest(orderNumber, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.orders.detail(orderNumber) });
      void qc.invalidateQueries({ queryKey: queryKeys.account.orders });
      void qc.invalidateQueries({ queryKey: queryKeys.notifications.all });
    },
  });
}

export function useSubmitReturnWaybill(orderNumber: string) {
  const qc = useQueryClient();
  return useMutation<
    OrderResolutionRecord,
    unknown,
    { resolutionId: string; returnCourier: string; returnWaybill: string }
  >({
    mutationFn: ({ resolutionId, ...payload }) =>
      submitCustomerReturnWaybill(orderNumber, resolutionId, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.orders.detail(orderNumber) });
    },
  });
}

export function useConfirmOrderDelivery(orderNumber: string) {
  const qc = useQueryClient();
  return useMutation<void, unknown, void>({
    mutationFn: () => confirmCustomerOrderDelivery(orderNumber),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.orders.detail(orderNumber) });
      void qc.invalidateQueries({ queryKey: queryKeys.account.orders });
      void qc.invalidateQueries({ queryKey: queryKeys.notifications.all });
    },
  });
}
