import { apiClient } from '../lib/axios';

export interface CreateBookRequestPayload {
  title: string;
  authorPublisher?: string;
  customerName?: string;
  email?: string;
  whatsappNumber: string;
  notes?: string;
  referenceImageUrl?: string;
  turnstileToken?: string;
}

export interface CreateBookRequestResult {
  requestId: string;
  title: string;
  status: string;
}

export async function createBookRequest(
  payload: CreateBookRequestPayload,
  idempotencyKey?: string
): Promise<CreateBookRequestResult> {
  const response = await apiClient.post<{ success: boolean; data: CreateBookRequestResult }>(
    '/book-requests',
    payload,
    idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : undefined
  );
  return response.data.data;
}

