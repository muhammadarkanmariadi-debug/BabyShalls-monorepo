import { apiClient } from '../../lib/axios';

export type AdminBroadcastCategory = 'PROMO' | 'EVENT' | 'INFO' | 'SYSTEM';
export type AdminBroadcastAudience =
  | 'ALL_USERS'
  | 'OPTED_IN_USERS'
  | 'CUSTOMERS_WITH_ORDERS';
export type AdminBroadcastStatus = 'DRAFT' | 'SCHEDULED' | 'PUBLISHED' | 'ARCHIVED';

export interface AdminBroadcastItem {
  id: string;
  category: AdminBroadcastCategory;
  title: string;
  body: string;
  badgeText: string | null;
  highlightCode: string | null;
  ctaLabel: string | null;
  ctaUrl: string | null;
  audience: AdminBroadcastAudience;
  status: AdminBroadcastStatus;
  effectiveStatus: AdminBroadcastStatus;
  scheduledAt: string | null;
  publishedAt: string;
  expiresAt: string | null;
  readCount: number;
  createdAt: string;
}

export interface SendBroadcastPayload {
  category: AdminBroadcastCategory;
  audience: AdminBroadcastAudience;
  title: string;
  body: string;
  badgeText?: string | null;
  highlightCode?: string | null;
  ctaLabel?: string | null;
  ctaUrl?: string | null;
  scheduledAt?: string | null;
}

export async function fetchAdminBroadcasts(): Promise<AdminBroadcastItem[]> {
  const res = await apiClient.get<{ success: boolean; data: AdminBroadcastItem[] }>(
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

export async function archiveAdminBroadcast(id: string): Promise<void> {
  await apiClient.patch(`/admin/broadcasts/${encodeURIComponent(id)}`, {
    status: 'ARCHIVED',
  });
}

export async function deleteAdminBroadcast(id: string): Promise<void> {
  await apiClient.delete(`/admin/broadcasts/${encodeURIComponent(id)}`);
}
