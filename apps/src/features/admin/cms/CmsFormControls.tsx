'use client';

import React from 'react';
import { Palette } from 'lucide-react';
import { AdminField } from '@/components/admin/ui/AdminField';
import { BG_SWATCHES } from './cms-constants';

export function BgColorPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <label className="font-semibold text-[#4A2A1C] flex items-center gap-1.5">
        <Palette className="w-3.5 h-3.5 text-[#B05A26]" />
        <span>{label}</span>
      </label>
      <div className="flex flex-wrap items-center gap-2">
        {BG_SWATCHES.map((hex) => (
          <button
            key={hex}
            type="button"
            onClick={() => onChange(hex)}
            aria-label={`Select color ${hex}`}
            className={`w-7 h-7 rounded-full border-2 cursor-pointer ${value.toUpperCase() === hex ? 'border-[#4A2A1C] scale-110' : 'border-[#E6D2C0]'
              }`}
            style={{ backgroundColor: hex }}
            title={hex}
          />
        ))}
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label={label}
          className="w-8 h-8 rounded-md border border-[#E6D2C0] cursor-pointer"
        />
        <span className="font-mono text-[11px] text-[#7A5644]">{value}</span>
      </div>
    </div>
  );
}

export function CmsInputField({
  label,
  value,
  onChange,
  error,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  return (
    <AdminField label={label} error={error}>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full h-10 px-3 rounded-md border bg-white text-[#4A2A1C] focus:outline-none ${error ? 'border-[#C0392B]' : 'border-[#E6D2C0] focus:border-[#B05A26]'
          }`}
      />
    </AdminField>
  );
}

export function CmsTextareaField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="block font-semibold text-[#4A2A1C] mb-1.5">{label}</label>
      <textarea
        rows={3}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full p-3 rounded-md border border-[#E6D2C0] bg-white text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
      />
    </div>
  );
}

