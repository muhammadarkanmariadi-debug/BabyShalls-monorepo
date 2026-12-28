'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Plus, ScanLine } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  type AdminEventDto,
  useAdminEvents,
  useDeleteAdminEvent,
} from '@/hooks/useAdminEvents';
import { extractApiError } from '@/lib/axios';
import { DataTableToolbar } from '@/components/admin/DataTableToolbar';
import { AdminConfirmDialog } from '@/components/admin/ui/AdminConfirmDialog';
import { AdminPagination, usePaginatedList } from '@/components/admin/ui/AdminPagination';
import { ViewModeToggle } from '@/components/admin/ui/ViewModeToggle';
import { QueryStateBoundary } from '@/components/ui/QueryStateBoundary';
import { useAdminI18n } from '@/features/admin/i18n/AdminPreferencesContext';
import { WorkshopsGridCards } from './WorkshopsGridCards';
import { WorkshopsListTable } from './WorkshopsListTable';

export function AdminWorkshopsSection({ enabled }: { enabled: boolean }) {
  const { t } = useAdminI18n();
  const { data: events = [], isLoading, isError, error, refetch } = useAdminEvents(enabled);
  const deleteMutation = useDeleteAdminEvent();

  const [search, setSearch] = useState('');
  const [priceFilter, setPriceFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('grid');
  const [deletingEvent, setDeletingEvent] = useState<AdminEventDto | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = events.filter((ev) => {
      if (priceFilter === 'FREE' && ev.price > 0) return false;
      if (priceFilter === 'PAID' && ev.price <= 0) return false;
      if (statusFilter === 'PUBLISHED' && ev.isDraft) return false;
      if (statusFilter === 'DRAFT' && !ev.isDraft) return false;
      if (q) {
        const match =
          ev.title.toLowerCase().includes(q) ||
          ev.category.toLowerCase().includes(q) ||
          ev.location.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'date_asc') {
        return new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime();
      }
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'registrations_desc') {
        return (b.registrationsCount ?? 0) - (a.registrationsCount ?? 0);
      }
      return new Date(b.eventDate).getTime() - new Date(a.eventDate).getTime();
    });
  }, [events, search, priceFilter, statusFilter, sortBy]);

  const { page, setPage, pageSize, setPageSize, totalItems, totalPages, paginatedItems } =
    usePaginatedList(filtered, 12);

  const hasActiveFilters = Boolean(search || priceFilter !== 'ALL' || statusFilter !== 'ALL');

  const handleResetFilters = () => {
    setSearch('');
    setPriceFilter('ALL');
    setStatusFilter('ALL');
    setSortBy('newest');
    setPage(1);
  };

  return (
    <div className="bg-white border border-[#E6D2C0] rounded-md p-5 sm:p-6 space-y-4 shadow-xs">
      <div>
        <h2 className="font-heading text-base font-bold text-[#4A2A1C]">
          {t('title.workshops')} ({filtered.length}/{events.length})
        </h2>
        <p className="text-xs text-[#7A5644]">
          {t('events.subtitle')}
        </p>
      </div>

      <DataTableToolbar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search workshop title or category..."
        filterValue={priceFilter}
        onFilterChange={(val) => {
          setPriceFilter(val);
          setPage(1);
        }}
        filterOptions={[
          { label: 'Free', value: 'FREE' },
          { label: 'Paid', value: 'PAID' },
        ]}
        filterLabel="All Ticket Types"
        secondaryFilterValue={statusFilter}
        onSecondaryFilterChange={(val) => {
          setStatusFilter(val);
          setPage(1);
        }}
        secondaryFilterOptions={[
          { label: 'Published', value: 'PUBLISHED' },
          { label: 'Draft', value: 'DRAFT' },
        ]}
        secondaryFilterLabel="All Statuses"
        sortValue={sortBy}
        onSortChange={(val) => {
          setSortBy(val);
          setPage(1);
        }}
        sortOptions={[
          { label: 'Latest Schedule', value: 'newest' },
          { label: 'Nearest Schedule', value: 'date_asc' },
          { label: 'Highest Price', value: 'price_desc' },
          { label: 'Most Registered', value: 'registrations_desc' },
        ]}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={handleResetFilters}
        rightAction={
          <div className="flex flex-wrap items-center gap-2">
            <ViewModeToggle
              value={viewMode}
              onChange={setViewMode}
              ariaLabel="Workshop list or grid view"
            />
            <Link
              href="/admin/events/scan"
              className="h-9 px-3.5 rounded-md bg-[#2A6E37] hover:bg-[#4A2A1C] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-2xs"
            >
              <ScanLine className="w-4 h-4" /> {t('events.scanQr')}
            </Link>
            <Link
              href="/admin/events/new"
              className="h-9 px-4 rounded-md bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-2xs"
            >
              <Plus className="w-4 h-4" /> {t('events.addWorkshop')}
            </Link>
          </div>
        }
      />

      <QueryStateBoundary
        isLoading={isLoading}
        isError={isError}
        error={error}
        onRetry={() => void refetch()}
        loadingLabel="Loading workshops..."
        empty={filtered.length === 0}
        emptyTitle="No workshops match the current filter."
        emptyAction={
          hasActiveFilters ? (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs font-semibold text-[#B05A26] hover:underline cursor-pointer"
            >
              Clear filters
            </button>
          ) : undefined
        }
      >
        {viewMode === 'list' ? (
          <WorkshopsListTable events={paginatedItems} onDelete={setDeletingEvent} />
        ) : (
          <WorkshopsGridCards events={paginatedItems} onDelete={setDeletingEvent} />
        )}

        <AdminPagination
          page={page}
          totalPages={totalPages}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          pageSizeOptions={[12, 24, 36]}
        />
      </QueryStateBoundary>

      <AdminConfirmDialog
        isOpen={Boolean(deletingEvent)}
        onClose={() => setDeletingEvent(null)}
        title={t('events.archiveTitle')}
        description={t('events.archiveDesc', { title: deletingEvent?.title || '' })}
        confirmLabel={t('events.archiveConfirm')}
        isLoading={deleteMutation.isPending}
        onConfirm={() => {
          if (!deletingEvent) return;
          deleteMutation.mutate(deletingEvent.id, {
            onSuccess: () => {
              toast.success(t('events.toast.archived'));
              setDeletingEvent(null);
            },
            onError: (err) => toast.error(extractApiError(err, t('events.toast.archiveFailed'))),
          });
        }}
      />
    </div>
  );
}

