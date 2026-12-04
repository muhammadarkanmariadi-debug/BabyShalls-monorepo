'use client';

import React, { useMemo, useState } from 'react';
import { Clock, Plus } from 'lucide-react';
import { useAdminBroadcasts } from '@/hooks/useAdminBroadcasts';
import { QueryStateBoundary } from '@/components/ui/QueryStateBoundary';
import { DataTableToolbar } from '@/components/admin/DataTableToolbar';
import { AdminPagination, usePaginatedList } from '@/components/admin/ui/AdminPagination';
import { BroadcastComposerModal } from './BroadcastComposerModal';

export function AdminBroadcastSection({ enabled }: { enabled: boolean }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');

  const { data: logs = [], isLoading, isError, error, refetch } = useAdminBroadcasts(enabled);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = logs.filter((l) => {
      if (typeFilter !== 'ALL' && l.type !== typeFilter) return false;
      if (q && !l.subject.toLowerCase().includes(q)) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'oldest') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (sortBy === 'recipients_desc') return b.recipientCount - a.recipientCount;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [logs, search, typeFilter, sortBy]);

  const {
    page,
    setPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems,
  } = usePaginatedList(filteredLogs, 10);

  const hasActiveFilters = Boolean(search || typeFilter !== 'ALL');

  const handleResetFilters = () => {
    setSearch('');
    setTypeFilter('ALL');
    setSortBy('newest');
    setPage(1);
  };

  return (
    <div className="bg-white border border-[#F2E4D6] rounded-md p-5 sm:p-6 space-y-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-heading text-base font-bold text-[#4A2A1C]">
            Email Broadcast &amp; Logs ({filteredLogs.length}/{logs.length})
          </h2>
          <p className="text-xs text-[#7A5644]">
            Send promo bulletins or store news to opt-in subscribers using the Rich-Text Editor.
          </p>
        </div>
      </div>

      <DataTableToolbar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search broadcast email subject..."
        filterValue={typeFilter}
        onFilterChange={(val) => {
          setTypeFilter(val);
          setPage(1);
        }}
        filterOptions={[
          { label: 'Promo', value: 'PROMO' },
          { label: 'Event', value: 'EVENT' },
          { label: 'Custom', value: 'CUSTOM' },
        ]}
        filterLabel="All Types"
        sortValue={sortBy}
        onSortChange={(val) => {
          setSortBy(val);
          setPage(1);
        }}
        sortOptions={[
          { label: 'Newest Sent', value: 'newest' },
          { label: 'Oldest', value: 'oldest' },
          { label: 'Most Recipients', value: 'recipients_desc' },
        ]}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={handleResetFilters}
        rightAction={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="h-9 px-4 rounded-md bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" /> Compose Broadcast Email
          </button>
        }
      />

      {isError && (
        <QueryStateBoundary isLoading={false} isError={isError} error={error} onRetry={() => void refetch()}>
          {null}
        </QueryStateBoundary>
      )}
      {isLoading ? (
        <p className="text-xs text-[#7A5644] py-8 text-center">Loading broadcast logs...</p>
      ) : filteredLogs.length === 0 ? (
        <div className="py-10 text-center space-y-2">
          <p className="text-xs text-[#7A5644]">No broadcast email logs match the current filter.</p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs font-semibold text-[#B05A26] hover:underline cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="divide-y divide-[#F2E4D6] text-xs border border-[#E6D2C0] rounded-md">
            {paginatedItems.map((log) => (
              <div
                key={log.id}
                className="py-3 px-4 flex flex-wrap items-center justify-between gap-3 hover:bg-[#FFFBF5] transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-[#FFF6EA] border border-[#E6D2C0] text-[10px] font-bold text-[#4A2A1C]">
                      {log.type}
                    </span>
                    <span className="font-bold text-[#4A2A1C]">{log.subject}</span>
                  </div>
                  <div className="text-[11px] text-[#7A5644] flex items-center gap-1.5 mt-1">
                    <Clock className="w-3 h-3" />
                    <span>{new Date(log.createdAt).toLocaleString('en-US')}</span>
                    <span>• {log.sentCount}/{log.recipientCount} sent</span>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    log.status === 'SENT'
                      ? 'bg-[#DDF1E5] text-[#2A6E37] border border-[#82BC85]'
                      : log.status === 'FAILED'
                        ? 'bg-[#FDF0ED] text-[#C0392B] border border-[#F5C2B8]'
                        : 'bg-[#FFF1C7] text-[#8A5A00] border border-[#F7C94B]'
                  }`}
                >
                  {log.status}
                </span>
              </div>
            ))}
          </div>

          <AdminPagination
            page={page}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </>
      )}

      <BroadcastComposerModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}

