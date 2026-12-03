'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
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
  snapToken?: string | null;
  redirectUrl?: string | null;
  status: string;
}

export function usePublicEvents(initialEvents?: PublicEventDto[]) {
  const hasInitial = Boolean(initialEvents && initialEvents.length > 0);
  return useQuery<PublicEventDto[]>({
    queryKey: ['events'],
    initialData: hasInitial ? initialEvents : undefined,
    staleTime: 60_000,
    queryFn: async () => {
      const res = await apiClient.get<{ success: boolean; data: PublicEventDto[] }>('/events');
      return Array.isArray(res.data.data) ? res.data.data : [];
    },
  });
}

export function usePublicEvent(idOrSlug: string, initialEvent?: PublicEventDto | null) {
  return useQuery<PublicEventDto | null>({
    queryKey: ['event', idOrSlug],
    initialData: initialEvent ?? undefined,
    staleTime: 60_000,
    queryFn: async () => {
      try {
        const res = await apiClient.get<{ success: boolean; data: PublicEventDto }>(
          `/events/${encodeURIComponent(idOrSlug)}`
        );
        return res.data?.data ?? null;
      } catch {
        return null;
      }
    },
    enabled: Boolean(idOrSlug),
  });
}

export function useRegisterEvent() {
  return useMutation<RegisterEventResult, unknown, RegisterEventPayload & { idempotencyKey?: string }>({
    mutationFn: async ({ idempotencyKey, ...payload }) => {
      const response = await apiClient.post<{ success: boolean; data: RegisterEventResult }>(
        '/events/register',
        payload,
        idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : undefined
      );
      return response.data.data;
    },
  });
}
