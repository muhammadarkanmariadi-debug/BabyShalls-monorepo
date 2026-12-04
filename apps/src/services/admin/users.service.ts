import { apiClient } from '../../lib/axios';

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: 'USER' | 'ADMIN';
  ordersCount: number;
  createdAt: string;
}

export async function fetchAdminUsers(): Promise<AdminUserRow[]> {
  const res = await apiClient.get<{ success: boolean; data: AdminUserRow[] }>('/admin/users');
  return res.data.data;
}

export async function updateAdminUserRole(payload: {
  id: string;
  role: 'USER' | 'ADMIN';
}): Promise<{ success: boolean; message?: string }> {
  const res = await apiClient.patch<{ success: boolean; message?: string }>(
    `/admin/users/${payload.id}/role`,
    { role: payload.role }
  );
  return res.data;
}

