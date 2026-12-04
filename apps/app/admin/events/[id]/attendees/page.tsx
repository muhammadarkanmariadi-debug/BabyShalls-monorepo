'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, ScanLine } from 'lucide-react';
import { formatIDR } from '@/lib/utils';
import { useAdminGuard } from '@/hooks/useAuthGuard';
import { useAdminEvent, useAdminEventRegistrations } from '@/hooks/useAdminEvents';
import { QueryStateBoundary } from '@/components/ui/QueryStateBoundary';
import { DataTableToolbar } from '@/components/admin/DataTableToolbar';
import { AdminPagination, usePaginatedList } from '@/components/admin/ui/AdminPagination';
import { CsvExportButton } from '@/components/admin/ui/CsvExportButton';
import { AttendeesTable } from '@/features/admin/events/attendees/AttendeesTable';

export default function AdminEventAttendeesPage() {
  const params = useParams<{ id: string }>();
  const eventId = params?.id || null;
  const { isReady: ready } = useAdminGuard();

  const [search, setSearch] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [attendanceFilter, setAttendanceFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');

  const { data: event } = useAdminEvent(ready ? eventId : null);
  const {
    data: registrations = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useAdminEventRegistrations(ready ? eventId : null);

  const stats = useMemo(() => {
    let totalTickets = 0;
    let checkedIn = 0;
    let paidRevenue = 0;
    const unitPrice = event?.price ?? 0;

    for (const r of registrations) {
      const qty = r.ticketQuantity || 1;
      totalTickets += qty;
      if (r.status === 'CHECKED_IN') checkedIn += qty;
      if (r.paymentStatus === 'PAID') paidRevenue += unitPrice * qty;
    }

    return {
      totalTickets,
      checkedIn,
      notCheckedIn: Math.max(0, totalTickets - checkedIn),
      paidRevenue,
    };
  }, [registrations, event?.price]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = registrations.filter((r) => {
      if (paymentFilter !== 'ALL' && r.paymentStatus !== paymentFilter) return false;
      if (attendanceFilter !== 'ALL' && r.status !== attendanceFilter) return false;
      if (q) {
        const match =
          r.childName.toLowerCase().includes(q) ||
          r.participantName.toLowerCase().includes(q) ||
          (r.ticketCode || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'child_asc') return a.childName.localeCompare(b.childName);
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [registrations, search, paymentFilter, attendanceFilter, sortBy]);

  const {
    page,
    setPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems,
  } = usePaginatedList(filtered, 15);

  const hasActiveFilters = Boolean(search || paymentFilter !== 'ALL' || attendanceFilter !== 'ALL');

  const handleResetFilters = () => {
    setSearch('');
    setPaymentFilter('ALL');
    setAttendanceFilter('ALL');
    setSortBy('newest');
    setPage(1);
  };

  if (!ready) return null;

  return (
    <div className="min-h-screen bg-white text-[#4A2A1C] font-sans">
      <header className="h-[68px] bg-white border-b border-[#E6D2C0] px-4 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/admin?tab=workshops"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A5644] hover:text-[#B05A26] shrink-0"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </Link>
          <span className="text-[#E6D2C0]">|</span>
          <h1 className="font-heading text-lg font-bold text-[#4A2A1C] truncate">
            {event?.title || 'Attendees & Check-in'}
          </h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {eventId && (
            <CsvExportButton
              endpoint={`/admin/import-export/events/${eventId}/attendees/export`}
              filename={`event-attendees-${eventId.slice(0, 8)}.csv`}
              label="Export Attendees CSV"
            />
          )}
          <Link
            href="/admin/events/scan"
            className="h-9 px-4 rounded-md bg-[#2A6E37] hover:bg-[#4A2A1C] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
          >
            <ScanLine className="w-4 h-4" /> Scan QR Check-in
          </Link>
        </div>
      </header>

      <main className="max-w-[1200px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiBox label="Total Registered" value={`${stats.totalTickets} tickets`} />
          <KpiBox label="Checked In" value={`${stats.checkedIn}`} />
          <KpiBox label="Not Checked In" value={`${stats.notCheckedIn}`} />
          <KpiBox label="Total Revenue" value={formatIDR(stats.paidRevenue)} />
        </div>

        <div className="bg-white border border-[#F2E4D6] rounded-md p-6 space-y-4 shadow-xs">
          <h2 className="font-heading text-base font-bold text-[#4A2A1C]">
            Attendees List ({filtered.length}/{registrations.length})
          </h2>

          <DataTableToolbar
            searchValue={search}
            onSearchChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            searchPlaceholder="Search child name, parent, or ticket code..."
            filterValue={attendanceFilter}
            onFilterChange={(val) => {
              setAttendanceFilter(val);
              setPage(1);
            }}
            filterOptions={[
              { label: 'Registered', value: 'REGISTERED' },
              { label: 'Confirmed', value: 'CONFIRMED' },
              { label: 'Checked In', value: 'CHECKED_IN' },
            ]}
            filterLabel="All Attendance"
            secondaryFilterValue={paymentFilter}
            onSecondaryFilterChange={(val) => {
              setPaymentFilter(val);
              setPage(1);
            }}
            secondaryFilterOptions={[
              { label: 'Free', value: 'FREE' },
              { label: 'Paid', value: 'PAID' },
              { label: 'Pending', value: 'PENDING' },
            ]}
            secondaryFilterLabel="All Payments"
            sortValue={sortBy}
            onSortChange={(val) => {
              setSortBy(val);
              setPage(1);
            }}
            sortOptions={[
              { label: 'Newest Registered', value: 'newest' },
              { label: 'Child Name (A-Z)', value: 'child_asc' },
            ]}
            hasActiveFilters={hasActiveFilters}
            onResetFilters={handleResetFilters}
          />

          <QueryStateBoundary
            isLoading={isLoading}
            isError={isError}
            error={error}
            onRetry={() => void refetch()}
            empty={filtered.length === 0}
            emptyTitle="No attendees registered yet."
            loadingLabel="Loading attendee data..."
          >
            <AttendeesTable registrations={paginatedItems} />

            <AdminPagination
              page={page}
              totalPages={totalPages}
              totalItems={totalItems}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[15, 30, 50]}
            />
          </QueryStateBoundary>
        </div>
      </main>
    </div>
  );
}

function KpiBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white border border-[#F2E4D6] rounded-md p-4 shadow-xs">
      <p className="text-xs text-[#7A5644]">{label}</p>
      <p className="mt-1.5 font-heading text-xl font-bold text-[#4A2A1C] tabular-nums">{value}</p>
    </div>
  );
}
