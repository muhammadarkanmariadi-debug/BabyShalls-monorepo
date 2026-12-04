'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../lib/query-keys';
import {
  type EventAgendaItem,
  type AdminEventDto,
  type AdminEventPayload,
  type EventRegistrationDto,
  type EventCheckInResponse,
  fetchAdminEvents,
  fetchAdminEvent,
  createAdminEvent,
  updateAdminEvent,
  deleteAdminEvent,
  fetchAdminEventRegistrations,
  checkInEventTicket,
  updateEventRegistrationStatus,
} from '../services/admin/events.service';

export type {
  EventAgendaItem,
  AdminEventDto,
  AdminEventPayload,
  EventRegistrationDto,
  EventCheckInResponse,
};

export function useAdminEvents(enabled: boolean) {
  return useQuery<AdminEventDto[]>({
    queryKey: queryKeys.admin.events,
    enabled,
    queryFn: fetchAdminEvents,
  });
}

export function useAdminEvent(id: string | null) {
  return useQuery<AdminEventDto>({
    queryKey: queryKeys.admin.event(id),
    enabled: Boolean(id),
    queryFn: () => fetchAdminEvent(id!),
  });
}

export function useCreateAdminEvent() {
  const qc = useQueryClient();
  return useMutation<AdminEventDto, unknown, AdminEventPayload>({
    mutationFn: createAdminEvent,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.events });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.broadcasts });
      void qc.invalidateQueries({ queryKey: queryKeys.events.all });
    },
  });
}

export function useUpdateAdminEvent() {
  const qc = useQueryClient();
  return useMutation<AdminEventDto, unknown, { id: string; data: Partial<AdminEventPayload> }>({
    mutationFn: ({ id, data }) => updateAdminEvent(id, data),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.events });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.event(variables.id) });
      void qc.invalidateQueries({ queryKey: queryKeys.events.all });
      void qc.invalidateQueries({ queryKey: queryKeys.events.detailAll });
    },
  });
}

export function useDeleteAdminEvent() {
  const qc = useQueryClient();
  return useMutation<void, unknown, string>({
    mutationFn: deleteAdminEvent,
    onSuccess: (_data, id) => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.events });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.event(id) });
      void qc.invalidateQueries({ queryKey: queryKeys.events.all });
      void qc.invalidateQueries({ queryKey: queryKeys.events.detailAll });
    },
  });
}

export function useAdminEventRegistrations(eventId: string | null) {
  return useQuery<EventRegistrationDto[]>({
    queryKey: queryKeys.admin.eventRegistrations(eventId),
    enabled: Boolean(eventId),
    queryFn: () => fetchAdminEventRegistrations(eventId!),
  });
}

export function useCheckInEventTicket() {
  const qc = useQueryClient();
  return useMutation<EventCheckInResponse, unknown, { ticketCode: string }>({
    mutationFn: ({ ticketCode }) => checkInEventTicket(ticketCode),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.eventRegistrationsAll });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.events });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.stats });
    },
  });
}

export function useUpdateEventRegistrationStatus() {
  const qc = useQueryClient();
  return useMutation<
    EventRegistrationDto,
    unknown,
    {
      regId: string;
      status: EventRegistrationDto['status'];
      paymentStatus?: EventRegistrationDto['paymentStatus'];
    }
  >({
    mutationFn: updateEventRegistrationStatus,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.eventRegistrationsAll });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.stats });
    },
  });
}
