'use client';

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import type { CouponDto, DiscountType } from '@/hooks/useCoupons';
import { useCreateCoupon, useUpdateCoupon } from '@/hooks/useAdminCoupons';
import { extractApiError, extractApiFieldErrors } from '@/lib/axios';
import { AdminModal } from '@/components/admin/AdminModal';
import { AdminField } from '@/components/admin/ui/AdminField';
import { FormattedNumberInput } from '@/components/admin/ui/FormattedNumberInput';
import { SlugInput } from '@/components/admin/ui/SlugInput';
import { CurrencyInput } from '@/components/ui/CurrencyInput';

interface VoucherFormModalProps {
  isOpen: boolean;
  editing: CouponDto | null;
  onClose: () => void;
}

export function VoucherFormModal({ isOpen, editing, onClose }: VoucherFormModalProps) {
  return (
    <VoucherFormModalInner
      key={`${isOpen ? 'open' : 'closed'}-${editing?.id ?? 'new'}`}
      isOpen={isOpen}
      editing={editing}
      onClose={onClose}
    />
  );
}

function VoucherFormModalInner({ isOpen, editing, onClose }: VoucherFormModalProps) {
  const createMutation = useCreateCoupon();
  const updateMutation = useUpdateCoupon();

  const [code, setCode] = useState(editing?.code ?? '');
  const [description, setDescription] = useState(editing?.description ?? '');
  const [discountType, setDiscountType] = useState<DiscountType>(editing?.discountType ?? 'FIXED_AMOUNT');
  const [discountValue, setDiscountValue] = useState(editing ? String(editing.discountValue) : '');
  const [maxDiscount, setMaxDiscount] = useState(editing?.maxDiscount ? String(editing.maxDiscount) : '');
  const [minOrder, setMinOrder] = useState(editing ? String(editing.minOrder ?? 0) : '0');
  const [maxUsage, setMaxUsage] = useState(editing?.maxUsage ? String(editing.maxUsage) : '');
  const [expiresAt, setExpiresAt] = useState(editing?.expiresAt ? new Date(editing.expiresAt).toISOString().slice(0, 10) : '');
  const [broadcastEmail, setBroadcastEmail] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    const val = Number(discountValue);
    const nextErrors: Record<string, string> = {};

    if (!cleanCode || !/^[A-Za-z0-9_-]{2,50}$/.test(cleanCode)) {
      nextErrors.code = 'Coupon code must be 2–50 characters (letters, numbers, -, _).';
    }
    if (!Number.isFinite(val) || val <= 0) {
      nextErrors.discountValue = 'Discount value must be greater than 0.';
    } else if (discountType === 'PERCENTAGE' && val > 100) {
      nextErrors.discountValue = 'Percentage discount cannot exceed 100%.';
    }
    if (maxUsage && Number(maxUsage) < 1) {
      nextErrors.maxUsage = 'Usage limit must be at least 1.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.error(Object.values(nextErrors)[0]);
      return;
    }

    setErrors({});
    const payload = {
      code: cleanCode,
      description: description.trim() || null,
      discountType,
      discountValue: val,
      maxDiscount: discountType === 'PERCENTAGE' && maxDiscount ? Number(maxDiscount) : null,
      minOrder: minOrder ? Number(minOrder) : 0,
      maxUsage: maxUsage ? Number(maxUsage) : null,
      expiresAt: expiresAt || null,
      isActive: editing ? editing.isActive : true,
      broadcastEmail: editing ? false : broadcastEmail,
    };

    try {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, data: payload });
        toast.success(`Coupon ${cleanCode} updated.`);
      } else {
        await createMutation.mutateAsync(payload);
        toast.success(`Coupon ${cleanCode} created.`);
      }
      onClose();
    } catch (err) {
      const apiFields = extractApiFieldErrors(err);
      if (Object.keys(apiFields).length > 0) setErrors(apiFields);
      toast.error(extractApiError(err, 'Failed to save coupon.'));
    }
  };

  return (
    <AdminModal
      isOpen={isOpen}
      onClose={onClose}
      title={editing ? `Edit Coupon ${editing.code}` : 'Create New Promo Coupon'}
      size="md"
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <AdminField label="Coupon Code" required error={errors.code}>
            <SlugInput uppercase value={code} onChange={(val) => { setCode(val); setErrors((p) => ({ ...p, code: '' })); }} placeholder="SAVE25" error={errors.code} />
          </AdminField>

          <AdminField label="Discount Type" required>
            <select
              value={discountType}
              onChange={(e) => {
                const next = e.target.value as DiscountType;
                setDiscountType(next);
                if (next !== 'PERCENTAGE') setMaxDiscount('');
                setErrors((p) => ({ ...p, discountValue: '' }));
              }}
              className="w-full h-10 px-3 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
            >
              <option value="FIXED_AMOUNT">Fixed Amount (Rp)</option>
              <option value="PERCENTAGE">Percentage (%)</option>
              <option value="SHIPPING_SUBSIDY">Shipping Subsidy (Rp)</option>
            </select>
          </AdminField>

          <AdminField label={discountType === 'PERCENTAGE' ? 'Discount Percentage (%)' : 'Discount Amount (Rp)'} required error={errors.discountValue}>
            {discountType === 'PERCENTAGE' ? (
              <FormattedNumberInput value={discountValue} onChange={(val) => { setDiscountValue(val); setErrors((p) => ({ ...p, discountValue: '' })); }} suffix="%" max={100} placeholder="15" error={errors.discountValue} />
            ) : (
              <CurrencyInput required value={discountValue} onChange={(val) => { setDiscountValue(val); setErrors((p) => ({ ...p, discountValue: '' })); }} placeholder="25.000" error={errors.discountValue} />
            )}
          </AdminField>

          <AdminField label="Maximum Discount (Rp)" hint={discountType === 'PERCENTAGE' ? 'Optional cap for percentage discounts.' : 'Only applies to Percentage coupons.'}>
            <CurrencyInput disabled={discountType !== 'PERCENTAGE'} value={maxDiscount} onChange={setMaxDiscount} placeholder="Optional (for %)" />
          </AdminField>

          <AdminField label="Minimum Order (Rp)">
            <CurrencyInput value={minOrder} onChange={setMinOrder} placeholder="0" />
          </AdminField>

          <AdminField label="Usage Limit" error={errors.maxUsage}>
            <FormattedNumberInput value={maxUsage} onChange={(val) => { setMaxUsage(val); setErrors((p) => ({ ...p, maxUsage: '' })); }} suffix="uses" placeholder="Unlimited" error={errors.maxUsage} />
          </AdminField>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <AdminField label="Expiration Date (Optional)">
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="w-full h-10 px-3 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
            />
          </AdminField>

          <AdminField label="Promo Description">
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Special weekend discount on all storybooks"
              className="w-full h-10 px-3.5 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
            />
          </AdminField>
        </div>

        {!editing && (
          <label className="flex items-center gap-2 text-[#4A2A1C] font-semibold cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={broadcastEmail}
              onChange={(e) => setBroadcastEmail(e.target.checked)}
              className="rounded-sm"
            />
            <span>Auto-broadcast promo coupon email to opt-in subscribers</span>
          </label>
        )}

        <div className="flex justify-end gap-2 pt-3 border-t border-[#F2E4D6]">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-md border border-[#E6D2C0] font-semibold text-[#7A5644] hover:text-[#4A2A1C] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={createMutation.isPending || updateMutation.isPending}
            className="h-10 px-5 rounded-md bg-[#B05A26] hover:bg-[#8E431A] text-white font-semibold cursor-pointer disabled:opacity-60"
          >
            {editing ? 'Save Changes' : 'Create Coupon'}
          </button>
        </div>
      </form>
    </AdminModal>
  );
}

