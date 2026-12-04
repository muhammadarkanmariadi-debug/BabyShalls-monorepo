import { apiClient } from '../lib/axios';

export async function fetchPublicCms(): Promise<Record<string, string>> {
  const res = await apiClient.get<{ success: boolean; data: Record<string, string> }>('/cms');
  return res.data.data || {};
}

