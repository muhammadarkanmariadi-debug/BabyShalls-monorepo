'use client';

import React from 'react';
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { extractApiError } from '@/lib/axios';

interface QueryStateBoundaryProps {
  isLoading: boolean;
  isError?: boolean;
  error?: unknown;
  onRetry?: () => void;
  loadingLabel?: string;
  empty?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
  children: React.ReactNode;
}

export function QueryStateBoundary({
  isLoading,
  isError = false,
  error,
  onRetry,
  loadingLabel = 'Loading data...',
  empty = false,
  emptyTitle = 'No items found',
  emptyDescription,
  emptyAction,
  children,
}: QueryStateBoundaryProps) {
  if (isLoading) {
    return (
      <div className="py-10 flex items-center justify-center gap-2 text-xs text-[#7A5644]">
        <Loader2 className="w-4 h-4 animate-spin text-[#B05A26]" />
        <span>{loadingLabel}</span>
      </div>
    );
  }

  if (isError) {
    const message = extractApiError(error, 'Failed to load data. Please try again.');
    return (
      <div className="my-2 rounded-md border border-[#F5C2B8] bg-[#FDF0ED] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#C0392B]">
        <div className="flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{message}</span>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="h-8 px-3 rounded-md border border-[#F5C2B8] bg-white hover:bg-[#FFFBF5] text-[#4A2A1C] font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#B05A26]" />
            <span>Retry</span>
          </button>
        )}
      </div>
    );
  }

  if (empty) {
    return (
      <div className="py-10 px-4 text-center space-y-2 rounded-md border border-[#F2E4D6] bg-[#FFFBF5]">
        <p className="text-sm font-heading font-bold text-[#4A2A1C]">{emptyTitle}</p>
        {emptyDescription && <p className="text-xs text-[#7A5644]">{emptyDescription}</p>}
        {emptyAction && <div className="pt-2">{emptyAction}</div>}
      </div>
    );
  }

  return <>{children}</>;
}

