'use client';

import React, { useRef, useState } from 'react';
import { Camera, Cloud, HardDrive, UploadCloud } from 'lucide-react';
import { DROPBOX_APP_KEY, GOOGLE_API_KEY } from '@/lib/cloud-pickers';

export type MediaPickerTabId = 'local' | 'url' | 'gdrive' | 'dropbox';

interface MediaPickerTabsContentProps {
  activeTab: MediaPickerTabId;
  busy: boolean;
  externalUrl: string;
  onExternalUrlChange: (val: string) => void;
  onUploadFile: (file: File) => void;
  onImportUrl: (url: string) => void;
  onOpenGoogleDrive: () => void;
  onOpenDropbox: () => void;
}

export function MediaPickerTabsContent({
  activeTab,
  busy,
  externalUrl,
  onExternalUrlChange,
  onUploadFile,
  onImportUrl,
  onOpenGoogleDrive,
  onOpenDropbox,
}: MediaPickerTabsContentProps) {
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  if (activeTab === 'local') {
    return (
      <div className="space-y-3">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && onUploadFile(e.target.files[0])}
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && onUploadFile(e.target.files[0])}
        />

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const file = e.dataTransfer.files?.[0];
            if (file) onUploadFile(file);
          }}
          onClick={() => !busy && fileInputRef.current?.click()}
          className={`flex flex-col items-center justify-center rounded-md border-2 border-dashed p-8 text-center cursor-pointer transition-colors ${
            dragOver
              ? 'border-[#B05A26] bg-[#FBE6D8]/40'
              : 'border-[#E6D2C0] bg-[#FFFBF5] hover:border-[#B05A26]'
          }`}
        >
          <UploadCloud className="w-8 h-8 text-[#B05A26] mb-2" />
          <p className="text-xs font-semibold text-[#4A2A1C]">
            {busy ? 'Compressing to WebP & uploading...' : 'Click or drag & drop an image file here'}
          </p>
          <p className="text-[11px] text-[#7A5644] mt-1">
            JPG, PNG, WebP, AVIF (max. 5 MB, auto-converted to WebP)
          </p>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => cameraInputRef.current?.click()}
          className="w-full inline-flex items-center justify-center gap-2 rounded-md border border-[#E6D2C0] bg-white py-2.5 text-xs font-semibold text-[#4A2A1C] hover:bg-[#FFF6EA] disabled:opacity-50 cursor-pointer"
        >
          <Camera className="w-4 h-4 text-[#B05A26]" />
          <span>Take Photo from Camera</span>
        </button>
      </div>
    );
  }

  if (activeTab === 'url') {
    return (
      <div className="space-y-3">
        <p className="text-xs text-[#7A5644]">
          Paste a public image URL, <strong>Google Drive</strong> share link, or{' '}
          <strong>Dropbox</strong> link — the server will fetch and store it locally.
        </p>
        <input
          type="url"
          value={externalUrl}
          onChange={(e) => onExternalUrlChange(e.target.value)}
          placeholder="https://drive.google.com/file/d/... or https://www.dropbox.com/..."
          className="w-full h-10 rounded-md border border-[#E6D2C0] bg-white px-3.5 text-xs text-[#4A2A1C] placeholder-[#C9B3A5] focus:outline-none focus:border-[#B05A26]"
        />
        <button
          type="button"
          disabled={busy || !externalUrl.trim()}
          onClick={() => onImportUrl(externalUrl)}
          className="w-full h-10 rounded-md bg-[#B05A26] hover:bg-[#8E431A] text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
        >
          {busy ? 'Importing to server...' : 'Import & Save to Server'}
        </button>
      </div>
    );
  }

  if (activeTab === 'gdrive') {
    return (
      <div className="space-y-3 text-center py-2">
        <HardDrive className="w-9 h-9 text-[#B05A26] mx-auto" />
        <p className="text-xs text-[#7A5644]">
          Select photos directly from your Google Drive account using Google Picker.
        </p>
        {!GOOGLE_API_KEY && (
          <p className="rounded-md bg-[#FFF1C7] border border-[#F7C94B] px-3 py-2 text-[11px] text-[#8A5A00] text-left">
            <strong>Setup Note:</strong> Add <code>NEXT_PUBLIC_GOOGLE_API_KEY</code> to{' '}
            <code>.env.local</code> (and enable <em>Google Picker API</em> in Google Cloud Console),
            or use the <strong>Paste Link</strong> tab instead.
          </p>
        )}
        <button
          type="button"
          disabled={busy}
          onClick={onOpenGoogleDrive}
          className="w-full h-10 rounded-md bg-[#4A2A1C] hover:bg-[#7A5644] text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
        >
          {busy ? 'Opening Google Drive...' : 'Choose from Google Drive'}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3 text-center py-2">
      <Cloud className="w-9 h-9 text-[#B05A26] mx-auto" />
      <p className="text-xs text-[#7A5644]">
        Select photos directly from your Dropbox account using Dropbox Chooser.
      </p>
      {!DROPBOX_APP_KEY && (
        <p className="rounded-md bg-[#FFF1C7] border border-[#F7C94B] px-3 py-2 text-[11px] text-[#8A5A00] text-left">
          <strong>Setup Note:</strong> Add <code>NEXT_PUBLIC_DROPBOX_APP_KEY</code> to{' '}
          <code>.env.local</code> (from Dropbox App Console), or use the{' '}
          <strong>Paste Link</strong> tab instead.
        </p>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={onOpenDropbox}
        className="w-full h-10 rounded-md bg-[#3F5FA0] hover:bg-[#4A2A1C] text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
      >
        {busy ? 'Opening Dropbox...' : 'Choose from Dropbox'}
      </button>
    </div>
  );
}

