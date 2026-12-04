'use client';

import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { ProductVariant } from '@/hooks/useAdminDashboard';
import { formatIDR } from '@/lib/utils';
import { CurrencyInput } from '@/components/ui/CurrencyInput';
import { FormattedNumberInput } from '@/components/admin/ui/FormattedNumberInput';
import { SellerFormRow } from '@/components/admin/ui/SellerFormRow';
import type { ProductEditorFormState } from './useProductEditorForm';

interface SalesVariantsSectionProps {
  form: ProductEditorFormState;
  errors: Record<string, string>;
  discountPreview: { valid: boolean; pct: number; savings: number } | null;
  batchPrice: string;
  batchStock: string;
  batchWeight: string;
  setBatchPrice: (v: string) => void;
  setBatchStock: (v: string) => void;
  setBatchWeight: (v: string) => void;
  setField: <K extends keyof ProductEditorFormState>(key: K, value: ProductEditorFormState[K]) => void;
  clearFieldError: (field: string) => void;
  onAddVariant: () => void;
  onUpdateVariant: (idx: number, patch: Partial<ProductVariant>) => void;
  onRemoveVariant: (idx: number) => void;
  onApplyVariantBatch: () => void;
}

export function SalesVariantsSection({
  form,
  errors,
  discountPreview,
  batchPrice,
  batchStock,
  batchWeight,
  setBatchPrice,
  setBatchStock,
  setBatchWeight,
  setField,
  clearFieldError,
  onAddVariant,
  onUpdateVariant,
  onRemoveVariant,
  onApplyVariantBatch,
}: SalesVariantsSectionProps) {
  return (
    <section
      id="sec-sales"
      className="scroll-mt-[84px] bg-white border border-[#F2E4D6] rounded-md p-5 sm:p-6 space-y-5 shadow-xs"
    >
      <div className="border-b border-[#F2E4D6] pb-3">
        <h2 className="font-heading text-base font-bold text-[#4A2A1C]">
          Sales Information &amp; Variants
        </h2>
        <p className="text-[11px] text-[#7A5644] mt-0.5">
          Configure selling price, strike-through discount comparison, stock, and variants.
        </p>
      </div>

      <SellerFormRow label="Selling Price (IDR)" required error={errors.price}>
        <CurrencyInput
          value={form.price}
          onChange={(val) => {
            setField('price', val);
            clearFieldError('price');
          }}
          placeholder="165.000"
          error={errors.price}
        />
      </SellerFormRow>

      <SellerFormRow
        label="Original Price"
        sublabel="Optional strike-through"
        error={errors.originalPrice}
        hint="Note: Product discounts are automatically waived whenever a customer applies a promo voucher at checkout."
      >
        <div className="space-y-2">
          <CurrencyInput
            value={form.originalPrice}
            onChange={(val) => {
              setField('originalPrice', val);
              clearFieldError('originalPrice');
            }}
            placeholder="195.000"
            error={errors.originalPrice}
          />
          {discountPreview && discountPreview.valid && (
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#DDF1E5] border border-[#82BC85] text-[11px] font-semibold text-[#2A6E37]">
              <span>Display Discount: Save {discountPreview.pct}%</span>
              <span className="opacity-75">({formatIDR(discountPreview.savings)} off)</span>
            </div>
          )}
          {discountPreview && !discountPreview.valid && (
            <p className="text-[11px] font-medium text-[#C0392B]">
              Original price must be higher than selling price to show a strike-through discount.
            </p>
          )}
        </div>
      </SellerFormRow>

      <SellerFormRow label="Inventory Stock" required error={errors.stock}>
        <div className="space-y-1.5">
          <FormattedNumberInput
            disabled={form.condition === 'PRELOVED'}
            value={form.condition === 'PRELOVED' ? '1' : form.stock}
            onChange={(val) => {
              setField('stock', val);
              clearFieldError('stock');
            }}
            suffix="pcs"
            error={errors.stock}
          />
          {form.condition === 'PRELOVED' && (
            <p className="text-[11px] text-[#7A5644]">
              Locked to 1 unit automatically because Preloved items are one-of-a-kind.
            </p>
          )}
        </div>
      </SellerFormRow>

      <SellerFormRow label="Variations" error={errors.variants}>
        <div className="space-y-3">
          <label className="inline-flex items-center gap-2.5 px-3 py-2 rounded-md bg-[#FFFBF5] border border-[#E6D2C0] font-semibold text-[#4A2A1C] cursor-pointer">
            <input
              type="checkbox"
              checked={form.hasVariants}
              onChange={(e) => {
                const next = e.target.checked;
                setField('hasVariants', next);
                if (next && form.variants.length === 0) onAddVariant();
              }}
              className="accent-[#B05A26]"
            />
            <span>Enable Variations (e.g. Board Book vs Hardcover, Color)</span>
          </label>

          {form.hasVariants && (
            <div className="space-y-3 rounded-md border border-[#E6D2C0] p-3.5 bg-[#FFFBF5]">
              {form.variants.length > 1 && (
                <div className="p-2.5 rounded-md bg-white border border-[#F2E4D6] space-y-2">
                  <span className="text-[11px] font-bold text-[#4A2A1C] block">
                    Batch Apply to All Variants
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <div className="sm:col-span-4">
                      <CurrencyInput size="sm" hidePrefix value={batchPrice} onChange={setBatchPrice} placeholder="Price (IDR)" />
                    </div>
                    <div className="sm:col-span-3">
                      <FormattedNumberInput size="sm" suffix="pcs" value={batchStock} onChange={setBatchStock} placeholder="Stock" />
                    </div>
                    <div className="sm:col-span-3">
                      <FormattedNumberInput size="sm" suffix="g" value={batchWeight} onChange={setBatchWeight} placeholder="Weight" />
                    </div>
                    <button
                      type="button"
                      onClick={onApplyVariantBatch}
                      className="sm:col-span-2 h-8 px-2.5 rounded-md bg-[#B05A26] hover:bg-[#8E431A] text-white text-[11px] font-semibold cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              )}

              <div className="hidden sm:grid sm:grid-cols-12 gap-2 px-2 text-[11px] font-bold text-[#7A5644] uppercase tracking-wider">
                <span className="sm:col-span-4">Variant Name</span>
                <span className="sm:col-span-3">Price (IDR)</span>
                <span className="sm:col-span-2">Stock</span>
                <span className="sm:col-span-2">Weight (g)</span>
                <span className="sm:col-span-1 text-right">Action</span>
              </div>

              <div className="space-y-2">
                {form.variants.map((v, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2 rounded-md bg-white border border-[#F2E4D6]"
                  >
                    <input
                      type="text"
                      value={v.name}
                      onChange={(e) => onUpdateVariant(idx, { name: e.target.value })}
                      placeholder="Board Book / Hardcover"
                      aria-label={`Variant ${idx + 1} name`}
                      className="sm:col-span-4 h-8 px-2.5 rounded-md border border-[#E6D2C0] bg-white text-[#4A2A1C]"
                    />
                    <div className="sm:col-span-3">
                      <CurrencyInput size="sm" hidePrefix value={v.price > 0 ? String(v.price) : ''} onChange={(digits) => onUpdateVariant(idx, { price: Number(digits || 0) })} placeholder="Price" />
                    </div>
                    <div className="sm:col-span-2">
                      <FormattedNumberInput size="sm" suffix="pcs" value={String(v.stock)} onChange={(digits) => onUpdateVariant(idx, { stock: Number(digits || 0) })} />
                    </div>
                    <div className="sm:col-span-2">
                      <FormattedNumberInput size="sm" suffix="g" value={String(v.weight)} onChange={(digits) => onUpdateVariant(idx, { weight: Number(digits || 0) })} />
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveVariant(idx)}
                      aria-label="Remove variant"
                      className="sm:col-span-1 p-1.5 text-[#C0392B] hover:bg-[#FDF0ED] rounded-md cursor-pointer justify-self-end"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={onAddVariant}
                className="h-9 px-3.5 rounded-md border border-[#E6D2C0] bg-white font-semibold text-[#4A2A1C] hover:border-[#B05A26] hover:text-[#B05A26] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Variant Option</span>
              </button>
            </div>
          )}
        </div>
      </SellerFormRow>
    </section>
  );
}

