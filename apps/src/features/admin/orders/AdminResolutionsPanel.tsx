'use client';

import React, { useMemo, useState } from 'react';
import { Clock, Eye, RotateCcw } from 'lucide-react';
import { type AdminResolutionItem, useAdminResolutions } from '@/hooks/useAdminResolutions';
import { formatIDR } from '@/lib/utils';
import { AdminPagination, usePaginatedList } from '@/components/admin/ui/AdminPagination';
import { SellerStatusTabs } from '@/components/admin/ui/SellerStatusTabs';
import { QueryStateBoundary } from '@/components/ui/QueryStateBoundary';
import { AdminResolutionDrawer } from './AdminResolutionDrawer';

interface AdminResolutionsPanelProps {
  enabled: boolean;
}

const STATUS_BADGE: Record<string, string> = {
  PENDING_REVIEW: 'bg-[#FFF1C7] text-[#8A5A00] border border-[#F7C94B]',
  AUTO_REFUND_NEEDED: 'bg-[#FDF0ED] text-[#C0392B] border border-[#F5C2B8]',
  APPROVED_AWAITING_RETURN: 'bg-[#FBE6D8] text-[#B05A26] border border-[#EFA27A]',
  RETURN_SHIPPED: 'bg-[#E4ECFB] text-[#3F5FA0] border border-[#92B2F3]',
  RETURN_RECEIVED: 'bg-[#DDF6F9] text-[#1F6B76] border border-[#8DDBE6]',
  REFUND_PROCESSING: 'bg-[#E4ECFB] text-[#3F5FA0] border border-[#92B2F3]',
  REFUNDED: 'bg-[#DDF1E5] text-[#2A6E37] border border-[#82BC85]',
  REJECTED: 'bg-[#FDF0ED] text-[#C0392B] border border-[#F5C2B8]',
};

export function AdminResolutionsPanel({ enabled }: AdminResolutionsPanelProps) {
  const { data: items = [], isLoading, isError, error, refetch } = useAdminResolutions(enabled);
  const [filter, setFilter] = useState('ALL');
  const [selected, setSelected] = useState<AdminResolutionItem | null>(null);

  const counts = useMemo(() => {
    let pending = 0;
    let awaitingReturn = 0;
    let readyToRefund = 0;
    let resolved = 0;
    for (const r of items) {
      if (r.status === 'PENDING_REVIEW' || r.status === 'AUTO_REFUND_NEEDED') pending += 1;
      else if (r.status === 'APPROVED_AWAITING_RETURN' || r.status === 'RETURN_SHIPPED') awaitingReturn += 1;
      else if (r.status === 'RETURN_RECEIVED' || r.status === 'REFUND_PROCESSING') readyToRefund += 1;
      else resolved += 1;
    }
    return { all: items.length, pending, awaitingReturn, readyToRefund, resolved };
  }, [items]);

  const filtered = useMemo(() => {
    return items.filter((r) => {
      if (filter === 'PENDING_REVIEW') {
        return r.status === 'PENDING_REVIEW' || r.status === 'AUTO_REFUND_NEEDED';
      }
      if (filter === 'AWAITING_RETURN') {
        return r.status === 'APPROVED_AWAITING_RETURN' || r.status === 'RETURN_SHIPPED';
      }
      if (filter === 'READY_TO_REFUND') {
        return r.status === 'RETURN_RECEIVED' || r.status === 'REFUND_PROCESSING';
      }
      if (filter === 'RESOLVED') {
        return r.status === 'REFUNDED' || r.status === 'REJECTED' || r.status === 'EXPIRED';
      }
      return true;
    });
  }, [items, filter]);

  const { page, setPage, pageSize, setPageSize, totalItems, totalPages, paginatedItems } =
    usePaginatedList(filtered, 10);

  return (
    <div className="space-y-4">
      <SellerStatusTabs
        value={filter}
        onChange={(val) => {
          setFilter(val);
          setPage(1);
        }}
        tabs={[
          { label: 'All Requests', value: 'ALL', count: counts.all },
          { label: 'Pending Review', value: 'PENDING_REVIEW', count: counts.pending },
          { label: 'Awaiting Return', value: 'AWAITING_RETURN', count: counts.awaitingReturn },
          { label: 'Ready to Refund', value: 'READY_TO_REFUND', count: counts.readyToRefund },
          { label: 'Resolved', value: 'RESOLVED', count: counts.resolved },
        ]}
      />

      <QueryStateBoundary
        isLoading={isLoading}
        isError={isError}
        error={error}
        onRetry={() => void refetch()}
        loadingLabel="Loading cancellation & refund requests..."
        empty={filtered.length === 0}
        emptyTitle="No Cancellation or Refund Requests"
        emptyDescription="Customer cancellation and return requests will appear here for review."
      >
        <div className="divide-y divide-[#F2E4D6] border border-[#E6D2C0] rounded-md text-xs">
          {paginatedItems.map((res) => (
            <div
              key={res.id}
              className="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-[#FFFBF5] transition-colors"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-[#4A2A1C]">
                    {res.resolutionNumber}
                  </span>
                  <span className="text-[#7A5644]">· Order</span>
                  <span className="font-mono font-semibold text-[#B05A26]">
                    {res.order.orderNumber}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      STATUS_BADGE[res.status] || 'bg-[#FFF6EA] text-[#4A2A1C]'
                    }`}
                  >
                    {res.status.split('_').join(' ')}
                  </span>
                </div>

                <p className="text-[#4A2A1C] font-medium">
                  {res.type.split('_').join(' ')} ({res.refundScope}) — {res.reasonCode}
                </p>

                <div className="text-[11px] text-[#7A5644] flex flex-wrap items-center gap-3">
                  <span>Customer: {res.user.name} ({res.user.email})</span>
                  <span>
                    Requested:{' '}
                    <strong className="text-[#4A2A1C]">
                      {formatIDR(res.approvedAmount ?? res.requestedAmount)}
                    </strong>
                  </span>
                  {res.slaDeadlineAt && res.status === 'PENDING_REVIEW' && (
                    <span className="inline-flex items-center gap-1 text-[#8A5A00]">
                      <Clock className="w-3 h-3" />
                      <span>SLA: {new Date(res.slaDeadlineAt).toLocaleString('en-US')}</span>
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelected(res)}
                className="h-9 px-3.5 rounded-md border border-[#E6D2C0] bg-white hover:border-[#B05A26] text-[#4A2A1C] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-[#B05A26]" />
                <span>Review / Process</span>
              </button>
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
      </QueryStateBoundary>

      <AdminResolutionDrawer
        resolution={selected}
        onClose={() => setSelected(null)}
      />

      {items.length > 0 && (
        <p className="text-[11px] text-[#7A5644] inline-flex items-center gap-1.5">
          <RotateCcw className="w-3 h-3 text-[#B05A26]" />
          <span>Return Hub Address: BabyShalls Boutique, Jl. Cempaka No. 12, Kota Malang</span>
        </p>
      )}
    </div>
  );
}

