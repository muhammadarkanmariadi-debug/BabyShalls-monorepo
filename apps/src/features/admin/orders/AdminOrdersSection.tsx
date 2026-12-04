'use client';

import React, { useMemo, useState } from 'react';
import { Truck } from 'lucide-react';
import { type AdminOrder, useAdminOrders } from '@/hooks/useAdminDashboard';
import { useLogisticsQuota } from '@/hooks/useShipping';
import { mapAdminOrderToReceiptData } from '@/lib/domain/receipt-mapper';
import { DataTableToolbar } from '@/components/admin/DataTableToolbar';
import { AdminPagination, usePaginatedList } from '@/components/admin/ui/AdminPagination';
import { CsvExportButton } from '@/components/admin/ui/CsvExportButton';
import { SellerStatusTabs } from '@/components/admin/ui/SellerStatusTabs';
import { OrderReceiptModal } from '@/components/receipt/OrderReceiptModal';
import { QueryStateBoundary } from '@/components/ui/QueryStateBoundary';
import { COURIER_OPTIONS, getOrderCustomerName } from './constants';
import { OrderDetailDrawer } from './OrderDetailDrawer';
import { OrdersTable } from './OrdersTable';
import { OrderTrackingDrawer } from './OrderTrackingDrawer';
import { OrderWaybillDrawer } from './OrderWaybillDrawer';

interface AdminOrdersSectionProps {
  enabled: boolean;
  initialStatusFilter?: string;
}

export function AdminOrdersSection({
  enabled,
  initialStatusFilter = 'ALL',
}: AdminOrdersSectionProps) {
  const { data: orders = [], isLoading, isError, error, refetch } = useAdminOrders(enabled);
  const { data: quotaStats } = useLogisticsQuota(enabled);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter || 'ALL');
  const [courierFilter, setCourierFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');

  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [waybillModalOrder, setWaybillModalOrder] = useState<AdminOrder | null>(null);
  const [trackingTarget, setTrackingTarget] = useState<{ courier: string; waybill: string } | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<AdminOrder | null>(null);

  const statusCounts = useMemo(() => {
    let unpaid = 0;
    let toProcess = 0;
    let shipped = 0;
    let completed = 0;
    let cancelled = 0;
    for (const ord of orders) {
      if (ord.status === 'PENDING_PAYMENT') unpaid += 1;
      else if (ord.status === 'PAID' || ord.status === 'PROCESSING') toProcess += 1;
      else if (ord.status === 'SHIPPED') shipped += 1;
      else if (ord.status === 'COMPLETED') completed += 1;
      else if (ord.status === 'CANCELLED') cancelled += 1;
    }
    return { all: orders.length, unpaid, toProcess, shipped, completed, cancelled };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = orders.filter((ord) => {
      if (statusFilter === 'TO_SHIP') {
        if (ord.status !== 'PAID' && ord.status !== 'PROCESSING') return false;
      } else if (statusFilter !== 'ALL' && ord.status !== statusFilter) {
        return false;
      }
      if (courierFilter !== 'ALL' && (ord.courierCode || '').toLowerCase() !== courierFilter) {
        return false;
      }
      if (q) {
        const customer = getOrderCustomerName(ord);
        const match =
          ord.orderNumber.toLowerCase().includes(q) ||
          customer.toLowerCase().includes(q) ||
          (ord.waybillNumber || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'oldest') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      if (sortBy === 'total_desc') return b.grandTotal - a.grandTotal;
      if (sortBy === 'total_asc') return a.grandTotal - b.grandTotal;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [orders, search, statusFilter, courierFilter, sortBy]);

  const { page, setPage, pageSize, setPageSize, totalItems, totalPages, paginatedItems } =
    usePaginatedList(filteredOrders, 10);

  const hasActiveFilters = Boolean(search || statusFilter !== 'ALL' || courierFilter !== 'ALL');

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setCourierFilter('ALL');
    setSortBy('newest');
    setPage(1);
  };

  return (
    <div className="bg-white border border-[#F2E4D6] rounded-md p-5 sm:p-6 space-y-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-heading text-base font-bold text-[#4A2A1C]">
            Incoming Orders ({filteredOrders.length}/{orders.length})
          </h2>
          <p className="text-xs text-[#7A5644]">
            Monitor Midtrans payments, enter shipping waybills, &amp; track shipments from Malang.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {quotaStats && (
            <span className="text-[11px] font-bold text-[#8A5A00] px-3 py-1 rounded-full bg-[#FFF1C7] border border-[#F7C94B]">
              BinderByte Waybill Quota: {quotaStats.binderByte.remaining.toLocaleString('en-US')} /{' '}
              {quotaStats.binderByte.totalQuota.toLocaleString('en-US')}
            </span>
          )}
          <span className="text-xs font-bold text-[#2A6E37] inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DDF1E5] border border-[#82BC85]">
            <Truck className="w-3.5 h-3.5" /> Malang Hub Origin
          </span>
        </div>
      </div>

      <SellerStatusTabs
        value={statusFilter}
        onChange={(nextVal) => {
          setStatusFilter(nextVal);
          setPage(1);
        }}
        tabs={[
          { label: 'All', value: 'ALL', count: statusCounts.all },
          { label: 'Unpaid', value: 'PENDING_PAYMENT', count: statusCounts.unpaid },
          { label: 'To Process', value: 'TO_SHIP', count: statusCounts.toProcess },
          { label: 'Shipped', value: 'SHIPPED', count: statusCounts.shipped },
          { label: 'Completed', value: 'COMPLETED', count: statusCounts.completed },
          { label: 'Cancelled', value: 'CANCELLED', count: statusCounts.cancelled },
        ]}
      />

      <DataTableToolbar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search Order ID, customer, or waybill..."
        filterValue={courierFilter}
        onFilterChange={(val) => {
          setCourierFilter(val);
          setPage(1);
        }}
        filterOptions={COURIER_OPTIONS}
        filterLabel="All Couriers"
        sortValue={sortBy}
        onSortChange={(val) => {
          setSortBy(val);
          setPage(1);
        }}
        sortOptions={[
          { label: 'Newest', value: 'newest' },
          { label: 'Oldest', value: 'oldest' },
          { label: 'Highest Amount', value: 'total_desc' },
          { label: 'Lowest Amount', value: 'total_asc' },
        ]}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={handleResetFilters}
        rightAction={
          <CsvExportButton
            endpoint="/admin/import-export/orders/export"
            filename="babyshalls-orders.csv"
          />
        }
      />

      <QueryStateBoundary
        isLoading={isLoading}
        isError={isError}
        error={error}
        onRetry={() => void refetch()}
        loadingLabel="Loading orders..."
        empty={filteredOrders.length === 0}
        emptyTitle="No orders match the current filter."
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
        <OrdersTable
          orders={paginatedItems}
          onOpenWaybill={setWaybillModalOrder}
          onTrackWaybill={setTrackingTarget}
          onOpenReceipt={setReceiptOrder}
          onOpenDetail={setSelectedOrder}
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

      <OrderWaybillDrawer
        order={waybillModalOrder}
        onClose={() => setWaybillModalOrder(null)}
      />

      <OrderTrackingDrawer
        target={trackingTarget}
        onClose={() => setTrackingTarget(null)}
      />

      <OrderDetailDrawer
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onOpenReceipt={setReceiptOrder}
      />

      <OrderReceiptModal
        order={receiptOrder ? mapAdminOrderToReceiptData(receiptOrder) : null}
        onClose={() => setReceiptOrder(null)}
      />
    </div>
  );
}

