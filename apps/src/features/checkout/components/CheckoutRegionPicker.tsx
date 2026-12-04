'use client';

import React from 'react';
import { Check, Loader2, Search } from 'lucide-react';
import type { RegionOption } from '@/hooks/useShipping';

interface CheckoutRegionPickerProps {
  compact?: boolean;
  regionQuery: string;
  onRegionQueryChange: (val: string) => void;
  selectedRegion: RegionOption | null;
  regionOptions: RegionOption[];
  isRegionsLoading: boolean;
  isRegionDropdownOpen: boolean;
  onRegionDropdownOpenChange: (open: boolean) => void;
  onSelectRegion: (region: RegionOption) => void;
}

export function CheckoutRegionPicker({
  compact = false,
  regionQuery,
  onRegionQueryChange,
  selectedRegion,
  regionOptions,
  isRegionsLoading,
  isRegionDropdownOpen,
  onRegionDropdownOpenChange,
  onSelectRegion,
}: CheckoutRegionPickerProps) {
  return (
    <div className={compact ? 'mt-4 pt-4 border-t border-[#F2E4D6] relative' : 'mb-4 relative'}>
      <label className="block text-xs text-[#7A5644] font-medium mb-1">
        {compact
          ? 'Shipping Destination District / City (for Malang courier rates) *'
          : 'Search Destination District / City (Shipping rates from Malang) *'}
      </label>
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-[#7A5644] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={regionQuery}
          onFocus={() => onRegionDropdownOpenChange(true)}
          onChange={(e) => {
            onRegionQueryChange(e.target.value);
            onRegionDropdownOpenChange(true);
          }}
          placeholder="Type district or city (e.g. Klojen, Surabaya, Jakarta)..."
          className="w-full text-xs pl-8 pr-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
        />
      </div>
      {compact && selectedRegion && !isRegionDropdownOpen && (
        <p className="text-[11px] text-[#2A6E37] mt-1 flex items-center gap-1">
          <Check className="w-3 h-3 shrink-0" />
          <span>
            Rate destination matched: {selectedRegion.districtName}, {selectedRegion.cityName}
          </span>
        </p>
      )}
      {isRegionDropdownOpen && (
        <div className="absolute z-20 left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-white border border-[#E6D2C0] rounded-[2px] shadow-md">
          {isRegionsLoading ? (
            <div className="p-3 text-xs text-[#7A5644] flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Searching shipping destinations...</span>
            </div>
          ) : regionOptions.length === 0 ? (
            <div className="p-3 text-xs text-[#7A5644]">
              Destination not found. Try another district/city keyword.
            </div>
          ) : (
            regionOptions.map((reg) => (
              <button
                key={reg.id}
                type="button"
                onClick={() => {
                  onSelectRegion(reg);
                  onRegionDropdownOpenChange(false);
                }}
                className="w-full text-left px-3 py-2 text-xs text-[#4A2A1C] hover:bg-[#FFF6EA] border-b border-[#F2E4D6] last:border-b-0 cursor-pointer"
              >
                <span className="font-medium">
                  {reg.districtName}, {reg.cityName}
                </span>
                <span className="text-[#7A5644]"> · {reg.provinceName}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

