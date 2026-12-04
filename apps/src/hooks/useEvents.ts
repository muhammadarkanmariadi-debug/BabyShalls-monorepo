'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../lib/query-keys';
import {
  type PublicEventDto,
  type RegisterEventPayload,
  type RegisterEventResult,
  fetchPublicEvents,
  fetchPublicEvent,
  registerForEvent,
} from '../services/events.service';

export type { PublicEventDto, RegisterEventPayload, RegisterEventResult };

export function usePublicEvents(initialEvents?: PublicEventDto[]) {
  const hasInitial = Boolean(initialEvents && initialEvents.length > 0);
  return useQuery<PublicEventDto[]>({
    queryKey: queryKeys.events.all,
    initialData: hasInitial ? initialEvents : undefined,
    staleTime: 60_000,
    queryFn: fetchPublicEvents,
  });
}

export function usePublicEvent(idOrSlug: string, initialEvent?: PublicEventDto | null) {
  return useQuery<PublicEventDto | null>({
    queryKey: queryKeys.events.detail(idOrSlug),
    initialData: initialEvent ?? undefined,
    staleTime: 60_000,
    queryFn: () => fetchPublicEvent(idOrSlug),
    enabled: Boolean(idOrSlug),
  });
}

export function useRegisterEvent() {
  const queryClient = useQueryClient();
  return useMutation<RegisterEventResult, unknown, RegisterEventPayload & { idempotencyKey?: string }>({
    mutationFn: ({ idempotencyKey, ...payload }) => registerForEvent(payload, idempotencyKey),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.events.detail(variables.eventId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.account.tickets });
    },
  });
}
