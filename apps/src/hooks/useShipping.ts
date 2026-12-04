'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../lib/query-keys';
import {
  type RegionOption,
  type ShippingRate,
  type CalculateShippingPayload,
  type CalculateShippingResponse,
  type TrackingEvent,
  type TrackingResult,
  type LogisticsQuotaStats,
  searchRegions,
  calculateShippingRates,
  trackWaybill,
  setOrderWaybill,
  fetchLogisticsQuota,
} from '../services/shipping.service';

export type {
  RegionOption,
  ShippingRate,
  CalculateShippingPayload,
  CalculateShippingResponse,
  TrackingEvent,
  TrackingResult,
  LogisticsQuotaStats,
};

export function useSearchRegions(query: string) {
  return useQuery<RegionOption[]>({
    queryKey: queryKeys.shipping.regions(query),
    staleTime: 1000 * 60 * 30,
    queryFn: () => searchRegions(query),
  });
}

export function useShippingRates(destinationId: string, weightInGrams: number, enabled: boolean) {
  const roundedKg = Math.max(1, Math.ceil(Math.max(1, weightInGrams) / 1000));
  return useQuery<CalculateShippingResponse>({
    queryKey: queryKeys.shipping.rates(destinationId, roundedKg),
    enabled: Boolean(enabled && destinationId),
    staleTime: 1000 * 60 * 30,
    gcTime: 1000 * 60 * 60,
    queryFn: () =>
      calculateShippingRates({
        destinationId,
        weightInGrams: roundedKg * 1000,
      }),
  });
}

export function useCalculateShipping() {
  return useMutation<CalculateShippingResponse, unknown, CalculateShippingPayload>({
    mutationFn: calculateShippingRates,
  });
}

export function useTrackWaybill(courier: string | null, waybillNumber: string | null) {
  return useQuery<TrackingResult>({
    queryKey: queryKeys.shipping.track(courier, waybillNumber),
    enabled: Boolean(courier && waybillNumber),
    staleTime: (query) => (query.state.data?.isDelivered ? Infinity : 1000 * 60 * 30),
    gcTime: 1000 * 60 * 60,
    queryFn: () => trackWaybill(courier || 'jne', waybillNumber || ''),
  });
}

export function useSetOrderWaybill() {
  const queryClient = useQueryClient();
  return useMutation<
    unknown,
    unknown,
    { orderId: string; courierCode: string; courierService?: string; waybillNumber: string }
  >({
    mutationFn: ({ orderId, ...body }) => setOrderWaybill(orderId, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.orders });
    },
  });
}

export function useLogisticsQuota(enabled: boolean) {
  return useQuery<LogisticsQuotaStats>({
    queryKey: queryKeys.shipping.quota,
    enabled,
    queryFn: fetchLogisticsQuota,
  });
}
