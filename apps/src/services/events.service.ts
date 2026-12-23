import axios from 'axios';
import { apiClient } from '../lib/axios';
import type { PublicEventDto } from '../lib/event-types';

export type { PublicEventDto };

export interface RegisterEventPayload {
  eventId: string;
  participantName: string;
  childName: string;
  childAge: string;
  whatsappNumber: string;
  ticketQuantity?: number;
  couponCode?: string;
  unitPrice?: number;
}

export interface RegisterEventResult {
  registrationId: string;
  ticketCode: string;
  eventId: string;
  participantName: string;
  childName: string;
  childAge: string;
  ticketQuantity: number;
  finalAmount?: number;
  paymentStatus?: string;
  midtransOrderId?: string | null;
  paymentGateway?: 'ipaymu' | 'midtrans' | string | null;
  snapToken?: string | null;
  redirectUrl?: string | null;
  status: string;
}

export async function fetchPublicEvents(): Promise<PublicEventDto[]> {
  const res = await apiClient.get<{ success: boolean; data: PublicEventDto[] }>('/events');
  return Array.isArray(res.data.data) ? res.data.data : [];
}

export async function fetchPublicEvent(idOrSlug: string): Promise<PublicEventDto | null> {
  try {
    const res = await apiClient.get<{ success: boolean; data: PublicEventDto }>(
      `/events/${encodeURIComponent(idOrSlug)}`
    );
    return res.data?.data ?? null;
  } catch (err) {
    if (axios.isAxiosError(err) && err.response?.status === 404) {
      return null;
    }
    throw err;
  }
}

export async function registerForEvent(
  payload: RegisterEventPayload,
  idempotencyKey?: string
): Promise<RegisterEventResult> {
  const response = await apiClient.post<{ success: boolean; data: RegisterEventResult }>(
    '/events/register',
    payload,
    idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : undefined
  );
  return response.data.data;
}

