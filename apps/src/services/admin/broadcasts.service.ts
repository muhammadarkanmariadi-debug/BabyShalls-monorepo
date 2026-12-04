import { apiClient } from '../../lib/axios';

export interface BroadcastLogItem {
  id: string;
  type: string;
  subject: string;
  recipientCount: number;
  sentCount: number;
  status: string;
  createdAt: string;
}

export interface SendBroadcastPayload {
  type: 'PROMO' | 'EVENT' | 'CUSTOM';
  subject: string;
  badgeText: string;
  headline: string;
  messageBody: string;
  highlightCode: string | null;
}

export async function fetchAdminBroadcasts(): Promise<BroadcastLogItem[]> {
  const res = await apiClient.get<{ success: boolean; data: BroadcastLogItem[] }>(
    '/admin/broadcasts'
  );
  return res.data.data;
}

export async function sendAdminBroadcast(
  payload: SendBroadcastPayload
): Promise<{ success: boolean; message?: string }> {
  const res = await apiClient.post<{ success: boolean; message?: string }>(
    '/admin/broadcast',
    payload
  );
  return res.data;
}

