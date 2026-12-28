'use client';

import React, { useMemo, useState } from 'react';
import { Truck } from 'lucide-react';
import { type AdminOrder, useAdminOrders } from '@/hooks/useAdminDashboard';
import { useAdminResolutions } from '@/hooks/useAdminResolutions';
import { useLogisticsQuota } from '@/hooks/useShipping';
import { mapAdminOrderToReceiptData } from '@/lib/domain/receipt-mapper';
import { DataTableToolbar } from '@/components/admin/DataTableToolbar';
import { AdminPagination, usePaginatedList } from '@/components/admin/ui/AdminPagination';
import { CsvExportButton } from '@/components/admin/ui/CsvExportButton';
import { SellerStatusTabs } from '@/components/admin/ui/SellerStatusTabs';
import { OrderReceiptModal } from '@/components/receipt/OrderReceiptModal';
import { QueryStateBoundary } from '@/components/ui/QueryStateBoundary';
import { useAdminI18n } from '@/features/admin/i18n/AdminPreferencesContext';
import { AdminResolutionsPanel } from './AdminResolutionsPanel';
import { COURIER_OPTIONS } from './constants';
import { OrderDetailDrawer } from './OrderDetailDrawer';
import { OrdersTable } from './OrdersTable';
import { OrderTrackingDrawer } from './OrderTrackingDrawer';
import { OrderWaybillDrawer } from './OrderWaybillDrawer';
import { useAdminOrdersFilters } from './useAdminOrdersFilters';

interface AdminOrdersSectionProps {
  enabled: boolean;
  initialStatusFilter?: string;
}

export function AdminOrdersSection({
  enabled,
  initialStatusFilter = 'ALL',
}: AdminOrdersSectionProps) {
  const { t } = useAdminI18n();
  const { data: orders = [], isLoading, isError, error, refetch } = useAdminOrders(enabled);
  const { data: resolutions = [] } = useAdminResolutions(enabled);
  const { data: quotaStats } = useLogisticsQuota(enabled);

  const [sectionTab, setSectionTab] = useState<'orders' | 'resolutions'>('orders');
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [waybillModalOrder, setWaybillModalOrder] = useState<AdminOrder | null>(null);
  const [trackingTarget, setTrackingTarget] = useState<{ courier: string; waybill: string } | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<AdminOrder | null>(null);

  const f = useAdminOrdersFilters(orders, initialStatusFilter);
  const pendingResolutionCount = useMemo(
    () =>
      resolutions.filter((r) =>
        ['PENDING_REVIEW', 'RETURN_SHIPPED', 'RETURN_RECEIVED', 'AUTO_REFUND_NEEDED'].includes(r.status)
      ).length,
    [resolutions]
  );

  const { page, setPage, pageSize, setPageSize, totalItems, totalPages, paginatedItems } =
    usePaginatedList(f.filteredOrders, 10);

  const handleResetFilters = () => {
    f.resetFilters();
    setPage(1);
  };

  return (
    <div className="bg-white border border-[#F2E4D6] rounded-md p-5 sm:p-6 space-y-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-heading text-base font-bold text-[#4A2A1C]">
            {t('title.orders')} ({f.filteredOrders.length}/{orders.length})
          </h2>
          <p className="text-xs text-[#7A5644]">
            {t('orders.subtitle')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-[#E6D2C0] p-0.5 bg-[#FFFBF5] text-xs">
            <button
              type="button"
              onClick={() => setSectionTab('orders')}
              className={`px-3 py-1.5 rounded-sm font-semibold cursor-pointer ${
                sectionTab === 'orders' ? 'bg-[#B05A26] text-white' : 'text-[#7A5644]'
              }`}
            >
              Orders ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => setSectionTab('resolutions')}
              className={`px-3 py-1.5 rounded-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                sectionTab === 'resolutions' ? 'bg-[#B05A26] text-white' : 'text-[#7A5644]'
              }`}
            >
              <span>Cancel &amp; Refund</span>
              {pendingResolutionCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FDF0ED] text-[#C0392B]">
                  {pendingResolutionCount}
                </span>
              )}
            </button>
          </div>
          {quotaStats && (
            <span className="text-[0.6875rem] font-bold text-[#8A5A00] px-3 py-1 rounded-full bg-[#FFF1C7] border border-[#F7C94B]">
              {t('orders.quotaLabel', {
                remaining: quotaStats.binderByte.remaining.toLocaleString('en-US'),
                limit: quotaStats.binderByte.totalQuota.toLocaleString('en-US'),
              })}
            </span>
          )}
          <span className="text-xs font-bold text-[#2A6E37] inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DDF1E5] border border-[#82BC85]">
            <Truck className="w-3.5 h-3.5" /> Malang Hub Origin
          </span>
        </div>
      </div>

      {sectionTab === 'resolutions' ? (
        <AdminResolutionsPanel enabled={enabled} />
      ) : (
        <>
          <SellerStatusTabs
            value={f.statusFilter}
            onChange={(nextVal) => {
              f.setStatusFilter(nextVal);
              setPage(1);
            }}
            tabs={[
              { label: t('orders.tab.all'), value: 'ALL', count: f.statusCounts.all },
              { label: t('orders.tab.pendingPayment'), value: 'PENDING_PAYMENT', count: f.statusCounts.unpaid },
              { label: t('orders.tab.paid'), value: 'TO_SHIP', count: f.statusCounts.toProcess },
              { label: t('orders.tab.shipped'), value: 'SHIPPED', count: f.statusCounts.shipped },
              { label: t('orders.tab.completed'), value: 'COMPLETED', count: f.statusCounts.completed },
              { label: t('orders.tab.cancelled'), value: 'CANCELLED', count: f.statusCounts.cancelled },
            ]}
          />

          <DataTableToolbar
            searchValue={f.search}
            onSearchChange={(val) => {
              f.setSearch(val);
              setPage(1);
            }}
            searchPlaceholder={t('orders.searchPlaceholder')}
            filterValue={f.courierFilter}
            onFilterChange={(val) => {
              f.setCourierFilter(val);
              setPage(1);
            }}
            filterOptions={COURIER_OPTIONS}
            filterLabel="All Couriers"
            sortValue={f.sortBy}
            onSortChange={(val) => {
              f.setSortBy(val);
              setPage(1);
            }}
            sortOptions={[
              { label: 'Newest', value: 'newest' },
              { label: 'Oldest', value: 'oldest' },
              { label: 'Highest Amount', value: 'total_desc' },
              { label: 'Lowest Amount', value: 'total_asc' },
            ]}
            hasActiveFilters={f.hasActiveFilters}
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
            loadingLabel={t('common.loading')}
            empty={f.filteredOrders.length === 0}
            emptyTitle={t('orders.empty')}
            emptyAction={
              f.hasActiveFilters ? (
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
        </>
      )}

      <OrderWaybillDrawer order={waybillModalOrder} onClose={() => setWaybillModalOrder(null)} />
      <OrderTrackingDrawer target={trackingTarget} onClose={() => setTrackingTarget(null)} />
      <OrderDetailDrawer order={selectedOrder} onClose={() => setSelectedOrder(null)} onOpenReceipt={setReceiptOrder} />
      <OrderReceiptModal order={receiptOrder ? mapAdminOrderToReceiptData(receiptOrder) : null} onClose={() => setReceiptOrder(null)} />
    </div>
  );
}
