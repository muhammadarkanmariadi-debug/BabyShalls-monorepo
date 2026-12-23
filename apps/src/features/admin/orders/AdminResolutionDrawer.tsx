'use client';

import React from 'react';
import type { AdminResolutionItem, RefundChannel } from '@/hooks/useAdminResolutions';
import { formatIDR } from '@/lib/utils';
import { AdminDrawer } from '@/components/admin/ui/AdminDrawer';
import { AdminField } from '@/components/admin/ui/AdminField';
import { useAdminResolutionActions } from './useAdminResolutionActions';

interface AdminResolutionDrawerProps {
  resolution: AdminResolutionItem | null;
  onClose: () => void;
}

export function AdminResolutionDrawer({ resolution, onClose }: AdminResolutionDrawerProps) {
  return (
    <AdminResolutionDrawerBody
      key={resolution?.id ?? 'closed'}
      resolution={resolution}
      onClose={onClose}
    />
  );
}

function AdminResolutionDrawerBody({ resolution, onClose }: AdminResolutionDrawerProps) {
  const vm = useAdminResolutionActions(resolution, onClose);

  if (!resolution) {
    return (
      <AdminDrawer isOpen={false} onClose={onClose} title="Resolution Review" width="lg">
        {null}
      </AdminDrawer>
    );
  }

  const canReview =
    resolution.status === 'PENDING_REVIEW' || resolution.status === 'AUTO_REFUND_NEEDED';
  const canConfirmReturn =
    resolution.status === 'APPROVED_AWAITING_RETURN' || resolution.status === 'RETURN_SHIPPED';
  const canExecuteRefund =
    resolution.status === 'RETURN_RECEIVED' ||
    resolution.status === 'REFUND_PROCESSING' ||
    resolution.status === 'AUTO_REFUND_NEEDED';

  return (
    <AdminDrawer
      isOpen={Boolean(resolution)}
      onClose={onClose}
      title={`Resolution ${resolution.resolutionNumber}`}
      subtitle={`Order ${resolution.order.orderNumber} · ${resolution.status.split('_').join(' ')}`}
      width="lg"
    >
      <div className="space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-md bg-[#FFFBF5] border border-[#E6D2C0]">
          <div>
            <p className="font-bold text-[#4A2A1C] mb-1">Customer &amp; Request</p>
            <p className="text-[#4A2A1C] font-semibold">{resolution.user.name}</p>
            <p className="text-[#7A5644]">{resolution.user.email}</p>
            <p className="text-[#7A5644] mt-1">
              Type: <strong>{resolution.type.split('_').join(' ')}</strong>
            </p>
            <p className="text-[#7A5644]">Reason: {resolution.reasonCode}</p>
          </div>
          <div>
            <p className="font-bold text-[#4A2A1C] mb-1">Order Payment Info</p>
            <p className="text-[#7A5644]">
              Method: <strong className="text-[#4A2A1C]">{resolution.order.paymentMethod || 'Online Payment'}</strong>
            </p>
            <p className="text-[#7A5644]">Paid Total: {formatIDR(resolution.order.grandTotal)}</p>
            <p className="font-bold text-[#B05A26] mt-1">
              Requested Refund: {formatIDR(resolution.requestedAmount)}
            </p>
          </div>
        </div>

        {resolution.reasonNote && (
          <div className="p-3 rounded-md border border-[#F2E4D6] bg-white">
            <span className="font-bold text-[#4A2A1C]">Customer Note: </span>
            <span className="text-[#7A5644]">{resolution.reasonNote}</span>
          </div>
        )}

        {resolution.bankRefundInfo && (
          <div className="p-3 rounded-md border border-[#E6D2C0] bg-[#FFFBF5]">
            <p className="font-bold text-[#4A2A1C]">Customer Bank Refund Account</p>
            <p className="text-[#7A5644]">
              {resolution.bankRefundInfo.bankName} · {resolution.bankRefundInfo.accountNumber} ·{' '}
              {resolution.bankRefundInfo.accountHolder}
            </p>
          </div>
        )}

        {Array.isArray(resolution.evidenceUrls) && resolution.evidenceUrls.length > 0 && (
          <div className="space-y-1.5">
            <p className="font-bold text-[#4A2A1C]">Uploaded Evidence</p>
            <div className="flex flex-wrap gap-2">
              {resolution.evidenceUrls.map((url, idx) => (
                <a
                  key={`${url}-${idx}`}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded border border-[#E6D2C0] bg-[#FFFBF5] text-[#B05A26] font-semibold hover:underline"
                >
                  View Evidence {idx + 1}
                </a>
              ))}
            </div>
          </div>
        )}

        {resolution.itemsJson.length > 0 && (
          <div className="border border-[#E6D2C0] rounded-md overflow-hidden">
            <div className="px-3.5 py-2 bg-[#FFFBF5] border-b border-[#F2E4D6] font-bold text-[#4A2A1C]">
              Affected Items ({resolution.itemsJson.length})
            </div>
            <div className="divide-y divide-[#F2E4D6]">
              {resolution.itemsJson.map((it) => (
                <div key={it.orderItemId} className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-medium text-[#4A2A1C]">{it.productName} × {it.quantity}</p>
                    <p className="text-[11px] text-[#7A5644]">Refundable: {formatIDR(it.refundableAmount)}</p>
                  </div>
                  {canConfirmReturn && (
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#4A2A1C] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={vm.restockMap[it.productId] ?? true}
                        onChange={(e) =>
                          vm.setRestockMap((prev) => ({ ...prev, [it.productId]: e.target.checked }))
                        }
                        className="accent-[#B05A26]"
                      />
                      <span>Restock</span>
                    </label>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {(canReview || canConfirmReturn || canExecuteRefund) && (
          <div className="space-y-3 pt-2 border-t border-[#F2E4D6]">
            <AdminField label="Approved Refund Amount (IDR)">
              <input
                type="number"
                min={0}
                max={resolution.order.grandTotal}
                value={vm.approvedAmount}
                onChange={(e) => vm.setApprovedAmount(e.target.value)}
                className="w-full h-9 px-3 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C]"
              />
            </AdminField>
            <AdminField label="Admin Notes / Rejection Reason">
              <textarea
                rows={2}
                value={vm.adminNotes}
                onChange={(e) => vm.setAdminNotes(e.target.value)}
                placeholder="Notes visible to customer..."
                className="w-full p-2.5 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C]"
              />
            </AdminField>
          </div>
        )}

        {canReview && (
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" disabled={vm.isReviewing} onClick={() => void vm.handleReview('REJECT')} className="h-9 px-3.5 rounded-md border border-[#F5C2B8] bg-[#FDF0ED] text-[#C0392B] font-semibold cursor-pointer">
              Reject
            </button>
            {resolution.type !== 'CANCEL_REQUEST' && (
              <button type="button" disabled={vm.isReviewing} onClick={() => void vm.handleReview('APPROVE_RETURN')} className="h-9 px-3.5 rounded-md border border-[#B05A26] text-[#B05A26] font-semibold cursor-pointer">
                Approve &amp; Request Return
              </button>
            )}
            <button type="button" disabled={vm.isReviewing} onClick={() => void vm.handleReview('APPROVE_REFUND')} className="h-9 px-4 rounded-md bg-[#B05A26] hover:bg-[#8E431A] text-white font-semibold cursor-pointer">
              Approve Refund
            </button>
          </div>
        )}

        {canConfirmReturn && (
          <div className="flex justify-end">
            <button type="button" disabled={vm.isConfirmingReturn} onClick={() => void vm.handleConfirmReturn()} className="h-9 px-4 rounded-md bg-[#B05A26] hover:bg-[#8E431A] text-white font-semibold cursor-pointer">
              {vm.isConfirmingReturn ? 'Confirming...' : 'Confirm Package Received in Malang'}
            </button>
          </div>
        )}

        {canExecuteRefund && (
          <form onSubmit={(e) => void vm.handleExecuteRefund(e)} className="p-3.5 rounded-md bg-[#FFFBF5] border border-[#E6D2C0] space-y-3">
            <p className="font-bold text-[#4A2A1C]">Execute Refund Disbursement</p>
            <AdminField label="Refund Channel">
              <select value={vm.channel} onChange={(e) => vm.setChannel(e.target.value as RefundChannel)} className="w-full h-9 px-3 bg-white border border-[#E6D2C0] rounded-md">
                <option value="MIDTRANS_DIRECT">Midtrans Direct API Refund</option>
                <option value="MANUAL_BANK_TRANSFER">Manual Bank Transfer</option>
                <option value="FREE_ORDER_NO_REFUND">Free Order (No Monetary Refund)</option>
              </select>
            </AdminField>
            {vm.channel === 'MANUAL_BANK_TRANSFER' && (
              <AdminField label="Bank Transfer Reference / Receipt ID" required>
                <input type="text" required value={vm.manualTransferRef} onChange={(e) => vm.setManualTransferRef(e.target.value)} placeholder="e.g. TRF-BCA-20261205-01" className="w-full h-9 px-3 bg-white border border-[#E6D2C0] rounded-md" />
              </AdminField>
            )}
            <div className="flex justify-end">
              <button type="submit" disabled={vm.isExecutingRefund} className="h-9 px-4 rounded-md bg-[#2A6E37] hover:bg-[#2A6E37]/90 text-white font-semibold cursor-pointer">
                {vm.isExecutingRefund ? 'Processing Refund...' : 'Execute Refund'}
              </button>
            </div>
          </form>
        )}
      </div>
    </AdminDrawer>
  );
}
