'use client';

import { useCallback, useState } from 'react';

export function useTableFilters<T extends Record<string, string>>(initialFilters: T) {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [filters, setFilters] = useState<T>(initialFilters);

  const setFilter = useCallback(<K extends keyof T>(key: K, value: T[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }, []);

  const resetFilters = useCallback(() => {
    setSearch('');
    setSortBy('newest');
    setFilters(initialFilters);
  }, [initialFilters]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    Object.entries(filters).some(([key, value]) => value !== initialFilters[key as keyof T]);

  return {
    search,
    setSearch,
    sortBy,
    setSortBy,
    filters,
    setFilter,
    resetFilters,
    hasActiveFilters,
  };
}

