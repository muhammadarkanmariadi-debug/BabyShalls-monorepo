'use client';

import React from 'react';

interface ProfileFamilyFieldsProps {
  parentName: string;
  onParentNameChange: (val: string) => void;
  childName: string;
  onChildNameChange: (val: string) => void;
  childAge: string;
  onChildAgeChange: (val: string) => void;
  emailOptIn: boolean;
  onEmailOptInChange: (val: boolean) => void;
}

export function ProfileFamilyFields({
  parentName,
  onParentNameChange,
  childName,
  onChildNameChange,
  childAge,
  onChildAgeChange,
  emailOptIn,
  onEmailOptInChange,
}: ProfileFamilyFieldsProps) {
  return (
    <div className="pt-2 border-t border-[#F2E4D6]">
      <p className="text-[11px] font-bold uppercase tracking-wider text-[#B05A26] mb-4">
        Family &amp; Reading Preferences
      </p>
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 sm:items-center gap-1.5 sm:gap-4">
          <label htmlFor="profile-parent" className="sm:col-span-4 sm:text-right text-[#7A5644] font-medium">
            Parent / Guardian
          </label>
          <div className="sm:col-span-8">
            <input
              id="profile-parent"
              type="text"
              value={parentName}
              onChange={(e) => onParentNameChange(e.target.value)}
              placeholder="Optional guardian name for workshops"
              className="w-full px-3.5 py-2.5 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] placeholder:text-[#C9B3A5] focus:outline-none focus:border-[#B05A26] transition-colors"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 sm:items-center gap-1.5 sm:gap-4">
          <label htmlFor="profile-child-name" className="sm:col-span-4 sm:text-right text-[#7A5644] font-medium">
            Little One&apos;s Info
          </label>
          <div className="sm:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              id="profile-child-name"
              type="text"
              value={childName}
              onChange={(e) => onChildNameChange(e.target.value)}
              placeholder="Child's name"
              className="w-full px-3.5 py-2.5 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] placeholder:text-[#C9B3A5] focus:outline-none focus:border-[#B05A26] transition-colors"
            />
            <input
              id="profile-child-age"
              type="text"
              value={childAge}
              onChange={(e) => onChildAgeChange(e.target.value)}
              placeholder="Age (e.g. 2 years old)"
              className="w-full px-3.5 py-2.5 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] placeholder:text-[#C9B3A5] focus:outline-none focus:border-[#B05A26] transition-colors"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 sm:items-start gap-1.5 sm:gap-4">
          <span className="hidden sm:block sm:col-span-4" />
          <div className="sm:col-span-8">
            <label className="inline-flex items-start gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={emailOptIn}
                onChange={(e) => onEmailOptInChange(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#B05A26] rounded cursor-pointer"
              />
              <span className="text-xs text-[#4A2A1C] leading-relaxed">
                Receive curated book picks, Malang workshop invites, and boutique promotions via
                email.
              </span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}

