'use client';

import React, { useState } from 'react';
import { Cloud, HardDrive, Link2, UploadCloud, X } from 'lucide-react';
import { type MediaPickerTabId, MediaPickerTabsContent } from './MediaPickerTabsContent';
import { useMediaPickerActions } from './useMediaPickerActions';

interface MediaPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUploaded: (publicUrl: string) => void;
  folder?: string;
  maxFileSizeBytes?: number;
}

export function MediaPickerModal({
  isOpen,
  onClose,
  onUploaded,
  folder = 'babyshalls',
  maxFileSizeBytes = 5_000_000,
}: MediaPickerModalProps) {
  const [activeTab, setActiveTab] = useState<MediaPickerTabId>('local');
  const actions = useMediaPickerActions({ folder, maxFileSizeBytes, onUploaded, onClose });

  if (!isOpen) return null;

  const tabs: Array<{ id: MediaPickerTabId; label: string; icon: React.ReactNode }> = [
    { id: 'local', label: 'Device & Camera', icon: <UploadCloud className="w-3.5 h-3.5" /> },
    { id: 'url', label: 'Paste Link', icon: <Link2 className="w-3.5 h-3.5" /> },
    { id: 'gdrive', label: 'Google Drive', icon: <HardDrive className="w-3.5 h-3.5" /> },
    { id: 'dropbox', label: 'Dropbox', icon: <Cloud className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#4A2A1C]/45 p-4 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Upload and Import Media"
        className="w-full max-w-lg rounded-lg border border-[#E6D2C0] bg-white shadow-xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-[#F2E4D6] bg-[#FFFBF5] px-5 py-3.5">
          <div>
            <h3 className="font-heading text-sm font-bold text-[#4A2A1C]">
              Upload &amp; Import Media
            </h3>
            <p className="text-[11px] text-[#7A5644]">
              All images are automatically optimized and stored on server
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close media picker"
            className="rounded-md p-1.5 text-[#7A5644] hover:text-[#4A2A1C] hover:bg-[#FFF6EA] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex border-b border-[#F2E4D6] bg-[#FFFBF5] px-3 pt-2 gap-1 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-t-md px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-white text-[#B05A26] border border-b-0 border-[#E6D2C0]'
                  : 'text-[#7A5644] hover:text-[#4A2A1C]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="p-5">
          <MediaPickerTabsContent
            activeTab={activeTab}
            busy={actions.busy}
            externalUrl={actions.externalUrl}
            onExternalUrlChange={actions.setExternalUrl}
            onUploadFile={(file) => void actions.uploadLocalFile(file)}
            onImportUrl={(url) => void actions.importFromUrl(url)}
            onOpenGoogleDrive={() => void actions.handleOpenGoogleDrivePicker()}
            onOpenDropbox={() => void actions.handleOpenDropboxChooser()}
          />
        </div>
      </div>
    </div>
  );
}
