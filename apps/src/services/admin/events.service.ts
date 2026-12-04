import { apiClient } from '../../lib/axios';

export interface EventAgendaItem {
  time: string;
  activity: string;
}

export interface AdminEventDto {
  id: string;
  title: string;
  slug: string;
  category: string;
  speaker: string | null;
  ageRecommendation: string | null;
  description: string;
  bannerImage: string;
  eventDate: string;
  timeString: string;
  location: string;
  price: number;
  quota: number;
  agenda?: EventAgendaItem[] | null;
  isDraft?: boolean;
  isActive: boolean;
  registrationsCount: number;
  createdAt: string;
}

export interface AdminEventPayload {
  title: string;
  category?: string;
  speaker?: string | null;
  ageRecommendation?: string | null;
  description: string;
  bannerImage?: string;
  eventDate: string;
  timeString?: string;
  location?: string;
  price?: number;
  quota?: number;
  agenda?: EventAgendaItem[] | null;
  isDraft?: boolean;
  isActive?: boolean;
  broadcastEmail?: boolean;
}

export interface EventRegistrationDto {
  id: string;
  eventId: string;
  participantName: string;
  childName: string;
  childAge: string;
  whatsappNumber: string;
  ticketQuantity: number;
  ticketCode: string | null;
  paymentStatus: 'FREE' | 'PENDING' | 'PAID';
  midtransOrderId: string | null;
  status: 'REGISTERED' | 'CONFIRMED' | 'CHECKED_IN';
  createdAt: string;
}

export interface EventCheckInResponse {
  success: boolean;
  alreadyCheckedIn?: boolean;
  message?: string;
  data: EventRegistrationDto & {
    event?: {
      id: string;
      title: string;
      eventDate: string;
      timeString: string;
      location: string;
    };
  };
}

export async function fetchAdminEvents(): Promise<AdminEventDto[]> {
  const res = await apiClient.get<{ success: boolean; data: AdminEventDto[] }>('/admin/events');
  return res.data.data;
}

export async function fetchAdminEvent(id: string): Promise<AdminEventDto> {
  const res = await apiClient.get<{ success: boolean; data: AdminEventDto }>(`/admin/events/${id}`);
  return res.data.data;
}

export async function createAdminEvent(payload: AdminEventPayload): Promise<AdminEventDto> {
  const res = await apiClient.post<{ success: boolean; data: AdminEventDto }>(
    '/admin/events',
    payload
  );
  return res.data.data;
}

export async function updateAdminEvent(
  id: string,
  data: Partial<AdminEventPayload>
): Promise<AdminEventDto> {
  const res = await apiClient.patch<{ success: boolean; data: AdminEventDto }>(
    `/admin/events/${id}`,
    data
  );
  return res.data.data;
}

export async function deleteAdminEvent(id: string): Promise<void> {
  await apiClient.delete(`/admin/events/${id}`);
}

export async function fetchAdminEventRegistrations(
  eventId: string
): Promise<EventRegistrationDto[]> {
  const res = await apiClient.get<{ success: boolean; data: EventRegistrationDto[] }>(
    `/admin/events/${eventId}/registrations`
  );
  return res.data.data;
}

export async function checkInEventTicket(ticketCode: string): Promise<EventCheckInResponse> {
  const res = await apiClient.post<EventCheckInResponse>('/admin/events/check-in', {
    ticketCode,
  });
  return res.data;
}

export async function updateEventRegistrationStatus(payload: {
  regId: string;
  status: EventRegistrationDto['status'];
  paymentStatus?: EventRegistrationDto['paymentStatus'];
}): Promise<EventRegistrationDto> {
  const res = await apiClient.patch<{ success: boolean; data: EventRegistrationDto }>(
    `/admin/events/registrations/${payload.regId}`,
    { status: payload.status, paymentStatus: payload.paymentStatus }
  );
  return res.data.data;
}

