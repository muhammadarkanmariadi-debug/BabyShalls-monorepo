'use client';

import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { extractApiError } from '@/lib/axios';

export function ShopGridSkeleton() {
  return (
    <div
      aria-label="Loading products"
      className="grid grid-cols-2 md:grid-cols-3 gap-x-5 gap-y-10 sm:gap-x-7 sm:gap-y-12"
    >
      {Array.from({ length: 6 }).map((_, idx) => (
        <div
          key={idx}
          className="flex flex-col gap-3 rounded-md border border-[#F2E4D6] bg-[#FFFBF5] p-2.5 animate-pulse"
        >
          <div className="aspect-square w-full rounded-sm bg-[#F2E4D6]" />
          <div className="h-4 w-16 rounded-sm bg-[#FFF6EA]" />
          <div className="h-4 w-4/5 rounded-sm bg-[#F2E4D6]" />
          <div className="h-5 w-1/2 rounded-sm bg-[#F2E4D6]" />
        </div>
      ))}
    </div>
  );
}

interface ShopErrorBannerProps {
  error: unknown;
  onRetry: () => void;
}

export function ShopErrorBanner({ error, onRetry }: ShopErrorBannerProps) {
  const message = extractApiError(
    error,
    'Unable to refresh the product catalog right now. Please check your connection and try again.'
  );

  return (
    <div
      role="alert"
      className="mb-6 rounded-md border border-[#F5C2B8] bg-[#FDF0ED] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#C0392B]"
    >
      <div className="flex items-start gap-2">
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">Failed to load latest products</p>
          <p className="mt-0.5 text-[#7A5644]">{message}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="h-9 px-3.5 rounded-md border border-[#F5C2B8] bg-white hover:bg-[#FFFBF5] text-[#4A2A1C] font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors"
      >
        <RefreshCw className="w-3.5 h-3.5 text-[#B05A26]" />
        <span>Retry</span>
      </button>
    </div>
  );
}

