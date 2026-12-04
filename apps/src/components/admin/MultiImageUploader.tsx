'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp, ImagePlus, Link2, Trash2, UploadCloud } from 'lucide-react';
import { MediaPickerModal } from '../ui/MediaPickerModal';
import { MultiImageGalleryGrid } from './MultiImageGalleryGrid';

interface MultiImageUploaderProps {
  images: string[];
  onChange: (nextImages: string[]) => void;
  folder?: string;
  maxImages?: number;
  label?: string;
  aspect?: 'square' | 'video';
}

function normalizeImageUrl(raw: string): string {
  const clean = raw.trim();
  if (!clean) return '';
  const fileMatch = clean.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch?.[1]) {
    return `https://lh3.googleusercontent.com/d/${fileMatch[1]}`;
  }
  const openMatch = clean.match(/drive\.google\.com\/(?:open|uc)\?(?:[^#]*&)?id=([a-zA-Z0-9_-]+)/);
  if (openMatch?.[1]) {
    return `https://lh3.googleusercontent.com/d/${openMatch[1]}`;
  }
  return clean;
}

export function MultiImageUploader({
  images,
  onChange,
  folder = 'babyshalls/products',
  maxImages = 8,
  label = 'Images',
  aspect = 'square',
}: MultiImageUploaderProps) {
  const [manualUrl, setManualUrl] = useState('');
  const [showUrlDrawer, setShowUrlDrawer] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  const handleAddUrl = (url: string) => {
    const clean = normalizeImageUrl(url);
    if (!clean) return;
    if (images.includes(clean)) return;
    if (maxImages === 1) {
      onChange([clean]);
    } else if (images.length < maxImages) {
      onChange([...images, clean]);
    }
  };

  const handleRemove = (index: number) => {
    onChange(images.filter((_, idx) => idx !== index));
  };

  const handleSetPrimary = (index: number) => {
    if (index === 0) return;
    const selected = images[index];
    onChange([selected, ...images.filter((_, idx) => idx !== index)]);
  };

  const handleMove = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= images.length) return;
    const next = [...images];
    const current = next[index];
    next[index] = next[target];
    next[target] = current;
    onChange(next);
  };

  const canAddMore = maxImages === 1 || images.length < maxImages;

  return (
    <div className="space-y-3">
      {maxImages === 1 ? (
        <div className="space-y-2.5">
          {images.length > 0 ? (
            <div
              className={`relative group rounded-md overflow-hidden border border-[#E6D2C0] bg-[#FFFBF5] ${
                aspect === 'video' ? 'aspect-video max-h-[240px] w-full' : 'w-44 aspect-square'
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={images[0]} alt={label} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-[#4A2A1C]/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="h-8 px-3 rounded-md bg-white text-[#4A2A1C] hover:text-[#B05A26] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <UploadCloud className="w-3.5 h-3.5 text-[#B05A26]" />
                  <span>Replace Banner</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRemove(0)}
                  aria-label="Remove image"
                  className="h-8 px-2.5 rounded-md bg-white text-[#C0392B] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className={`w-full rounded-md border-2 border-dashed border-[#E6D2C0] hover:border-[#B05A26] bg-[#FFFBF5] hover:bg-[#FFF6EA] flex flex-col items-center justify-center gap-1.5 text-center p-6 transition-colors cursor-pointer ${
                aspect === 'video' ? 'min-h-[160px]' : 'min-h-[120px]'
              }`}
            >
              <UploadCloud className="w-6 h-6 text-[#B05A26]" />
              <span className="text-xs font-semibold text-[#4A2A1C]">
                Upload {label} (WebP Auto-Compressed)
              </span>
              <span className="text-[11px] text-[#7A5644]">
                Click to select image from device, Google Drive, or paste URL
              </span>
            </button>
          )}
        </div>
      ) : (
        <MultiImageGalleryGrid
          images={images}
          maxImages={maxImages}
          onOpenPicker={() => setPickerOpen(true)}
          onMove={handleMove}
          onSetPrimary={handleSetPrimary}
          onRemove={handleRemove}
        />
      )}

      {canAddMore && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <span className="text-[11px] text-[#7A5644]">
            {images.length}/{maxImages} uploaded · First image serves as the main storefront cover
          </span>
          <button
            type="button"
            onClick={() => setShowUrlDrawer((prev) => !prev)}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B05A26] hover:underline cursor-pointer"
          >
            <Link2 className="w-3 h-3" />
            <span>Add via URL / Google Drive</span>
            {showUrlDrawer ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>
      )}

      {canAddMore && showUrlDrawer && (
        <div className="flex gap-2 p-2.5 rounded-md bg-[#FFFBF5] border border-[#F2E4D6]">
          <div className="relative flex-1">
            <Link2 className="w-3.5 h-3.5 text-[#7A5644] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={manualUrl}
              onChange={(e) => setManualUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddUrl(manualUrl);
                  setManualUrl('');
                }
              }}
              placeholder="Paste image URL or Google Drive share link..."
              className="w-full h-9 pl-8 pr-3 text-xs bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] placeholder-[#C9B3A5] focus:outline-none focus:border-[#B05A26]"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              handleAddUrl(manualUrl);
              setManualUrl('');
            }}
            className="h-9 px-3.5 rounded-md bg-white border border-[#E6D2C0] text-xs font-semibold text-[#4A2A1C] hover:border-[#B05A26] hover:text-[#B05A26] inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
          >
            <ImagePlus className="w-3.5 h-3.5 text-[#B05A26]" />
            <span>Add URL</span>
          </button>
        </div>
      )}

      <MediaPickerModal
        isOpen={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onUploaded={handleAddUrl}
        folder={folder}
      />
    </div>
  );
}
