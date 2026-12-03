'use client';

import React from 'react';
import Link from 'next/link';
import {
  MapPin,
  Search,
  Loader2,
  Plus,
  Check,
  ArrowLeft,
  Settings2,
} from 'lucide-react';
import type { AccountAddress } from '@/hooks/useAccount';
import type { RegionOption } from '@/hooks/useShipping';

export type CheckoutAddressMode = 'saved' | 'manual';

interface CheckoutAddressSectionProps {
  savedAddresses: AccountAddress[];
  isAddressesLoading: boolean;
  addressMode: CheckoutAddressMode;
  selectedAddressId: string | null;
  onSelectSavedAddress: (address: AccountAddress) => void;
  onSwitchToManual: () => void;
  onSwitchToSaved: () => void;

  // Manual form & shared values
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

  // Shipping destination search (Malang origin rates)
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
}) => {
  const hasSavedAddresses = savedAddresses.length > 0;
  const activeSavedAddress =
    addressMode === 'saved'
      ? savedAddresses.find((addr) => addr.id === selectedAddressId) || null
      : null;

  const headerBadge = (() => {
    if (isAddressesLoading) return null;
    if (activeSavedAddress?.isDefault) {
      return (
        <span className="text-xs text-[#2A6E37] bg-[#DDF1E5] px-2.5 py-0.5 rounded-[2px] font-medium">
          Primary Address
        </span>
      );
    }
    if (activeSavedAddress) {
      return (
        <span className="text-xs text-[#B05A26] bg-[#FFF6EA] border border-[#E6D2C0] px-2.5 py-0.5 rounded-[2px] font-medium">
          Saved Address
        </span>
      );
    }
    return (
      <span className="text-xs text-[#7A5644] bg-[#FFF6EA] border border-[#E6D2C0] px-2.5 py-0.5 rounded-[2px] font-medium">
        New Address
      </span>
    );
  })();

  const renderRegionSearchField = (compact = false) => (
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
          {headerBadge}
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

          {renderRegionSearchField(true)}
        </div>
      ) : (
        <div>
          {hasSavedAddresses && (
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
                <span>Choose from Saved Addresses ({savedAddresses.length})</span>
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs text-[#7A5644] font-medium mb-1">
                Recipient Name *
              </label>
              <input
                type="text"
                value={recipientName}
                onChange={(e) => onRecipientNameChange(e.target.value)}
                placeholder="Full name of recipient"
                className="w-full text-xs px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#7A5644] font-medium mb-1">
                WhatsApp Number *
              </label>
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

          {renderRegionSearchField(false)}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#7A5644] font-medium mb-1">
                City / Regency *
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => onCityChange(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#7A5644] font-medium mb-1">
                Postal Code
              </label>
              <input
                type="text"
                value={postalCode}
                onChange={(e) => onPostalCodeChange(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

