'use client';

import React from 'react';

interface CurrencyInputProps {
  value: string;
  onChange: (rawDigits: string) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  inputClassName?: string;
  prefix?: string;
  hidePrefix?: boolean;
  error?: string;
  size?: 'sm' | 'md';
  max?: number;
  id?: string;
  ariaLabel?: string;
}

export function formatRupiahDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  return Number(digits).toLocaleString('id-ID');
}

export function CurrencyInput({
  value,
  onChange,
  placeholder = '0',
  required = false,
  disabled = false,
  className = '',
  inputClassName = '',
  prefix = 'Rp',
  hidePrefix = false,
  error,
  size = 'md',
  max,
  id,
  ariaLabel,
}: CurrencyInputProps) {
  const displayValue = formatRupiahDigits(value);
  const heightCls = size === 'sm' ? 'h-8' : 'h-10';

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, '');
    if (!digits) {
      onChange('');
      return;
    }
    let parsed = Number(digits);
    if (max !== undefined && Number.isFinite(max) && parsed > max) {
      parsed = max;
    }
    onChange(String(parsed));
  };

  return (
    <div
      className={`flex items-center ${heightCls} bg-white border rounded-md overflow-hidden transition-colors ${
        error
          ? 'border-[#C0392B] focus-within:border-[#C0392B]'
          : 'border-[#E6D2C0] focus-within:border-[#B05A26]'
      } ${disabled ? 'opacity-60 bg-[#FFFBF5] cursor-not-allowed' : ''} ${className}`}
    >
      {!hidePrefix && (
        <span className="px-3 h-full flex items-center bg-[#FFFBF5] border-r border-[#E6D2C0] text-xs font-semibold text-[#7A5644] select-none shrink-0">
          {prefix}
        </span>
      )}
      <input
        id={id}
        type="text"
        inputMode="numeric"
        aria-label={ariaLabel}
        aria-invalid={Boolean(error)}
        required={required}
        disabled={disabled}
        value={displayValue}
        onChange={handleChange}
        placeholder={placeholder}
        className={`w-full h-full px-3 bg-transparent text-xs font-semibold text-[#4A2A1C] placeholder-[#C9B3A5] tabular-nums focus:outline-none ${inputClassName}`}
      />
    </div>
  );
}
