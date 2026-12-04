'use client';

import React from 'react';

interface SlugInputProps {
  value: string;
  onChange: (sanitized: string) => void;
  prefix?: string;
  uppercase?: boolean;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  error?: string;
  id?: string;
  ariaLabel?: string;
  className?: string;
}

export function SlugInput({
  value,
  onChange,
  prefix,
  uppercase = false,
  placeholder,
  required = false,
  disabled = false,
  error,
  id,
  ariaLabel,
  className = '',
}: SlugInputProps) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleaned = e.target.value.replace(/[^A-Za-z0-9_-]/g, '');
    onChange(uppercase ? cleaned.toUpperCase() : cleaned);
  };

  return (
    <div
      className={`flex items-center h-10 bg-white border rounded-md overflow-hidden transition-colors ${error
          ? 'border-[#C0392B] focus-within:border-[#C0392B]'
          : 'border-[#E6D2C0] focus-within:border-[#B05A26]'
        } ${disabled ? 'opacity-60 bg-[#FFFBF5] cursor-not-allowed' : ''} ${className}`}
    >
      {prefix && (
        <span className="px-2.5 h-full flex items-center bg-[#FFFBF5] border-r border-[#E6D2C0] text-[11px] font-mono text-[#7A5644] select-none shrink-0">
          {prefix}
        </span>
      )}
      <input
        id={id}
        type="text"
        aria-label={ariaLabel}
        aria-invalid={Boolean(error)}
        required={required}
        disabled={disabled}
        value={value}
        onChange={handleChange}
        placeholder={placeholder}
        className={`w-full h-full px-3 bg-transparent text-xs font-mono font-semibold text-[#4A2A1C] placeholder-[#C9B3A5] focus:outline-none ${uppercase ? 'uppercase' : ''
          }`}
      />
    </div>
  );
}

