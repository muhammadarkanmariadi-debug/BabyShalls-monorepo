'use client';

import React, { useState } from 'react';
import { AlertTriangle, Loader2, X } from 'lucide-react';
import type { BankRefundInfo } from '@/services/orders.service';

interface OrderCancelModalProps {
  isOpen: boolean;
  mode: 'INSTANT' | 'REQUEST';
  orderNumber: string;
  needsBankInfo: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    reasonCode: string;
    reasonNote?: string | null;
    bankRefundInfo?: BankRefundInfo | null;
  }) => Promise<void>;
}

const CANCEL_REASONS = [
  'Changed my mind',
  'Want to change shipping address or courier',
  'Forgot to apply promo voucher',
  'Need to modify order items',
  'Other reason',
];

export function OrderCancelModal({
  isOpen,
  mode,
  orderNumber,
  needsBankInfo,
  isSubmitting,
  onClose,
  onSubmit,
}: OrderCancelModalProps) {
  const [reasonCode, setReasonCode] = useState(CANCEL_REASONS[0]);
  const [reasonNote, setReasonNote] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountHolder, setAccountHolder] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const bankRefundInfo =
      mode === 'REQUEST' && needsBankInfo && bankName.trim() && accountNumber.trim() && accountHolder.trim()
        ? {
          bankName: bankName.trim(),
          accountNumber: accountNumber.trim(),
          accountHolder: accountHolder.trim(),
        }
        : null;

    await onSubmit({
      reasonCode,
      reasonNote: reasonNote.trim() || null,
      bankRefundInfo,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#4A2A1C]/45 backdrop-blur-xs">
      <div className="bg-white border border-[#E6D2C0] rounded-md max-w-md w-full shadow-2xl overflow-hidden text-left">
        <div className="px-5 py-4 border-b border-[#F2E4D6] bg-[#FFFBF5] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#C0392B]" />
            <h3 className="font-heading font-bold text-sm text-[#4A2A1C]">
              {mode === 'INSTANT' ? 'Cancel Order' : 'Request Order Cancellation'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-[#7A5644] hover:text-[#4A2A1C] p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-5 space-y-4 text-xs">
          <p className="text-[#7A5644] leading-relaxed">
            {mode === 'INSTANT'
              ? `Order ${orderNumber} has not been paid yet and will be cancelled immediately.`
              : `Order ${orderNumber} is already paid. Submitting this request sends it to our Malang team for review within 48 hours.`}
          </p>

          <div className="space-y-1.5">
            <label className="block font-semibold text-[#4A2A1C]">Cancellation Reason</label>
            <select
              value={reasonCode}
              onChange={(e) => setReasonCode(e.target.value)}
              className="w-full h-10 px-3 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
            >
              {CANCEL_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block font-semibold text-[#4A2A1C]">
              Additional Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={reasonNote}
              onChange={(e) => setReasonNote(e.target.value)}
              placeholder="Share any details to help our team..."
              className="w-full p-2.5 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
            />
          </div>

          {mode === 'REQUEST' && needsBankInfo && (
            <div className="p-3 rounded-md bg-[#FFFBF5] border border-[#F2E4D6] space-y-2.5">
              <p className="font-semibold text-[#4A2A1C]">
                Refund Bank Account (For VA / Bank Transfer Orders)
              </p>
              <input
                type="text"
                required
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="Bank Name (e.g. BCA, Mandiri)"
                className="w-full h-9 px-3 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C]"
              />
              <input
                type="text"
                required
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="Account Number"
                className="w-full h-9 px-3 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C]"
              />
              <input
                type="text"
                required
                value={accountHolder}
                onChange={(e) => setAccountHolder(e.target.value)}
                placeholder="Account Holder Name"
                className="w-full h-9 px-3 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C]"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-[#F2E4D6]">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-md border border-[#E6D2C0] text-[#7A5644] font-semibold cursor-pointer"
            >
              Keep Order
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-9 px-4 rounded-md bg-[#C0392B] hover:bg-[#B83246] text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{mode === 'INSTANT' ? 'Confirm Cancel' : 'Submit Request'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

