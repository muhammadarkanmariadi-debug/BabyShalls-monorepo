'use client';

import React from 'react';

interface SellerFormRowProps {
  label: string;
  required?: boolean;
  sublabel?: string;
  hint?: string;
  error?: string;
  htmlFor?: string;
  children: React.ReactNode;
}

export function SellerFormRow({
  label,
  required = false,
  sublabel,
  hint,
  error,
  htmlFor,
  children,
}: SellerFormRowProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-[164px_minmax(0,1fr)] gap-1.5 md:gap-5 items-start">
      <div className="md:text-right md:pt-2">
        <label
          htmlFor={htmlFor}
          className="inline-flex items-center md:justify-end gap-0.5 text-xs font-semibold text-[#4A2A1C] leading-snug"
        >
          {required && (
            <span className="text-[#B05A26] font-bold" aria-hidden="true">
              *
            </span>
          )}
          <span>{label}</span>
        </label>
        {sublabel && (
          <p className="text-[11px] text-[#7A5644] mt-0.5 leading-snug">{sublabel}</p>
        )}
      </div>

      <div className="min-w-0 space-y-1.5">
        {children}
        {error ? (
          <p className="text-[11px] font-medium text-[#C0392B]" role="alert">
            {error}
          </p>
        ) : hint ? (
          <p className="text-[11px] text-[#7A5644] leading-relaxed">{hint}</p>
        ) : null}
      </div>
    </div>
  );
}

