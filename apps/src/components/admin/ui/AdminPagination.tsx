'use client';

import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useAdminI18n } from '@/features/admin/i18n/AdminPreferencesContext';

export function usePaginatedList<T>(items: T[], defaultPageSize = 10) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);

  const paginatedItems = useMemo(
    () => items.slice(startIndex, endIndex),
    [items, startIndex, endIndex]
  );

  const handlePageSizeChange = (nextSize: number) => {
    setPageSize(nextSize);
    setPage(1);
  };

  return {
    page: safePage,
    setPage,
    pageSize,
    setPageSize: handlePageSizeChange,
    totalItems,
    totalPages,
    startIndex,
    endIndex,
    paginatedItems,
  };
}

interface AdminPaginationProps {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  pageSizeOptions?: number[];
}

function getVisiblePageNumbers(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const pages: Array<number | 'ellipsis'> = [1];
  if (current > 3) pages.push('ellipsis');
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  if (current < total - 2) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

export function AdminPagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50],
}: AdminPaginationProps) {
  const { t } = useAdminI18n();
  if (totalItems === 0) return null;

  const startNum = (page - 1) * pageSize + 1;
  const endNum = Math.min(page * pageSize, totalItems);
  const visiblePages = getVisiblePageNumbers(page, totalPages);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#F2E4D6] text-xs text-[#7A5644]">
      <div className="flex flex-wrap items-center gap-3">
        <span className="tabular-nums">
          {t('common.showingRange', { start: startNum, end: endNum, total: totalItems })}
        </span>
        <label className="inline-flex items-center gap-1.5">
          <span>Rows:</span>
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            aria-label="Rows per page"
            className="h-8 px-2 rounded-md border border-[#E6D2C0] bg-white text-xs font-semibold text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
          >
            {pageSizeOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </label>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            aria-label={t('common.prev')}
            className="h-8 px-2.5 rounded-md border border-[#E6D2C0] bg-white text-[#4A2A1C] hover:bg-[#FFFBF5] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer inline-flex items-center gap-1"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t('common.prev')}</span>
          </button>

          {visiblePages.map((entry, idx) =>
            entry === 'ellipsis' ? (
              <span key={`e-${idx}`} className="px-1.5 text-[#7A5644]">
                ...
              </span>
            ) : (
              <button
                key={entry}
                type="button"
                onClick={() => onPageChange(entry)}
                aria-current={entry === page ? 'page' : undefined}
                className={`min-w-[32px] h-8 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer tabular-nums ${entry === page
                    ? 'bg-[#B05A26] text-white border border-[#B05A26]'
                    : 'bg-white text-[#4A2A1C] border border-[#E6D2C0] hover:bg-[#FFFBF5]'
                  }`}
              >
                {entry}
              </button>
            )
          )}

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            aria-label={t('common.next')}
            className="h-8 px-2.5 rounded-md border border-[#E6D2C0] bg-white text-[#4A2A1C] hover:bg-[#FFFBF5] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer inline-flex items-center gap-1"
          >
            <span className="hidden sm:inline">{t('common.next')}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

