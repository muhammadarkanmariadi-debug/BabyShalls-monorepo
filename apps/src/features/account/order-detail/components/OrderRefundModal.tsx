'use client';

import React from 'react';
import { Loader2, Upload, X } from 'lucide-react';
import type { BankRefundInfo, OrderDetailResult } from '@/services/orders.service';
import { formatIDR } from '@/lib/utils';
import { REFUND_REASONS, useOrderRefundForm } from '../hooks/useOrderRefundForm';

interface OrderRefundModalProps {
  isOpen: boolean;
  order: OrderDetailResult;
  needsBankInfo: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    type: 'REFUND_ONLY' | 'RETURN_AND_REFUND';
    reasonCode: string;
    reasonNote: string;
    items: Array<{ orderItemId: string; quantity: number }>;
    evidenceUrls: string[];
    includeShipping: boolean;
    bankRefundInfo?: BankRefundInfo | null;
  }) => Promise<void>;
}

export function OrderRefundModal({
  isOpen,
  order,
  needsBankInfo,
  isSubmitting,
  onClose,
  onSubmit,
}: OrderRefundModalProps) {
  const vm = useOrderRefundForm({ order, needsBankInfo, onSubmit });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#4A2A1C]/45 backdrop-blur-xs">
      <div className="bg-white border border-[#E6D2C0] rounded-md max-w-lg w-full shadow-2xl max-h-[90vh] flex flex-col overflow-hidden text-left">
        <div className="px-5 py-4 border-b border-[#F2E4D6] bg-[#FFFBF5] flex items-center justify-between">
          <h3 className="font-heading font-bold text-sm text-[#4A2A1C]">
            Request Return / Refund ({order.orderNumber})
          </h3>
          <button type="button" onClick={onClose} aria-label="Close modal" className="text-[#7A5644] hover:text-[#4A2A1C] p-1 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void vm.handleSubmit(e)} className="p-5 overflow-y-auto space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-2">
            {([
              { key: 'RETURN_AND_REFUND', label: 'Return & Refund' },
              { key: 'REFUND_ONLY', label: 'Refund Only' },
            ] as const).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => vm.setType(opt.key)}
                className={`h-9 rounded-md border font-semibold cursor-pointer ${
                  vm.type === opt.key
                    ? 'bg-[#FBE6D8] border-[#B05A26] text-[#B05A26]'
                    : 'bg-white border-[#E6D2C0] text-[#7A5644]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            <label className="block font-semibold text-[#4A2A1C]">Select Items</label>
            <div className="border border-[#F2E4D6] rounded-md divide-y divide-[#F2E4D6]">
              {order.items.map((item) => (
                <div key={item.id} className="p-2.5 flex items-center justify-between gap-2">
                  <span className="font-medium text-[#4A2A1C] truncate flex-1">
                    {item.product?.name || 'Item'}
                  </span>
                  <select
                    aria-label={`Quantity for ${item.product?.name || 'item'}`}
                    value={vm.selectedQty[item.id] ?? 0}
                    onChange={(e) =>
                      vm.setSelectedQty((prev) => ({ ...prev, [item.id]: Number(e.target.value) }))
                    }
                    className="h-8 px-2 bg-white border border-[#E6D2C0] rounded text-[#4A2A1C]"
                  >
                    {Array.from({ length: item.quantity + 1 }, (_, n) => (
                      <option key={n} value={n}>
                        {n === 0 ? 'Exclude (0)' : `Qty ${n}`}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-[#7A5644]">
              Estimated refund: <strong className="text-[#B05A26]">{formatIDR(vm.estimatedRefund)}</strong>
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="block font-semibold text-[#4A2A1C]">Reason</label>
            <select
              value={vm.reasonCode}
              onChange={(e) => vm.setReasonCode(e.target.value)}
              className="w-full h-9 px-3 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C]"
            >
              {REFUND_REASONS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block font-semibold text-[#4A2A1C]">Issue Description</label>
            <textarea
              rows={3}
              required
              minLength={5}
              value={vm.reasonNote}
              onChange={(e) => vm.setReasonNote(e.target.value)}
              placeholder="Explain what happened with the item(s)..."
              className="w-full p-2.5 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block font-semibold text-[#4A2A1C]">Photo Evidence (1–5 images)</label>
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-[#E6D2C0] bg-[#FFFBF5] hover:bg-[#FFF6EA] font-semibold text-[#4A2A1C] cursor-pointer">
              {vm.uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5 text-[#B05A26]" />}
              <span>{vm.uploading ? 'Uploading...' : 'Upload Photo'}</span>
              <input type="file" accept="image/*" multiple onChange={(e) => void vm.handleFileChange(e)} className="hidden" />
            </label>
            {vm.evidenceUrls.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {vm.evidenceUrls.map((url, idx) => (
                  <div key={`${url}-${idx}`} className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#DDF1E5] text-[#2A6E37] text-[11px]">
                    <span>Photo {idx + 1}</span>
                    <button type="button" onClick={() => vm.setEvidenceUrls((p) => p.filter((_, i) => i !== idx))} className="cursor-pointer">
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {needsBankInfo && (
            <div className="p-3 rounded-md bg-[#FFFBF5] border border-[#F2E4D6] space-y-2">
              <p className="font-semibold text-[#4A2A1C]">Refund Bank Account (Required for Manual Transfer)</p>
              <input type="text" required value={vm.bankName} onChange={(e) => vm.setBankName(e.target.value)} placeholder="Bank Name" className="w-full h-9 px-3 bg-white border border-[#E6D2C0] rounded-md" />
              <input type="text" required value={vm.accountNumber} onChange={(e) => vm.setAccountNumber(e.target.value)} placeholder="Account Number" className="w-full h-9 px-3 bg-white border border-[#E6D2C0] rounded-md" />
              <input type="text" required value={vm.accountHolder} onChange={(e) => vm.setAccountHolder(e.target.value)} placeholder="Account Holder Name" className="w-full h-9 px-3 bg-white border border-[#E6D2C0] rounded-md" />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-[#F2E4D6]">
            <button type="button" onClick={onClose} className="h-9 px-4 rounded-md border border-[#E6D2C0] text-[#7A5644] font-semibold cursor-pointer">
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting || vm.uploading} className="h-9 px-4 rounded-md bg-[#B05A26] hover:bg-[#8E431A] text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50">
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Submit Refund Request</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
