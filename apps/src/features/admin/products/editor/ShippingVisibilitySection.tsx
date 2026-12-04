'use client';

import React from 'react';
import { MapPin } from 'lucide-react';
import { FormattedNumberInput } from '@/components/admin/ui/FormattedNumberInput';
import { SellerFormRow } from '@/components/admin/ui/SellerFormRow';
import type { ProductEditorFormState } from './useProductEditorForm';

interface ShippingVisibilitySectionProps {
  form: ProductEditorFormState;
  errors: Record<string, string>;
  numericWeight: number;
  volumetricWeightGrams: number | null;
  setField: <K extends keyof ProductEditorFormState>(key: K, value: ProductEditorFormState[K]) => void;
  clearFieldError: (field: string) => void;
}

export function ShippingVisibilitySection({
  form,
  errors,
  numericWeight,
  volumetricWeightGrams,
  setField,
  clearFieldError,
}: ShippingVisibilitySectionProps) {
  const visibilityToggles = [
    {
      key: 'isFeatured' as const,
      checked: form.isFeatured,
      title: 'Featured on Home',
      desc: 'Show in curated homepage showcase',
    },
    {
      key: 'isNewArrival' as const,
      checked: form.isNewArrival,
      title: 'New Arrival Badge',
      desc: 'Highlight as freshly stocked',
    },
    {
      key: 'isBestSeller' as const,
      checked: form.isBestSeller,
      title: 'Best Seller Badge',
      desc: 'Mark as parent favorite',
    },
  ];

  return (
    <>
      <section
        id="sec-shipping"
        className="scroll-mt-[84px] bg-white border border-[#F2E4D6] rounded-md p-5 sm:p-6 space-y-5 shadow-xs"
      >
        <div className="border-b border-[#F2E4D6] pb-3">
          <h2 className="font-heading text-base font-bold text-[#4A2A1C]">
            Shipping (Kota Malang Origin)
          </h2>
          <p className="text-[11px] text-[#7A5644] mt-0.5">
            Used by KiriminAja courier rate calculation during checkout.
          </p>
        </div>

        <SellerFormRow label="Dispatch Hub">
          <div className="inline-flex items-center gap-2 px-3 py-2 rounded-md bg-[#FFFBF5] border border-[#E6D2C0] text-xs font-semibold text-[#4A2A1C]">
            <MapPin className="w-3.5 h-3.5 text-[#B05A26] shrink-0" />
            <span>Citraland Puncak Tidar, Kota Malang (Locked Store Origin)</span>
          </div>
        </SellerFormRow>

        <SellerFormRow label="Parcel Weight" required error={errors.weight}>
          <FormattedNumberInput
            value={form.weight}
            onChange={(val) => {
              setField('weight', val);
              clearFieldError('weight');
            }}
            suffix="g"
            placeholder="350"
            max={50000}
            error={errors.weight}
          />
        </SellerFormRow>

        <SellerFormRow label="Dimensions (cm)" sublabel="Length × Width × Height">
          <div className="space-y-2">
            <div className="grid grid-cols-3 gap-3">
              <FormattedNumberInput
                value={form.lengthCm}
                onChange={(val) => setField('lengthCm', val)}
                placeholder="L"
                suffix="cm"
                max={500}
              />
              <FormattedNumberInput
                value={form.widthCm}
                onChange={(val) => setField('widthCm', val)}
                placeholder="W"
                suffix="cm"
                max={500}
              />
              <FormattedNumberInput
                value={form.heightCm}
                onChange={(val) => setField('heightCm', val)}
                placeholder="H"
                suffix="cm"
                max={500}
              />
            </div>
            {volumetricWeightGrams !== null && (
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="px-2.5 py-0.5 rounded-md bg-[#FFFBF5] border border-[#E6D2C0] font-semibold text-[#4A2A1C] tabular-nums">
                  Volumetric Weight: ~{volumetricWeightGrams.toLocaleString('id-ID')}g
                </span>
                {volumetricWeightGrams > numericWeight && (
                  <span className="text-[#B05A26] font-medium">
                    Exceeds actual weight ({numericWeight}g) — couriers may bill volumetric weight.
                  </span>
                )}
              </div>
            )}
          </div>
        </SellerFormRow>
      </section>

      <section
        id="sec-visibility"
        className="scroll-mt-[84px] bg-white border border-[#F2E4D6] rounded-md p-5 sm:p-6 space-y-4 shadow-xs"
      >
        <div className="border-b border-[#F2E4D6] pb-3">
          <h2 className="font-heading text-base font-bold text-[#4A2A1C]">
            Storefront Visibility &amp; Badges
          </h2>
          <p className="text-[11px] text-[#7A5644] mt-0.5">
            Highlight this item on the homepage and product cards.
          </p>
        </div>

        <SellerFormRow label="Placement & Badges">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {visibilityToggles.map((toggle) => (
              <label
                key={toggle.key}
                className={`flex items-start gap-2.5 p-3 rounded-md border cursor-pointer transition-colors ${
                  toggle.checked
                    ? 'bg-[#FFFBF5] border-[#B05A26]'
                    : 'bg-white border-[#E6D2C0] hover:bg-[#FFFBF5]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={toggle.checked}
                  onChange={(e) => setField(toggle.key, e.target.checked)}
                  className="mt-0.5 accent-[#B05A26]"
                />
                <div>
                  <div className="font-semibold text-[#4A2A1C]">{toggle.title}</div>
                  <div className="text-[11px] text-[#7A5644]">{toggle.desc}</div>
                </div>
              </label>
            ))}
          </div>
        </SellerFormRow>
      </section>
    </>
  );
}

