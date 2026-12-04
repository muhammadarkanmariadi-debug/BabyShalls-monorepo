'use client';

import React from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { formatIDR } from '@/lib/utils';
import type { CheckoutCourierOption } from '../hooks/useCheckoutAddress';

interface CheckoutShippingSectionProps {
  originLabel?: string;
  totalWeightGrams: number;
  isRatesLoading: boolean;
  isRatesError: boolean;
  onRetryRates: () => void;
  courierOptions: CheckoutCourierOption[];
  selectedCourier: string;
  onSelectCourier: (id: string) => void;
}

export function CheckoutShippingSection({
  originLabel = 'Malang City',
  totalWeightGrams,
  isRatesLoading,
  isRatesError,
  onRetryRates,
  courierOptions,
  selectedCourier,
  onSelectCourier,
}: CheckoutShippingSectionProps) {
  return (
    <div className="bg-white p-6 sm:p-7 border border-[#F2E4D6] rounded-[2px]">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <h2 className="text-lg font-medium text-[#4A2A1C] flex items-center gap-2">
          <span className="w-6 h-6 rounded-full bg-[#FFF6EA] text-[#B05A26] text-xs font-bold flex items-center justify-center">
            2
          </span>
          <span>Shipping Option</span>
        </h2>
        <span className="text-[11px] text-[#7A5644] bg-[#FFF6EA] border border-[#E6D2C0] px-2.5 py-1 rounded-[2px]">
          Origin: <strong>{originLabel}</strong> · Weight: <strong>{totalWeightGrams}g</strong>
        </span>
      </div>

      {isRatesLoading && (
        <div className="mb-3 p-3 bg-[#FFFBF5] border border-[#E6D2C0] rounded-[2px] text-xs text-[#7A5644] flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-[#B05A26]" />
          <span>Calculating shipping rates from Malang...</span>
        </div>
      )}

      {isRatesError && (
        <div className="mb-3 p-3 bg-[#FDF0ED] border border-[#F5C2B8] rounded-[2px] text-xs text-[#C0392B] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>
              Could not load automated courier rates. You can still choose Self Pick-up or retry.
            </span>
          </div>
          <button
            type="button"
            onClick={onRetryRates}
            className="px-2.5 py-1 bg-white border border-[#C0392B] text-[#C0392B] font-semibold rounded-[2px] hover:bg-[#C0392B] hover:text-white transition-colors shrink-0 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      <div className="flex flex-col gap-3">
        {courierOptions.map((courier) => {
          const isSelected = selectedCourier === courier.id;
          return (
            <label
              key={courier.id}
              className={`p-4 border rounded-[2px] flex items-start justify-between gap-4 cursor-pointer transition-all ${
                isSelected
                  ? 'border-[#B05A26] bg-[#FFFBF5]'
                  : 'border-[#E6D2C0] bg-white hover:border-[#B05A26]'
              }`}
            >
              <div className="flex items-start gap-3">
                <input
                  type="radio"
                  name="courier_option"
                  checked={isSelected}
                  onChange={() => onSelectCourier(courier.id)}
                  className="mt-1 w-4 h-4 text-[#B05A26] border-[#C9B3A5] focus:ring-[#B05A26]"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-[#4A2A1C]">{courier.name}</span>
                    <span className="text-[11px] text-[#7A5644] bg-[#FFF6EA] px-2 py-0.5 rounded-[2px]">
                      {courier.etd}
                    </span>
                  </div>
                  <p className="text-xs text-[#7A5644] mt-1">{courier.description}</p>
                </div>
              </div>

              <span className="font-semibold text-sm text-[#4A2A1C] shrink-0">
                {courier.price === 0 ? 'FREE' : formatIDR(courier.price)}
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

