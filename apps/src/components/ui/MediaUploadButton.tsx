'use client';

import React, { useState } from 'react';
import { UploadCloud } from 'lucide-react';
import { MediaPickerModal } from './MediaPickerModal';

interface MediaUploadButtonProps {
  onUploaded: (publicUrl: string) => void;
  buttonLabel?: string;
  folder?: string;
  maxFileSizeBytes?: number;
  className?: string;
  disabled?: boolean;
}

export function MediaUploadButton({
  onUploaded,
  buttonLabel = 'Upload / Import Media',
  folder = 'babyshalls',
  maxFileSizeBytes = 5_000_000,
  className = '',
  disabled = false,
}: MediaUploadButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
        className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-md border border-[#E6D2C0] bg-[#FFFBF5] text-xs font-semibold text-[#4A2A1C] hover:bg-[#FFF6EA] hover:border-[#B05A26] transition-colors cursor-pointer disabled:opacity-50 ${className}`}
      >
        <UploadCloud className="w-4 h-4 text-[#B05A26]" />
        <span>{buttonLabel}</span>
      </button>

      <MediaPickerModal
        isOpen={open}
        onClose={() => setOpen(false)}
        onUploaded={onUploaded}
        folder={folder}
        maxFileSizeBytes={maxFileSizeBytes}
      />
    </>
  );
}
