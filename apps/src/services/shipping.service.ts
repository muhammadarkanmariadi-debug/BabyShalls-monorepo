import { apiClient } from '../lib/axios';

export interface RegionOption {
  id: string;
  rajaongkirId: string;
  binderbyteCode: string | null;
  provinceName: string;
  cityName: string;
  districtName: string;
  postalCode: string | null;
  searchLabel: string;
}

export interface ShippingRate {
  courierCode: string;
  courierName: string;
  service: string;
  description?: string;
  cost: number;
  etd: string;
}

export interface CalculateShippingPayload {
  destinationId?: string;
  destinationSubdistrictId?: number;
  weightInGrams: number;
  courier?: string;
}

export interface CalculateShippingResponse {
  origin: string;
  destinationId: string;
  weightInGrams: number;
  providerUsed: 'RAJAONGKIR_V2' | 'BINDERBYTE' | 'ESTIMATED_LOCAL';
  isFromCache: boolean;
  rates: ShippingRate[];
}

export interface TrackingEvent {
  date: string;
  description: string;
  location: string;
}

export interface TrackingResult {
  courier: string;
  courierName: string;
  waybillNumber: string;
  status: 'UNKNOWN' | 'IN_TRANSIT' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'RETURNED';
  isDelivered: boolean;
  fromCache: boolean;
  lastCheckedAt: string;
  nextCheckAfter: string;
  summary?: {
    receiver?: string;
    shippedAt?: string;
    currentLocation?: string;
  };
  history: TrackingEvent[];
}

export interface LogisticsQuotaStats {
  dateKey: string;
  rajaOngkirDailyLimitPerKey: number;
  rajaOngkirKeys: Array<{ keyAlias: string; hitCount: number; isExhausted: boolean }>;
  binderByte: { totalQuota: number; used: number; remaining: number };
}

export async function searchRegions(query: string): Promise<RegionOption[]> {
  const response = await apiClient.get<{ success: boolean; data: RegionOption[] }>(
    `/shipping/regions?q=${encodeURIComponent(query.trim())}`
  );
  return response.data.data;
}

export async function calculateShippingRates(
  payload: CalculateShippingPayload
): Promise<CalculateShippingResponse> {
  const response = await apiClient.post<CalculateShippingResponse>('/shipping/calculate', payload);
  return response.data;
}

export async function trackWaybill(
  courier: string,
  waybillNumber: string
): Promise<TrackingResult> {
  const response = await apiClient.get<{ success: boolean; data: TrackingResult }>(
    `/shipping/track/${encodeURIComponent(courier)}/${encodeURIComponent(waybillNumber)}`
  );
  return response.data.data;
}

export async function setOrderWaybill(
  orderId: string,
  body: { courierCode: string; courierService?: string; waybillNumber: string }
): Promise<unknown> {
  const response = await apiClient.patch<{ success: boolean; data: unknown }>(
    `/admin/orders/${encodeURIComponent(orderId)}/waybill`,
    body
  );
  return response.data.data;
}

export async function fetchLogisticsQuota(): Promise<LogisticsQuotaStats> {
  const response = await apiClient.get<{ success: boolean; data: LogisticsQuotaStats }>(
    '/shipping/quota'
  );
  return response.data.data;
}
