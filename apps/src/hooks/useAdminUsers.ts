'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../lib/query-keys';
import {
  type AdminUserRow,
  fetchAdminUsers,
  updateAdminUserRole,
} from '../services/admin/users.service';

export type { AdminUserRow };

export function useAdminUsers(enabled: boolean) {
  return useQuery<AdminUserRow[]>({
    queryKey: queryKeys.admin.users,
    enabled,
    queryFn: fetchAdminUsers,
  });
}

export function useUpdateAdminUserRole() {
  const qc = useQueryClient();
  return useMutation<
    { success: boolean; message?: string },
    unknown,
    { id: string; role: 'USER' | 'ADMIN' }
  >({
    mutationFn: updateAdminUserRole,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.users });
    },
  });
}

