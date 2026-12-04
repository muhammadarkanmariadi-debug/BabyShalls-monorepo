'use client';

import React from 'react';
import { Download } from 'lucide-react';
import toast from 'react-hot-toast';
import { extractApiError } from '@/lib/axios';
import { useExportCsv } from '@/hooks/useAdminCsv';

interface CsvExportButtonProps {
  endpoint: string;
  filename: string;
  label?: string;
}

export function CsvExportButton({
  endpoint,
  filename,
  label = 'Export CSV',
}: CsvExportButtonProps) {
  const exportCsvMutation = useExportCsv();
  const downloading = exportCsvMutation.isPending;

  const handleExport = async () => {
    try {
      const blob = await exportCsvMutation.mutateAsync(endpoint);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`${filename} downloaded successfully.`);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to export CSV data.'));
    }
  };

  return (
    <button
      type="button"
      disabled={downloading}
      onClick={() => void handleExport()}
      className="h-9 px-3.5 rounded-md border border-[#E6D2C0] bg-white hover:bg-[#FFF6EA] text-[#4A2A1C] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 transition-colors"
    >
      <Download className="w-3.5 h-3.5" />
      <span>{downloading ? 'Downloading...' : label}</span>
    </button>
  );
}
