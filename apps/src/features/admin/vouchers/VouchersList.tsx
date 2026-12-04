'use client';

import React from 'react';
import { Edit2, Trash2 } from 'lucide-react';
import type { CouponDto } from '@/hooks/useCoupons';
import { formatIDR } from '@/lib/utils';

function formatDiscountLabel(c: CouponDto): string {
  if (c.discountType === 'PERCENTAGE') {
    return `${c.discountValue}%${c.maxDiscount ? ` (Max ${formatIDR(c.maxDiscount)})` : ''}`;
  }
  if (c.discountType === 'SHIPPING_SUBSIDY') {
    return `Shipping Subsidy ${formatIDR(c.discountValue)}`;
  }
  return formatIDR(c.discountValue);
}

interface VouchersListProps {
  vouchers: CouponDto[];
  onToggleActive: (coupon: CouponDto) => void;
  onEdit: (coupon: CouponDto) => void;
  onDelete: (coupon: CouponDto) => void;
}

export function VouchersList({
  vouchers,
  onToggleActive,
  onEdit,
  onDelete,
}: VouchersListProps) {
  return (
    <div className="divide-y divide-[#F2E4D6] text-xs border border-[#E6D2C0] rounded-md">
      {vouchers.map((v) => (
        <div
          key={v.id}
          className="py-3 px-4 flex flex-wrap items-center justify-between gap-4 hover:bg-[#FFFBF5] transition-colors"
        >
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono font-bold text-sm px-2.5 py-0.5 rounded-md bg-[#F3E6F2] text-[#7E4A84] border border-[#BA7EB8]">
                {v.code}
              </span>
              <span className="font-semibold text-[#4A2A1C]">• {formatDiscountLabel(v)}</span>
              {v.expiresAt && (
                <span className="text-[11px] text-[#7A5644]">
                  • Expires{' '}
                  {new Date(v.expiresAt).toLocaleDateString('en-US', { dateStyle: 'medium' })}
                </span>
              )}
            </div>
            <div className="text-[11px] text-[#7A5644] mt-1">
              {v.description || 'No description'} • Min Order: {formatIDR(v.minOrder)} • Used:{' '}
              <strong className="text-[#3F5FA0]">{v.usedCount}</strong>
              {v.maxUsage ? `/${v.maxUsage}` : ''}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleActive(v)}
              className={`px-3 py-1 rounded-full font-bold text-[11px] cursor-pointer transition-colors ${v.isActive
                  ? 'bg-[#DDF1E5] text-[#2A6E37] border border-[#82BC85]'
                  : 'bg-[#FDF0ED] text-[#C0392B] border border-[#F5C2B8]'
                }`}
            >
              {v.isActive ? 'Active' : 'Inactive'}
            </button>
            <button
              type="button"
              onClick={() => onEdit(v)}
              aria-label={`Edit coupon ${v.code}`}
              className="p-1.5 rounded-md border border-[#92B2F3] text-[#3F5FA0] hover:bg-[#E4ECFB] transition-colors cursor-pointer"
              title="Edit Coupon"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(v)}
              aria-label={`Delete coupon ${v.code}`}
              className="p-1.5 rounded-md border border-[#FBA6B2] text-[#C0392B] hover:bg-[#FDF0ED] transition-colors cursor-pointer"
              title="Delete Coupon"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

