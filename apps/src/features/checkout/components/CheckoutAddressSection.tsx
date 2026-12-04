'use client';

import React from 'react';
import Link from 'next/link';
import { Loader2, MapPin, Plus, Settings2 } from 'lucide-react';
import type { AccountAddress } from '@/hooks/useAccount';
import type { RegionOption } from '@/hooks/useShipping';
import { CheckoutManualAddressFields } from './CheckoutManualAddressFields';
import { CheckoutRegionPicker } from './CheckoutRegionPicker';

export type CheckoutAddressMode = 'saved' | 'manual';

interface CheckoutAddressSectionProps {
  savedAddresses: AccountAddress[];
  isAddressesLoading: boolean;
  addressMode: CheckoutAddressMode;
  selectedAddressId: string | null;
  onSelectSavedAddress: (address: AccountAddress) => void;
  onSwitchToManual: () => void;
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

export const CheckoutAddressSection: React.FC<CheckoutAddressSectionProps> = ({
  savedAddresses,
  isAddressesLoading,
  addressMode,
  selectedAddressId,
  onSelectSavedAddress,
  onSwitchToManual,
  onSwitchToSaved,
  regionQuery,
  onRegionQueryChange,
  selectedRegion,
  regionOptions,
  isRegionsLoading,
  isRegionDropdownOpen,
  onRegionDropdownOpenChange,
  onSelectRegion,
  ...manualProps
}) => {
  const hasSavedAddresses = savedAddresses.length > 0;
  const activeSavedAddress =
    addressMode === 'saved'
      ? savedAddresses.find((addr) => addr.id === selectedAddressId) || null
      : null;

  return (
    <div className="bg-white p-6 sm:p-7 border border-[#F2E4D6] rounded-[2px]">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <h2 className="text-lg font-medium text-[#4A2A1C] flex items-center gap-2">
          <span className="w-6 h-6 rounded-full bg-[#FFF6EA] text-[#B05A26] text-xs font-bold flex items-center justify-center">
            1
          </span>
          <span>Shipping Address</span>
        </h2>
        <div className="flex items-center gap-2.5">
          {!isAddressesLoading &&
            (activeSavedAddress?.isDefault ? (
              <span className="text-xs text-[#2A6E37] bg-[#DDF1E5] px-2.5 py-0.5 rounded-[2px] font-medium">
                Primary Address
              </span>
            ) : activeSavedAddress ? (
              <span className="text-xs text-[#B05A26] bg-[#FFF6EA] border border-[#E6D2C0] px-2.5 py-0.5 rounded-[2px] font-medium">
                Saved Address
              </span>
            ) : (
              <span className="text-xs text-[#7A5644] bg-[#FFF6EA] border border-[#E6D2C0] px-2.5 py-0.5 rounded-[2px] font-medium">
                New Address
              </span>
            ))}
          {hasSavedAddresses && (
            <Link
              href="/account"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7A5644] hover:text-[#B05A26] transition-colors"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>Manage</span>
            </Link>
          )}
        </div>
      </div>

      {isAddressesLoading ? (
        <div className="py-8 flex items-center justify-center gap-2 text-xs text-[#7A5644]">
          <Loader2 className="w-4 h-4 animate-spin text-[#B05A26]" />
          <span>Loading your saved addresses...</span>
        </div>
      ) : hasSavedAddresses && addressMode === 'saved' ? (
        <div>
          <p className="text-xs text-[#7A5644] mb-3">
            Select a saved shipping address from your profile, or enter a different delivery address.
          </p>
          <div className="flex flex-col gap-3">
            {savedAddresses.map((addr) => {
              const isSelected = addr.id === selectedAddressId;
              return (
                <label
                  key={addr.id}
                  className={`p-4 border rounded-[2px] flex items-start gap-3 cursor-pointer transition-all ${
                    isSelected
                      ? 'border-[#B05A26] bg-[#FFFBF5]'
                      : 'border-[#E6D2C0] bg-white hover:border-[#B05A26]'
                  }`}
                >
                  <input
                    type="radio"
                    name="saved_shipping_address"
                    checked={isSelected}
                    onChange={() => onSelectSavedAddress(addr)}
                    className="mt-1 w-4 h-4 text-[#B05A26] border-[#C9B3A5] focus:ring-[#B05A26] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#4A2A1C]">
                        <MapPin className="w-3.5 h-3.5 text-[#B05A26]" />
                        {addr.label}
                      </span>
                      {addr.isDefault && (
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-[#2A6E37] bg-[#DDF1E5] px-2 py-0.5 rounded-[2px]">
                          Primary
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-medium text-[#4A2A1C]">
                      {addr.receiverName}{' '}
                      <span className="font-normal text-[#7A5644]">· {addr.receiverPhone}</span>
                    </p>
                    <p className="text-xs text-[#7A5644] mt-1 leading-relaxed">
                      {addr.streetAddress}
                      {addr.subdistrict ? `, ${addr.subdistrict}` : ''}
                      {addr.city ? `, ${addr.city}` : ''}
                      {addr.postalCode ? ` ${addr.postalCode}` : ''}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
          <button
            type="button"
            onClick={onSwitchToManual}
            className="mt-3 w-full py-2.5 px-4 border border-dashed border-[#EFA27A] bg-[#FFFBF5] hover:bg-[#FFF6EA] text-[#B05A26] text-xs font-semibold rounded-[2px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Use a Different Address</span>
          </button>
          <CheckoutRegionPicker
            compact
            regionQuery={regionQuery}
            onRegionQueryChange={onRegionQueryChange}
            selectedRegion={selectedRegion}
            regionOptions={regionOptions}
            isRegionsLoading={isRegionsLoading}
            isRegionDropdownOpen={isRegionDropdownOpen}
            onRegionDropdownOpenChange={onRegionDropdownOpenChange}
            onSelectRegion={onSelectRegion}
          />
        </div>
      ) : (
        <CheckoutManualAddressFields
          savedCount={savedAddresses.length}
          onSwitchToSaved={onSwitchToSaved}
          regionQuery={regionQuery}
          onRegionQueryChange={onRegionQueryChange}
          selectedRegion={selectedRegion}
          regionOptions={regionOptions}
          isRegionsLoading={isRegionsLoading}
          isRegionDropdownOpen={isRegionDropdownOpen}
          onRegionDropdownOpenChange={onRegionDropdownOpenChange}
          onSelectRegion={onSelectRegion}
          {...manualProps}
        />
      )}
    </div>
  );
};
