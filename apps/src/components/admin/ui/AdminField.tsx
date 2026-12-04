'use client';

import React from 'react';

interface AdminFieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}

export function AdminField({
  label,
  htmlFor,
  required = false,
  hint,
  error,
  className = '',
  children,
}: AdminFieldProps) {
  return (
    <div className={className}>
      <label
        htmlFor={htmlFor}
        className="block text-xs font-semibold text-[#4A2A1C] mb-1.5"
      >
        <span>{label}</span>
        {required && <span className="text-[#C0392B] ml-0.5">*</span>}
      </label>
      {children}
      {error ? (
        <p role="alert" className="text-[11px] font-medium text-[#C0392B] mt-1">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[11px] text-[#7A5644] mt-1">{hint}</p>
      ) : null}
    </div>
  );
}

