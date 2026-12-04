'use client';

import React from 'react';
import { formatRupiahDigits } from '@/components/ui/CurrencyInput';

interface FormattedNumberInputProps {
  value: string;
  onChange: (rawDigits: string) => void;
  prefix?: string;
  suffix?: string;
  placeholder?: string;
  min?: number;
  max?: number;
  required?: boolean;
  disabled?: boolean;
  error?: string;
  size?: 'sm' | 'md';
  id?: string;
  ariaLabel?: string;
  className?: string;
}

export function FormattedNumberInput({
  value,
  onChange,
  prefix,
  suffix,
  placeholder = '0',
  min = 0,
  max,
  required = false,
  disabled = false,
  error,
  size = 'md',
  id,
  ariaLabel,
  className = '',
}: FormattedNumberInputProps) {
  const displayValue = formatRupiahDigits(value);
  const heightCls = size === 'sm' ? 'h-8' : 'h-10';

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, '');
    if (!digits) {
      onChange('');
      return;
    }
    let parsed = Number(digits);
    if (min > 0 && parsed === 0) {
      // Allow typing intermediate state cleanly; enforce max clamp immediately
    }
    if (max !== undefined && Number.isFinite(max) && parsed > max) {
      parsed = max;
    }
    onChange(String(parsed));
  };

  return (
    <div
      className={`flex items-center ${heightCls} bg-white border rounded-md overflow-hidden transition-colors ${error
          ? 'border-[#C0392B] focus-within:border-[#C0392B]'
          : 'border-[#E6D2C0] focus-within:border-[#B05A26]'
        } ${disabled ? 'opacity-60 bg-[#FFFBF5] cursor-not-allowed' : ''} ${className}`}
    >
      {prefix && (
        <span className="px-2.5 h-full flex items-center bg-[#FFFBF5] border-r border-[#E6D2C0] text-[11px] font-semibold text-[#7A5644] select-none shrink-0">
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
        className="w-full h-full px-3 bg-transparent text-xs font-semibold text-[#4A2A1C] placeholder-[#C9B3A5] tabular-nums focus:outline-none"
      />
      {suffix && (
        <span className="px-2.5 h-full flex items-center bg-[#FFFBF5] border-l border-[#E6D2C0] text-[11px] font-semibold text-[#7A5644] select-none shrink-0">
          {suffix}
        </span>
      )}
    </div>
  );
}

