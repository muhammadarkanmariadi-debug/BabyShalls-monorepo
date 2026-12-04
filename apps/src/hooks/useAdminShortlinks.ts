'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../lib/query-keys';
import {
  type AdminShortlink,
  type CreateShortlinkPayload,
  fetchAdminShortlinks,
  createAdminShortlink,
  updateAdminShortlink,
  deleteAdminShortlink,
} from '../services/admin/shortlinks.service';

export type { AdminShortlink, CreateShortlinkPayload };

export function useAdminShortlinks(enabled: boolean) {
  return useQuery<AdminShortlink[]>({
    queryKey: queryKeys.admin.shortlinks,
    enabled,
    queryFn: fetchAdminShortlinks,
  });
}

export function useCreateShortlink() {
  const qc = useQueryClient();
  return useMutation<AdminShortlink, unknown, CreateShortlinkPayload>({
    mutationFn: createAdminShortlink,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.shortlinks });
    },
  });
}

export function useUpdateShortlink() {
  const qc = useQueryClient();
  return useMutation<
    AdminShortlink,
    unknown,
    { id: string } & Partial<CreateShortlinkPayload>
  >({
    mutationFn: ({ id, ...data }) => updateAdminShortlink(id, data),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.shortlinks });
    },
  });
}

export function useDeleteShortlink() {
  const qc = useQueryClient();
  return useMutation<void, unknown, string>({
    mutationFn: deleteAdminShortlink,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.shortlinks });
    },
  });
}
