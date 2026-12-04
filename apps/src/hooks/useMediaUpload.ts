'use client';

import { useMutation } from '@tanstack/react-query';
import {
  type MediaUploadResult,
  importMediaFromUrl,
  uploadMediaFile,
} from '../services/media.service';

export type { MediaUploadResult };

export function useUploadMediaFile() {
  return useMutation<MediaUploadResult, unknown, { file: File; folder?: string }>({
    mutationFn: ({ file, folder }) => uploadMediaFile(file, folder),
  });
}

export function useImportMediaUrl() {
  return useMutation<
    MediaUploadResult,
    unknown,
    { url: string; folder?: string; bearerToken?: string }
  >({
    mutationFn: importMediaFromUrl,
  });
}

