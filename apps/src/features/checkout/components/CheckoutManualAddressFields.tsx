'use client';

import React from 'react';
import { ArrowLeft } from 'lucide-react';
import type { RegionOption } from '@/hooks/useShipping';
import { CheckoutRegionPicker } from './CheckoutRegionPicker';

interface CheckoutManualAddressFieldsProps {
  savedCount: number;
  onSwitchToSaved: () => void;
  recipientName: string;
  onRecipientNameChange: (val: string) => void;
  recipientPhone: string;
  onRecipientPhoneChange: (val: string) => void;
  recipientEmail: string;
  onRecipientEmailChange: (val: string) => void;
  addressLine: string;
  onAddressLineChange: (val: string) => void;
  city: string;
  onCityChange: (val: string) => void;
  postalCode: string;
  onPostalCodeChange: (val: string) => void;
  regionQuery: string;
  onRegionQueryChange: (val: string) => void;
  selectedRegion: RegionOption | null;
  regionOptions: RegionOption[];
  isRegionsLoading: boolean;
  isRegionDropdownOpen: boolean;
  onRegionDropdownOpenChange: (open: boolean) => void;
  onSelectRegion: (region: RegionOption) => void;
}

export function CheckoutManualAddressFields({
  savedCount,
  onSwitchToSaved,
  recipientName,
  onRecipientNameChange,
  recipientPhone,
  onRecipientPhoneChange,
  recipientEmail,
  onRecipientEmailChange,
  addressLine,
  onAddressLineChange,
  city,
  onCityChange,
  postalCode,
  onPostalCodeChange,
  regionQuery,
  onRegionQueryChange,
  selectedRegion,
  regionOptions,
  isRegionsLoading,
  isRegionDropdownOpen,
  onRegionDropdownOpenChange,
  onSelectRegion,
}: CheckoutManualAddressFieldsProps) {
  return (
    <div>
      {savedCount > 0 && (
        <div className="mb-4 pb-3 border-b border-[#F2E4D6] flex items-center justify-between gap-2">
          <span className="text-xs text-[#7A5644]">
            Entering a new shipping address for this order.
          </span>
          <button
            type="button"
            onClick={onSwitchToSaved}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#B05A26] hover:underline shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Choose from Saved Addresses ({savedCount})</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <div>
          <label className="block text-xs text-[#7A5644] font-medium mb-1">Recipient Name *</label>
          <input
            type="text"
            value={recipientName}
            onChange={(e) => onRecipientNameChange(e.target.value)}
            placeholder="Full name of recipient"
            className="w-full text-xs px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#7A5644] font-medium mb-1">WhatsApp Number *</label>
          <input
            type="text"
            value={recipientPhone}
            onChange={(e) => onRecipientPhoneChange(e.target.value)}
            placeholder="08xxxxxxxxxx"
            className="w-full text-xs px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
          />
        </div>
      </div>

      <div className="mb-4">
        <label className="block text-xs text-[#7A5644] font-medium mb-1">
          Complete Street Address (Street, House No., Building, District) *
        </label>
        <textarea
          rows={2}
          value={addressLine}
          onChange={(e) => onAddressLineChange(e.target.value)}
          placeholder="e.g. Jl. Cempaka No. 12, Klojen"
          className="w-full text-xs px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
        />
      </div>

      <div className="mb-4">
        <label className="block text-xs text-[#7A5644] font-medium mb-1">
          Email (Optional, for tracking &amp; receipt notifications)
        </label>
        <input
          type="email"
          value={recipientEmail}
          onChange={(e) => onRecipientEmailChange(e.target.value)}
          placeholder="email@example.com"
          className="w-full text-xs px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
        />
      </div>

      <CheckoutRegionPicker
        compact={false}
        regionQuery={regionQuery}
        onRegionQueryChange={onRegionQueryChange}
        selectedRegion={selectedRegion}
        regionOptions={regionOptions}
        isRegionsLoading={isRegionsLoading}
        isRegionDropdownOpen={isRegionDropdownOpen}
        onRegionDropdownOpenChange={onRegionDropdownOpenChange}
        onSelectRegion={onSelectRegion}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs text-[#7A5644] font-medium mb-1">City / Regency *</label>
          <input
            type="text"
            value={city}
            onChange={(e) => onCityChange(e.target.value)}
            className="w-full text-xs px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#7A5644] font-medium mb-1">Postal Code</label>
          <input
            type="text"
            value={postalCode}
            onChange={(e) => onPostalCodeChange(e.target.value)}
            className="w-full text-xs px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
          />
        </div>
      </div>
    </div>
  );
}

