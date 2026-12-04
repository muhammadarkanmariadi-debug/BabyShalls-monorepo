'use client';

import React from 'react';
import { ArrowLeft, ArrowRight, ImagePlus, Star, Trash2 } from 'lucide-react';

interface MultiImageGalleryGridProps {
  images: string[];
  maxImages: number;
  onOpenPicker: () => void;
  onMove: (index: number, dir: -1 | 1) => void;
  onSetPrimary: (index: number) => void;
  onRemove: (index: number) => void;
}

export function MultiImageGalleryGrid({
  images,
  maxImages,
  onOpenPicker,
  onMove,
  onSetPrimary,
  onRemove,
}: MultiImageGalleryGridProps) {
  const visiblePlaceholderSlots =
    maxImages > 1 && images.length < maxImages
      ? Math.min(maxImages - images.length, Math.max(1, 5 - images.length))
      : 0;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
      {images.map((url, idx) => (
        <div
          key={`${url}-${idx}`}
          className={`relative group aspect-square rounded-md overflow-hidden border bg-[#FFFBF5] ${
            idx === 0 ? 'border-[#B05A26] ring-2 ring-[#B05A26]/20' : 'border-[#E6D2C0]'
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt={`Product photo ${idx + 1}`} className="w-full h-full object-cover" />
          {idx === 0 ? (
            <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-sm bg-[#B05A26] text-white text-[10px] font-bold">
              Cover Photo
            </span>
          ) : (
            <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-sm bg-[#4A2A1C]/75 text-white text-[10px] font-semibold">
              #{idx + 1}
            </span>
          )}

          <div className="absolute inset-x-0 bottom-0 p-1.5 bg-[#4A2A1C]/75 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1">
            {idx > 0 && (
              <button
                type="button"
                onClick={() => onMove(idx, -1)}
                title="Move left"
                aria-label="Move photo left"
                className="w-6 h-6 rounded-sm bg-white text-[#4A2A1C] hover:text-[#B05A26] flex items-center justify-center cursor-pointer"
              >
                <ArrowLeft className="w-3 h-3" />
              </button>
            )}
            {idx < images.length - 1 && (
              <button
                type="button"
                onClick={() => onMove(idx, 1)}
                title="Move right"
                aria-label="Move photo right"
                className="w-6 h-6 rounded-sm bg-white text-[#4A2A1C] hover:text-[#B05A26] flex items-center justify-center cursor-pointer"
              >
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
            {idx > 0 && (
              <button
                type="button"
                onClick={() => onSetPrimary(idx)}
                title="Set as Cover Photo"
                aria-label="Set as Cover Photo"
                className="w-6 h-6 rounded-sm bg-white text-[#B05A26] flex items-center justify-center cursor-pointer"
              >
                <Star className="w-3 h-3" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onRemove(idx)}
              title="Remove photo"
              aria-label="Remove photo"
              className="w-6 h-6 rounded-sm bg-white text-[#C0392B] flex items-center justify-center cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>
      ))}

      {Array.from({ length: visiblePlaceholderSlots }).map((_, slotIdx) => {
        const isCoverSlot = images.length === 0 && slotIdx === 0;
        const slotNumber = images.length + slotIdx + 1;
        return (
          <button
            key={`slot-${slotNumber}`}
            type="button"
            onClick={onOpenPicker}
            className={`aspect-square rounded-md border-2 border-dashed flex flex-col items-center justify-center gap-1 p-2 text-center transition-colors cursor-pointer ${
              isCoverSlot
                ? 'border-[#B05A26] bg-[#FFFBF5] hover:bg-[#FBE6D8]/40 text-[#B05A26]'
                : 'border-[#E6D2C0] bg-[#FFFBF5] hover:border-[#B05A26] hover:bg-[#FFF6EA] text-[#7A5644]'
            }`}
          >
            <ImagePlus className={`w-5 h-5 ${isCoverSlot ? 'text-[#B05A26]' : 'text-[#7A5644]'}`} />
            <span className="text-[11px] font-semibold text-[#4A2A1C] leading-tight">
              {isCoverSlot ? '* Cover Photo' : slotIdx === 0 ? 'Add Photo' : `Photo ${slotNumber}`}
            </span>
            <span className="text-[10px] text-[#7A5644]">1:1 WebP</span>
          </button>
        );
      })}
    </div>
  );
}

