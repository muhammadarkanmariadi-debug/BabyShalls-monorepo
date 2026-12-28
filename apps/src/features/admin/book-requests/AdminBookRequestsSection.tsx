'use client';

import React, { useMemo, useState } from 'react';
import { Edit2, MessageCircle } from 'lucide-react';
import { AdminBookRequest, useAdminBookRequests } from '@/hooks/useAdminDashboard';
import { DataTableToolbar } from '@/components/admin/DataTableToolbar';
import { AdminPagination, usePaginatedList } from '@/components/admin/ui/AdminPagination';
import { CsvExportButton } from '@/components/admin/ui/CsvExportButton';
import { normalizeWhatsAppNumber } from '@/components/admin/ui/PhoneInput';
import { useAdminI18n } from '@/features/admin/i18n/AdminPreferencesContext';
import { BOOK_REQUEST_STATUS_OPTIONS, BookRequestReviewDrawer } from './BookRequestReviewDrawer';

const STATUS_BADGE_REQUEST: Record<AdminBookRequest['status'], string> = {
  PENDING: 'bg-[#FFF1C7] text-[#8A5A00] border border-[#F7C94B]',
  QUOTED: 'bg-[#DDF6F9] text-[#1F6B76] border border-[#8DDBE6]',
  ORDERED: 'bg-[#E4ECFB] text-[#3F5FA0] border border-[#92B2F3]',
  COMPLETED: 'bg-[#DDF1E5] text-[#2A6E37] border border-[#82BC85]',
};

export function AdminBookRequestsSection({ enabled }: { enabled: boolean }) {
  const { t } = useAdminI18n();
  const { data: requests = [], isLoading } = useAdminBookRequests(enabled);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');
  const [selected, setSelected] = useState<AdminBookRequest | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = requests.filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (q) {
        const match =
          r.title.toLowerCase().includes(q) ||
          (r.customerName || '').toLowerCase().includes(q) ||
          (r.authorPublisher || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'oldest') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (sortBy === 'title_asc') return a.title.localeCompare(b.title);
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [requests, search, statusFilter, sortBy]);

  const {
    page,
    setPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems,
  } = usePaginatedList(filtered, 10);

  const hasActiveFilters = Boolean(search || statusFilter !== 'ALL');

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setSortBy('newest');
    setPage(1);
  };

  return (
    <div className="bg-white border border-[#F2E4D6] rounded-md p-5 sm:p-6 space-y-4 shadow-xs">
      <div>
        <h2 className="font-heading text-base font-bold text-[#4A2A1C]">
          {t('title.requests')} ({filtered.length}/{requests.length})
        </h2>
        <p className="text-xs text-[#7A5644]">
          {t('requests.subtitle')}
        </p>
      </div>

      <DataTableToolbar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search book title, author, or requester..."
        filterValue={statusFilter}
        onFilterChange={(val) => {
          setStatusFilter(val);
          setPage(1);
        }}
        filterOptions={BOOK_REQUEST_STATUS_OPTIONS}
        filterLabel="All Statuses"
        sortValue={sortBy}
        onSortChange={(val) => {
          setSortBy(val);
          setPage(1);
        }}
        sortOptions={[
          { label: 'Newest', value: 'newest' },
          { label: 'Oldest', value: 'oldest' },
          { label: 'Book Title (A-Z)', value: 'title_asc' },
        ]}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={handleResetFilters}
        rightAction={
          <CsvExportButton
            endpoint="/admin/import-export/book-requests/export"
            filename="babyshalls-book-requests.csv"
          />
        }
      />

      {isLoading ? (
        <p className="text-xs text-[#7A5644] py-8 text-center">Loading book requests...</p>
      ) : filtered.length === 0 ? (
        <div className="py-10 text-center space-y-2">
          <p className="text-xs text-[#7A5644]">No Book Requests match the current filter.</p>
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
            {paginatedItems.map((req) => {
              const waDigits = normalizeWhatsAppNumber(req.whatsappNumber);
              return (
                <div
                  key={req.id}
                  className="py-3.5 px-4 flex flex-wrap items-center justify-between gap-3 hover:bg-[#FFFBF5] transition-colors"
                >
                  <div>
                    <div className="font-bold text-[#4A2A1C] text-sm">{req.title}</div>
                    <div className="text-[#7A5644] mt-0.5">
                      Requester: <strong className="text-[#4A2A1C]">{req.customerName || 'Customer'}</strong> ({req.whatsappNumber})
                      {req.authorPublisher ? ` • ${req.authorPublisher}` : ''}
                    </div>
                    {req.adminNotes && (
                      <div className="text-[11px] text-[#8E431A] mt-1.5 bg-[#FBE6D8] border border-[#EFA27A] px-2.5 py-1 rounded-md inline-block">
                        Staff Notes: {req.adminNotes}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] ${
                        STATUS_BADGE_REQUEST[req.status] || 'bg-[#F2E4D6] text-[#4A2A1C]'
                      }`}
                    >
                      {req.status}
                    </span>
                    <a
                      href={`https://wa.me/${waDigits}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#DDF1E5] text-[#2A6E37] border border-[#82BC85] font-semibold hover:bg-[#A7DBB8]/40 transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Chat
                    </a>
                    <button
                      type="button"
                      onClick={() => setSelected(req)}
                      aria-label={`Review ${req.title}`}
                      className="p-1.5 rounded-md border border-[#92B2F3] text-[#3F5FA0] hover:bg-[#E4ECFB] transition-colors cursor-pointer"
                      title="Details & Notes"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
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

      <BookRequestReviewDrawer request={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

