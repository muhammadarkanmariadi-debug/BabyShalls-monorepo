import { apiClient } from '../../lib/axios';

export interface AdminShortlink {
  id: string;
  code: string;
  targetUrl: string;
  title: string | null;
  clicks: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateShortlinkPayload {
  targetUrl: string;
  code?: string | null;
  title?: string | null;
  isActive?: boolean;
}

export async function fetchAdminShortlinks(): Promise<AdminShortlink[]> {
  const res = await apiClient.get<{ success: boolean; data: AdminShortlink[] }>(
    '/admin/shortlinks'
  );
  return res.data.data;
}

export async function createAdminShortlink(
  payload: CreateShortlinkPayload
): Promise<AdminShortlink> {
  const res = await apiClient.post<{ success: boolean; data: AdminShortlink }>(
    '/admin/shortlinks',
    payload
  );
  return res.data.data;
}

export async function updateAdminShortlink(
  id: string,
  data: Partial<CreateShortlinkPayload>
): Promise<AdminShortlink> {
  const res = await apiClient.patch<{ success: boolean; data: AdminShortlink }>(
    `/admin/shortlinks/${id}`,
    data
  );
  return res.data.data;
}

export async function deleteAdminShortlink(id: string): Promise<void> {
  await apiClient.delete(`/admin/shortlinks/${id}`);
}

