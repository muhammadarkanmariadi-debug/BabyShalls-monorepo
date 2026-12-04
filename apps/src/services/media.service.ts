import { apiClient } from '../lib/axios';
import { compressImageToWebP } from '../lib/image-compress';

export interface MediaUploadResult {
  url: string;
}

export async function uploadMediaFile(file: File, folder = 'babyshalls'): Promise<MediaUploadResult> {
  const compressed = await compressImageToWebP(file, { maxWidth: 900, quality: 0.82 });
  const formData = new FormData();
  formData.append('file', compressed);
  formData.append('folder', folder);

  const res = await apiClient.post<{ success: boolean; data?: MediaUploadResult }>(
    '/admin/upload',
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } }
  );

  if (!res.data?.success || !res.data.data?.url) {
    throw new Error('Failed to upload image.');
  }

  return res.data.data;
}

export async function importMediaFromUrl(payload: {
  url: string;
  folder?: string;
  bearerToken?: string;
}): Promise<MediaUploadResult> {
  const res = await apiClient.post<{ success: boolean; data?: MediaUploadResult }>(
    '/admin/upload-from-url',
    {
      url: payload.url.trim(),
      folder: payload.folder || 'babyshalls',
      bearerToken: payload.bearerToken,
    }
  );

  if (!res.data?.success || !res.data.data?.url) {
    throw new Error('Failed to import image.');
  }

  return res.data.data;
}

