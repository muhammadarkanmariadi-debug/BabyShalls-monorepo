'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../lib/query-keys';
import {
  type CreateOrderPayload,
  type CreateOrderResult,
  type OrderDetailItem,
  type OrderDetailResult,
  createOrder,
  fetchOrderDetail,
} from '../services/orders.service';

export type { CreateOrderPayload, CreateOrderResult, OrderDetailItem, OrderDetailResult };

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
    refetchInterval: (query) =>
      shouldPoll && query.state.data?.status === 'PENDING_PAYMENT' ? 3000 : false,
    queryFn: () => fetchOrderDetail(orderNumber),
  });
}
