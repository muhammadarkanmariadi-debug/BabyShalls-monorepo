'use client';

import React from 'react';

export function normalizeWhatsAppNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('8')) {
    return `62${digits}`;
  }
  return digits;
}

interface PhoneInputProps {
  value: string;
  onChange: (digits: string) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  error?: string;
  id?: string;
  ariaLabel?: string;
  className?: string;
}

export function PhoneInput({
  value,
  onChange,
  placeholder = '6281234567890',
  required = false,
  disabled = false,
  error,
  id,
  ariaLabel,
  className = '',
}: PhoneInputProps) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, '');
    onChange(digits);
  };

  const handleBlur = () => {
    if (!value) return;
    const normalized = normalizeWhatsAppNumber(value);
    if (normalized !== value) {
      onChange(normalized);
    }
  };

  return (
    <div
      className={`flex items-center h-10 bg-white border rounded-md overflow-hidden transition-colors ${error
        ? 'border-[#C0392B] focus-within:border-[#C0392B]'
        : 'border-[#E6D2C0] focus-within:border-[#B05A26]'
        } ${disabled ? 'opacity-60 bg-[#FFFBF5] cursor-not-allowed' : ''} ${className}`}
    >
      <span className="px-2.5 h-full flex items-center bg-[#FFFBF5] border-r border-[#E6D2C0] text-[11px] font-semibold text-[#7A5644] select-none shrink-0">
        WA
      </span>
      <input
        id={id}
        type="tel"
        inputMode="numeric"
        aria-label={ariaLabel}
        aria-invalid={Boolean(error)}
        required={required}
        disabled={disabled}
        value={value}
        onChange={handleChange}
        onBlur={handleBlur}
        placeholder={placeholder}
        className="w-full h-full px-3 bg-transparent text-xs font-mono font-semibold text-[#4A2A1C] placeholder-[#C9B3A5] focus:outline-none"
      />
    </div>
  );
}

