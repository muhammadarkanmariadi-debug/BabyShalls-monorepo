'use client';

import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  type BankRefundInfo,
  type OrderDetailResult,
  uploadDisputeEvidence,
} from '@/services/orders.service';

export const REFUND_REASONS = [
  'Damaged or defective item received',
  'Wrong item or missing item in parcel',
  'Item does not match description',
  'Parcel lost or never arrived',
];

export function useOrderRefundForm({
  order,
  needsBankInfo,
  onSubmit,
}: {
  order: OrderDetailResult;
  needsBankInfo: boolean;
  onSubmit: (payload: {
    type: 'REFUND_ONLY' | 'RETURN_AND_REFUND';
    reasonCode: string;
    reasonNote: string;
    items: Array<{ orderItemId: string; quantity: number }>;
    evidenceUrls: string[];
    includeShipping: boolean;
    bankRefundInfo?: BankRefundInfo | null;
  }) => Promise<void>;
}) {
  const [type, setType] = useState<'RETURN_AND_REFUND' | 'REFUND_ONLY'>('RETURN_AND_REFUND');
  const [reasonCode, setReasonCode] = useState(REFUND_REASONS[0]);
  const [reasonNote, setReasonNote] = useState('');
  const [selectedQty, setSelectedQty] = useState<Record<string, number>>(() =>
    Object.fromEntries(order.items.map((it) => [it.id, it.quantity]))
  );
  const [evidenceUrls, setEvidenceUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountHolder, setAccountHolder] = useState('');

  const estimatedRefund = useMemo(() => {
    let grossSum = 0;
    for (const item of order.items) {
      const qty = selectedQty[item.id] ?? 0;
      if (qty > 0) grossSum += item.price * qty;
    }
    const proratedDiscount =
      order.totalAmount > 0 && order.discountAmount > 0
        ? Math.round(order.discountAmount * (grossSum / order.totalAmount))
        : 0;
    return Math.min(order.grandTotal, Math.max(0, grossSum - proratedDiscount));
  }, [order, selectedQty]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    if (evidenceUrls.length + files.length > 5) {
      toast.error('Maximum 5 evidence photos allowed.');
      return;
    }
    setUploading(true);
    try {
      const uploaded: string[] = [];
      for (const file of files) {
        const res = await uploadDisputeEvidence(file);
        uploaded.push(res.url);
      }
      setEvidenceUrls((prev) => [...prev, ...uploaded]);
      toast.success('Evidence uploaded.');
    } catch {
      toast.error('Failed to upload evidence image.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const items = order.items
      .map((it) => ({ orderItemId: it.id, quantity: selectedQty[it.id] ?? 0 }))
      .filter((it) => it.quantity > 0);
    if (items.length === 0) {
      toast.error('Select at least one item to request a refund.');
      return;
    }
    if (evidenceUrls.length === 0) {
      toast.error('Please upload at least 1 photo evidence.');
      return;
    }
    const bankRefundInfo =
      needsBankInfo && bankName.trim() && accountNumber.trim() && accountHolder.trim()
        ? {
          bankName: bankName.trim(),
          accountNumber: accountNumber.trim(),
          accountHolder: accountHolder.trim(),
        }
        : null;

    await onSubmit({
      type,
      reasonCode,
      reasonNote: reasonNote.trim(),
      items,
      evidenceUrls,
      includeShipping: false,
      bankRefundInfo,
    });
  };

  return {
    type,
    setType,
    reasonCode,
    setReasonCode,
    reasonNote,
    setReasonNote,
    selectedQty,
    setSelectedQty,
    evidenceUrls,
    setEvidenceUrls,
    uploading,
    bankName,
    setBankName,
    accountNumber,
    setAccountNumber,
    accountHolder,
    setAccountHolder,
    estimatedRefund,
    handleFileChange,
    handleSubmit,
  };
}

