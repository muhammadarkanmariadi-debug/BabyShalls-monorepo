'use client';

import React from 'react';
import { ArrowUpDown, RotateCcw, Search, X } from 'lucide-react';
import { useAdminI18n } from '@/features/admin/i18n/AdminPreferencesContext';

export interface FilterOption {
  label: string;
  value: string;
}

interface DataTableToolbarProps {
  searchValue: string;
  onSearchChange: (val: string) => void;
  searchPlaceholder?: string;
  filterValue?: string;
  onFilterChange?: (val: string) => void;
  filterOptions?: FilterOption[];
  filterLabel?: string;
  secondaryFilterValue?: string;
  onSecondaryFilterChange?: (val: string) => void;
  secondaryFilterOptions?: FilterOption[];
  secondaryFilterLabel?: string;
  sortValue?: string;
  onSortChange?: (val: string) => void;
  sortOptions?: FilterOption[];
  hasActiveFilters?: boolean;
  onResetFilters?: () => void;
  rightAction?: React.ReactNode;
}

export function DataTableToolbar({
  searchValue,
  onSearchChange,
  searchPlaceholder,
  filterValue,
  onFilterChange,
  filterOptions,
  filterLabel,
  secondaryFilterValue,
  onSecondaryFilterChange,
  secondaryFilterOptions,
  secondaryFilterLabel,
  sortValue,
  onSortChange,
  sortOptions,
  hasActiveFilters = false,
  onResetFilters,
  rightAction,
}: DataTableToolbarProps) {
  const { t } = useAdminI18n();
  const effectiveSearchPlaceholder = searchPlaceholder ?? `${t('common.search')}...`;
  const effectiveFilterLabel = filterLabel ?? t('common.all');
  const effectiveSecondaryLabel = secondaryFilterLabel ?? t('common.all');

  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[#FFFBF5] border border-[#F2E4D6] rounded-md p-3">
      <div className="flex flex-wrap flex-1 items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[#7A5644] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={effectiveSearchPlaceholder}
            className="w-full h-9 pl-9 pr-8 text-xs bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] placeholder-[#C9B3A5] focus:outline-none focus:border-[#B05A26]"
          />
          {searchValue && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7A5644] hover:text-[#4A2A1C] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {filterOptions && onFilterChange && (
          <select
            value={filterValue}
            onChange={(e) => onFilterChange(e.target.value)}
            aria-label={effectiveFilterLabel}
            className="h-9 px-3 text-xs font-semibold bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
          >
            <option value="ALL">{effectiveFilterLabel}</option>
            {filterOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        )}

        {secondaryFilterOptions && onSecondaryFilterChange && (
          <select
            value={secondaryFilterValue}
            onChange={(e) => onSecondaryFilterChange(e.target.value)}
            aria-label={effectiveSecondaryLabel}
            className="h-9 px-3 text-xs font-semibold bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
          >
            <option value="ALL">{effectiveSecondaryLabel}</option>
            {secondaryFilterOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        )}

        {sortOptions && onSortChange && (
          <div className="relative flex items-center">
            <ArrowUpDown className="w-3.5 h-3.5 text-[#7A5644] absolute left-3 pointer-events-none" />
            <select
              value={sortValue}
              onChange={(e) => onSortChange(e.target.value)}
              aria-label="Sort results"
              className="h-9 pl-8 pr-3 text-xs font-semibold bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
            >
              {sortOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {hasActiveFilters && onResetFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="h-9 px-3 rounded-md border border-[#E6D2C0] bg-white hover:bg-[#FFF6EA] text-xs font-semibold text-[#7A5644] hover:text-[#4A2A1C] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t('common.reset')}</span>
          </button>
        )}
      </div>

      {rightAction && <div className="shrink-0 flex flex-wrap items-center gap-2">{rightAction}</div>}
    </div>
  );
}
