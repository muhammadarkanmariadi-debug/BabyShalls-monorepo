'use client';

import React from 'react';

interface AddressFormFieldsProps {
  label: string;
  onLabelChange: (val: string) => void;
  receiverName: string;
  onReceiverNameChange: (val: string) => void;
  receiverPhone: string;
  onReceiverPhoneChange: (val: string) => void;
  streetAddress: string;
  onStreetAddressChange: (val: string) => void;
  city: string;
  onCityChange: (val: string) => void;
  subdistrict: string;
  onSubdistrictChange: (val: string) => void;
  postalCode: string;
  onPostalCodeChange: (val: string) => void;
  isDefault: boolean;
  onIsDefaultChange: (val: boolean) => void;
}

export function AddressFormFields({
  label,
  onLabelChange,
  receiverName,
  onReceiverNameChange,
  receiverPhone,
  onReceiverPhoneChange,
  streetAddress,
  onStreetAddressChange,
  city,
  onCityChange,
  subdistrict,
  onSubdistrictChange,
  postalCode,
  onPostalCodeChange,
  isDefault,
  onIsDefaultChange,
}: AddressFormFieldsProps) {
  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-[#7A5644] font-medium mb-1">Address Label</label>
          <select
            value={label}
            onChange={(e) => onLabelChange(e.target.value)}
            className="w-full px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] bg-white focus:outline-none focus:border-[#B05A26]"
          >
            <option value="Home">Home</option>
            <option value="Office">Office</option>
            <option value="Apartment">Apartment</option>
            <option value="Grandparents">Grandparents</option>
            <option value="Other">Other</option>
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className="block text-[#7A5644] font-medium mb-1">Recipient Name</label>
          <input
            type="text"
            value={receiverName}
            onChange={(e) => onReceiverNameChange(e.target.value)}
            placeholder="e.g. Dina Permata"
            required
            className="w-full px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] placeholder:text-[#C9B3A5] focus:outline-none focus:border-[#B05A26]"
          />
        </div>
      </div>

      <div>
        <label className="block text-[#7A5644] font-medium mb-1">
          Recipient WhatsApp / Phone
        </label>
        <input
          type="text"
          value={receiverPhone}
          onChange={(e) => onReceiverPhoneChange(e.target.value)}
          placeholder="0812-xxxx-xxxx"
          required
          className="w-full px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] placeholder:text-[#C9B3A5] focus:outline-none focus:border-[#B05A26]"
        />
      </div>

      <div>
        <label className="block text-[#7A5644] font-medium mb-1">
          Complete Street Address (Street, House No., Building, Landmark)
        </label>
        <textarea
          rows={3}
          value={streetAddress}
          onChange={(e) => onStreetAddressChange(e.target.value)}
          placeholder="Jl. Cempaka No. 12, RT 02 / RW 04, near security post..."
          required
          className="w-full px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] placeholder:text-[#C9B3A5] focus:outline-none focus:border-[#B05A26]"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-[#7A5644] font-medium mb-1">City / Regency</label>
          <input
            type="text"
            value={city}
            onChange={(e) => onCityChange(e.target.value)}
            placeholder="Kota Malang"
            required
            className="w-full px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
          />
        </div>

        <div>
          <label className="block text-[#7A5644] font-medium mb-1">District</label>
          <input
            type="text"
            value={subdistrict}
            onChange={(e) => onSubdistrictChange(e.target.value)}
            placeholder="Klojen"
            required
            className="w-full px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
          />
        </div>

        <div>
          <label className="block text-[#7A5644] font-medium mb-1">Postal Code</label>
          <input
            type="text"
            value={postalCode}
            onChange={(e) => onPostalCodeChange(e.target.value)}
            placeholder="65111"
            required
            className="w-full px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
          />
        </div>
      </div>

      <div className="pt-2 flex items-center gap-2">
        <input
          type="checkbox"
          id="isDefaultCheckbox"
          checked={isDefault}
          onChange={(e) => onIsDefaultChange(e.target.checked)}
          className="w-4 h-4 rounded-[2px] text-[#B05A26] accent-[#B05A26] focus:ring-0 cursor-pointer"
        />
        <label htmlFor="isDefaultCheckbox" className="text-xs text-[#4A2A1C] cursor-pointer">
          Set as primary shipping address
        </label>
      </div>
    </>
  );
}

