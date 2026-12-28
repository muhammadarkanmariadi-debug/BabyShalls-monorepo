'use client';

import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  type AdminShortlink,
  useAdminShortlinks,
  useDeleteShortlink,
  useUpdateShortlink,
} from '@/hooks/useAdminShortlinks';
import { extractApiError } from '@/lib/axios';
import { DataTableToolbar } from '@/components/admin/DataTableToolbar';
import { AdminConfirmDialog } from '@/components/admin/ui/AdminConfirmDialog';
import { AdminPagination, usePaginatedList } from '@/components/admin/ui/AdminPagination';
import { QueryStateBoundary } from '@/components/ui/QueryStateBoundary';
import { useAdminI18n } from '@/features/admin/i18n/AdminPreferencesContext';
import { ShortlinkGeneratorCard } from './ShortlinkGeneratorCard';
import { ShortlinkEditModal, ShortlinkQrModal } from './ShortlinkModals';
import { ShortlinksTable } from './ShortlinksTable';

export function AdminShortlinksSection({ enabled }: { enabled: boolean }) {
  const { t } = useAdminI18n();
  const { data: links = [], isLoading, isError, error, refetch } = useAdminShortlinks(enabled);
  const updateMutation = useUpdateShortlink();
  const deleteMutation = useDeleteShortlink();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');

  const [qrLink, setQrLink] = useState<AdminShortlink | null>(null);
  const [editingLink, setEditingLink] = useState<AdminShortlink | null>(null);
  const [deletingLink, setDeletingLink] = useState<AdminShortlink | null>(null);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://babyshalls.com';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = links.filter((item) => {
      if (statusFilter === 'ACTIVE' && !item.isActive) return false;
      if (statusFilter === 'INACTIVE' && item.isActive) return false;
      if (q) {
        const match =
          item.code.toLowerCase().includes(q) ||
          item.targetUrl.toLowerCase().includes(q) ||
          (item.title || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'clicks_desc') return (b.clicks ?? 0) - (a.clicks ?? 0);
      if (sortBy === 'code_asc') return a.code.localeCompare(b.code);
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [links, search, statusFilter, sortBy]);

  const { page, setPage, pageSize, setPageSize, totalItems, totalPages, paginatedItems } =
    usePaginatedList(filtered, 10);

  const hasActiveFilters = Boolean(search || statusFilter !== 'ALL');

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setSortBy('newest');
    setPage(1);
  };

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(`${origin}/babyshalls/${code}`);
      toast.success(t('common.copied'));
    } catch {
      toast.error(t('common.somethingWrong'));
    }
  };

  const handleToggleActive = async (item: AdminShortlink) => {
    try {
      await updateMutation.mutateAsync({ id: item.id, isActive: !item.isActive });
      toast.success(
        `Shortlink /babyshalls/${item.code} ${!item.isActive ? 'activated' : 'deactivated'}.`
      );
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update shortlink status.'));
    }
  };

  return (
    <div className="space-y-5">
      <ShortlinkGeneratorCard origin={origin} />

      <div className="bg-white border border-[#F2E4D6] rounded-md p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="flex items-center justify-between">
          <h3 className="font-heading text-base font-bold text-[#4A2A1C]">
            {t('title.shortlinks')} ({filtered.length}/{links.length})
          </h3>
        </div>

        <DataTableToolbar
          searchValue={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder="Search code, title, or destination URL..."
          filterValue={statusFilter}
          onFilterChange={(val) => {
            setStatusFilter(val);
            setPage(1);
          }}
          filterOptions={[
            { label: 'Active', value: 'ACTIVE' },
            { label: 'Inactive', value: 'INACTIVE' },
          ]}
          filterLabel="All Statuses"
          sortValue={sortBy}
          onSortChange={(val) => {
            setSortBy(val);
            setPage(1);
          }}
          sortOptions={[
            { label: 'Newest', value: 'newest' },
            { label: 'Most Clicks', value: 'clicks_desc' },
            { label: 'Slug (A-Z)', value: 'code_asc' },
          ]}
          hasActiveFilters={hasActiveFilters}
          onResetFilters={handleResetFilters}
        />

        <QueryStateBoundary
          isLoading={isLoading}
          isError={isError}
          error={error}
          onRetry={() => void refetch()}
          loadingLabel="Loading shortlinks..."
          empty={filtered.length === 0}
          emptyTitle="No shortlinks match the current filter."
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
          <ShortlinksTable
            links={paginatedItems}
            onToggleActive={(item) => void handleToggleActive(item)}
            onCopy={(code) => void handleCopy(code)}
            onOpenQr={setQrLink}
            onEdit={setEditingLink}
            onDelete={setDeletingLink}
          />

          <AdminPagination
            page={page}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </QueryStateBoundary>
      </div>

      <ShortlinkEditModal link={editingLink} onClose={() => setEditingLink(null)} />
      <ShortlinkQrModal link={qrLink} origin={origin} onClose={() => setQrLink(null)} />

      <AdminConfirmDialog
        isOpen={Boolean(deletingLink)}
        onClose={() => setDeletingLink(null)}
        title={t('shortlinks.archiveTitle')}
        description={t('shortlinks.archiveDesc', { code: deletingLink?.code || '' })}
        confirmLabel={t('common.archive')}
        isLoading={deleteMutation.isPending}
        onConfirm={() => {
          if (!deletingLink) return;
          deleteMutation.mutate(deletingLink.id, {
            onSuccess: () => {
              toast.success(t('shortlinks.toast.archived'));
              setDeletingLink(null);
            },
            onError: (err) => toast.error(extractApiError(err, t('shortlinks.toast.archiveFailed'))),
          });
        }}
      />
    </div>
  );
}

