'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../lib/query-keys';
import {
  type CsvImportProductRowPayload,
  exportAdminCsv,
  importProductsCsv,
} from '../services/admin/dashboard.service';

export type { CsvImportProductRowPayload };

export function useImportProductsCsv() {
  const qc = useQueryClient();
  return useMutation<
    { success: boolean; message?: string },
    unknown,
    CsvImportProductRowPayload[]
  >({
    mutationFn: importProductsCsv,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.products });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.stats });
      void qc.invalidateQueries({ queryKey: queryKeys.products.all });
      void qc.invalidateQueries({ queryKey: queryKeys.products.storefront });
      void qc.invalidateQueries({ queryKey: queryKeys.products.detailAll });
    },
  });
}

export function useExportCsv() {
  return useMutation<Blob, unknown, string>({
    mutationFn: exportAdminCsv,
  });
}

