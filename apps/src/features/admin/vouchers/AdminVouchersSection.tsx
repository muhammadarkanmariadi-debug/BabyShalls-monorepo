'use client';

import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import type { CouponDto } from '@/hooks/useCoupons';
import {
  useAdminCoupons,
  useDeleteCoupon,
  useUpdateCoupon,
} from '@/hooks/useAdminCoupons';
import { extractApiError } from '@/lib/axios';
import { DataTableToolbar } from '@/components/admin/DataTableToolbar';
import { AdminConfirmDialog } from '@/components/admin/ui/AdminConfirmDialog';
import { AdminPagination, usePaginatedList } from '@/components/admin/ui/AdminPagination';
import { QueryStateBoundary } from '@/components/ui/QueryStateBoundary';
import { VoucherFormModal } from './VoucherFormModal';
import { VouchersList } from './VouchersList';

const DISCOUNT_TYPE_FILTER_OPTIONS = [
  { label: 'Fixed Amount', value: 'FIXED_AMOUNT' },
  { label: 'Percentage', value: 'PERCENTAGE' },
  { label: 'Shipping Subsidy', value: 'SHIPPING_SUBSIDY' },
];

export function AdminVouchersSection({ enabled }: { enabled: boolean }) {
  const { data: vouchers = [], isLoading, isError, error, refetch } = useAdminCoupons(enabled);
  const updateMutation = useUpdateCoupon();
  const deleteMutation = useDeleteCoupon();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CouponDto | null>(null);
  const [deletingCoupon, setDeletingCoupon] = useState<CouponDto | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = vouchers.filter((v) => {
      if (statusFilter === 'ACTIVE' && !v.isActive) return false;
      if (statusFilter === 'INACTIVE' && v.isActive) return false;
      if (typeFilter !== 'ALL' && v.discountType !== typeFilter) return false;
      if (q && !v.code.toLowerCase().includes(q) && !(v.description || '').toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'code_asc') return a.code.localeCompare(b.code);
      if (sortBy === 'used_desc') return (b.usedCount ?? 0) - (a.usedCount ?? 0);
      return 0;
    });
  }, [vouchers, search, statusFilter, typeFilter, sortBy]);

  const { page, setPage, pageSize, setPageSize, totalItems, totalPages, paginatedItems } =
    usePaginatedList(filtered, 10);

  const hasActiveFilters = Boolean(search || statusFilter !== 'ALL' || typeFilter !== 'ALL');

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setTypeFilter('ALL');
    setSortBy('newest');
    setPage(1);
  };

  const openModal = (coupon: CouponDto | null) => {
    setEditing(coupon);
    setModalOpen(true);
  };

  const handleToggleActive = (v: CouponDto) => {
    updateMutation.mutate(
      { id: v.id, data: { isActive: !v.isActive } },
      {
        onSuccess: () =>
          toast.success(`Coupon ${v.code} ${!v.isActive ? 'activated' : 'deactivated'}.`),
        onError: (err) => toast.error(extractApiError(err, 'Failed to update coupon status.')),
      }
    );
  };

  return (
    <div className="bg-white border border-[#F2E4D6] rounded-md p-5 sm:p-6 space-y-4 shadow-xs">
      <div>
        <h2 className="font-heading text-base font-bold text-[#4A2A1C]">
          Coupons &amp; Vouchers Management ({filtered.length}/{vouchers.length})
        </h2>
        <p className="text-xs text-[#7A5644]">
          Manage fixed discount promos, percentage discounts, &amp; store shipping subsidies.
        </p>
      </div>

      <DataTableToolbar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search coupon code or description..."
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
        secondaryFilterValue={typeFilter}
        onSecondaryFilterChange={(val) => {
          setTypeFilter(val);
          setPage(1);
        }}
        secondaryFilterOptions={DISCOUNT_TYPE_FILTER_OPTIONS}
        secondaryFilterLabel="All Discount Types"
        sortValue={sortBy}
        onSortChange={(val) => {
          setSortBy(val);
          setPage(1);
        }}
        sortOptions={[
          { label: 'Newest', value: 'newest' },
          { label: 'Code (A-Z)', value: 'code_asc' },
          { label: 'Most Used', value: 'used_desc' },
        ]}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={handleResetFilters}
        rightAction={
          <button
            type="button"
            onClick={() => openModal(null)}
            className="h-9 px-4 rounded-md bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
          >
            <Plus className="w-4 h-4" /> Add Coupon
          </button>
        }
      />

      <QueryStateBoundary
        isLoading={isLoading}
        isError={isError}
        error={error}
        onRetry={() => void refetch()}
        loadingLabel="Loading coupons..."
        empty={filtered.length === 0}
        emptyTitle="No coupons match the current filter."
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
        <VouchersList
          vouchers={paginatedItems}
          onToggleActive={handleToggleActive}
          onEdit={openModal}
          onDelete={setDeletingCoupon}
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

      <VoucherFormModal
        isOpen={modalOpen}
        editing={editing}
        onClose={() => setModalOpen(false)}
      />

      <AdminConfirmDialog
        isOpen={Boolean(deletingCoupon)}
        onClose={() => setDeletingCoupon(null)}
        title={`Delete coupon ${deletingCoupon?.code || ''}?`}
        description="This promo coupon will be permanently removed and customers will no longer be able to redeem it."
        confirmLabel="Delete Coupon"
        isLoading={deleteMutation.isPending}
        onConfirm={() => {
          if (!deletingCoupon) return;
          deleteMutation.mutate(deletingCoupon.id, {
            onSuccess: () => {
              toast.success(`Coupon ${deletingCoupon.code} deleted.`);
              setDeletingCoupon(null);
            },
            onError: (err) => toast.error(extractApiError(err, 'Failed to delete coupon.')),
          });
        }}
      />
    </div>
  );
}

