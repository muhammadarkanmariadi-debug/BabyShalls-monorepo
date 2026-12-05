'use client';

import React, { useMemo, useState } from 'react';
import { Archive, Clock, Eye, Plus, Trash2, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  type AdminBroadcastItem,
  useAdminBroadcasts,
  useArchiveAdminBroadcast,
  useDeleteAdminBroadcast,
} from '@/hooks/useAdminBroadcasts';
import { extractApiError } from '@/lib/axios';
import { getNotificationCategoryMeta } from '@/lib/domain/notification-meta';
import { QueryStateBoundary } from '@/components/ui/QueryStateBoundary';
import { DataTableToolbar } from '@/components/admin/DataTableToolbar';
import { AdminConfirmDialog } from '@/components/admin/ui/AdminConfirmDialog';
import { AdminPagination, usePaginatedList } from '@/components/admin/ui/AdminPagination';
import { BroadcastComposerModal } from './BroadcastComposerModal';

const AUDIENCE_SHORT: Record<string, string> = {
  ALL_USERS: 'All Customers',
  OPTED_IN_USERS: 'Opt-In Users',
  CUSTOMERS_WITH_ORDERS: 'Past Buyers',
};

export function AdminBroadcastSection({ enabled }: { enabled: boolean }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');
  const [deleteTarget, setDeleteTarget] = useState<AdminBroadcastItem | null>(null);

  const { data: broadcasts = [], isLoading, isError, error, refetch } = useAdminBroadcasts(enabled);
  const archiveMutation = useArchiveAdminBroadcast();
  const deleteMutation = useDeleteAdminBroadcast();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = broadcasts.filter((b) => {
      if (categoryFilter !== 'ALL' && b.category !== categoryFilter) return false;
      if (q && !b.title.toLowerCase().includes(q) && !b.body.toLowerCase().includes(q)) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'oldest') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (sortBy === 'most_read') return b.readCount - a.readCount;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [broadcasts, search, categoryFilter, sortBy]);

  const { page, setPage, pageSize, setPageSize, totalItems, totalPages, paginatedItems } =
    usePaginatedList(filtered, 10);

  const hasActiveFilters = Boolean(search || categoryFilter !== 'ALL');
  const handleResetFilters = () => {
    setSearch('');
    setCategoryFilter('ALL');
    setSortBy('newest');
    setPage(1);
  };
  const handleArchive = async (item: AdminBroadcastItem) => {
    try {
      await archiveMutation.mutateAsync(item.id);
      toast.success(`"${item.title}" archived.`);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to archive broadcast.'));
    }
  };
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      toast.success('Broadcast notification deleted.');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to delete broadcast.'));
    }
  };

  return (
    <div className="bg-white border border-[#F2E4D6] rounded-md p-5 sm:p-6 space-y-4 shadow-xs">
      <div>
        <h2 className="font-heading text-base font-bold text-[#4A2A1C]">
          In-App Broadcast Notifications ({filtered.length}/{broadcasts.length})
        </h2>
        <p className="text-xs text-[#7A5644]">
          Publish promo alerts, workshop announcements, and store updates directly to customer
          notification centers.
        </p>
      </div>

      <DataTableToolbar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search notification title or message..."
        filterValue={categoryFilter}
        onFilterChange={(val) => {
          setCategoryFilter(val);
          setPage(1);
        }}
        filterOptions={[
          { label: 'Promo', value: 'PROMO' },
          { label: 'Workshop', value: 'EVENT' },
          { label: 'Store Info', value: 'INFO' },
          { label: 'System', value: 'SYSTEM' },
        ]}
        filterLabel="All Categories"
        sortValue={sortBy}
        onSortChange={(val) => {
          setSortBy(val);
          setPage(1);
        }}
        sortOptions={[
          { label: 'Newest Created', value: 'newest' },
          { label: 'Oldest', value: 'oldest' },
          { label: 'Most Read', value: 'most_read' },
        ]}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={handleResetFilters}
        rightAction={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="h-9 px-4 rounded-md bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" /> Create Notification
          </button>
        }
      />
      <QueryStateBoundary
        isLoading={isLoading}
        isError={isError}
        error={error}
        onRetry={() => void refetch()}
        loadingLabel="Loading broadcast notifications..."
        empty={filtered.length === 0}
        emptyTitle="No Broadcast Notifications"
        emptyDescription="Publish a promo or announcement to display it in customer dashboards."
      >
        <div className="divide-y divide-[#F2E4D6] text-xs border border-[#E6D2C0] rounded-md">
          {paginatedItems.map((item) => {
            const catMeta = getNotificationCategoryMeta(item.category);
            return (
              <div
                key={item.id}
                className="py-3.5 px-4 flex flex-wrap items-center justify-between gap-3 hover:bg-[#FFFBF5] transition-colors"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${catMeta.badgeClass}`}>
                      {catMeta.label}
                    </span>
                    <span className="font-bold text-[#4A2A1C] truncate">{item.title}</span>
                    {item.highlightCode && (
                      <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FFF6EA] border border-[#E6D2C0] text-[#B05A26]">
                        {item.highlightCode}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#7A5644] line-clamp-1">{item.body}</p>
                  <div className="text-[11px] text-[#7A5644] flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>
                        {item.effectiveStatus === 'SCHEDULED' ? 'Scheduled: ' : 'Published: '}
                        {new Date(item.publishedAt).toLocaleString('en-US')}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      <span>{AUDIENCE_SHORT[item.audience] || item.audience}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-[#4A2A1C]">
                      <Eye className="w-3 h-3 text-[#B05A26]" />
                      <span>Read by {item.readCount} user(s)</span>
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      item.effectiveStatus === 'PUBLISHED'
                        ? 'bg-[#DDF1E5] text-[#2A6E37] border border-[#82BC85]'
                        : item.effectiveStatus === 'SCHEDULED'
                          ? 'bg-[#FFF1C7] text-[#8A5A00] border border-[#F7C94B]'
                          : 'bg-[#FFF6EA] text-[#7A5644] border border-[#E6D2C0]'
                    }`}
                  >
                    {item.effectiveStatus}
                  </span>
                  {item.effectiveStatus !== 'ARCHIVED' && (
                    <button
                      type="button"
                      disabled={archiveMutation.isPending}
                      onClick={() => void handleArchive(item)}
                      title="Archive notification"
                      aria-label="Archive notification"
                      className="p-1.5 rounded border border-[#E6D2C0] text-[#7A5644] hover:text-[#4A2A1C] hover:bg-white cursor-pointer"
                    >
                      <Archive className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    title="Delete notification"
                    aria-label="Delete notification"
                    className="p-1.5 rounded border border-[#F5C2B8] text-[#C0392B] hover:bg-[#FDF0ED] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        <AdminPagination page={page} totalPages={totalPages} totalItems={totalItems} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
      </QueryStateBoundary>
      <BroadcastComposerModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
      <AdminConfirmDialog isOpen={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} onConfirm={() => void handleConfirmDelete()} title="Delete Broadcast Notification" description={`Delete "${deleteTarget?.title || ''}" permanently? Customers will no longer see this notification in their dashboard.`} confirmLabel="Delete Notification" isLoading={deleteMutation.isPending} />
    </div>
  );
}
