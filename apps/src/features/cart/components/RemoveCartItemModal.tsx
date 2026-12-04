'use client';

import React from 'react';
import { X } from 'lucide-react';

interface RemoveCartItemModalProps {
  productTitle: string | null;
  onClose: () => void;
  onMoveToWishlist: () => void;
  onConfirmDelete: () => void;
}

export function RemoveCartItemModal({
  productTitle,
  onClose,
  onMoveToWishlist,
  onConfirmDelete,
}: RemoveCartItemModalProps) {
  if (!productTitle) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#4A2A1C]/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-[4px] max-w-md w-full p-6 shadow-xl border border-[#E6D2C0] space-y-4 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between border-b border-[#F2E4D6] pb-3">
          <h3 className="font-semibold text-base text-[#4A2A1C]">Remove item from bag?</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close confirmation"
            className="p-1 text-[#7A5644] hover:text-[#4A2A1C] cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <p className="text-xs text-[#7A5644] leading-relaxed">
          Are you sure you want to remove <strong>{productTitle}</strong>? You can also save it to
          your Wishlist to find it easily later.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2 bg-[#FFF6EA] hover:bg-[#F2E4D6] text-[#7A5644] text-xs font-semibold rounded-[2px] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onMoveToWishlist}
            className="w-full sm:w-auto px-4 py-2 bg-[#FFF6EA] hover:bg-[#FBE6D8] text-[#B05A26] border border-[#E6D2C0] text-xs font-semibold rounded-[2px] transition-colors cursor-pointer"
          >
            Move to Wishlist
          </button>
          <button
            type="button"
            onClick={onConfirmDelete}
            className="w-full sm:w-auto px-4 py-2 bg-[#C0392B] hover:bg-[#C0392B]/90 text-white text-xs font-semibold rounded-[2px] transition-colors shadow-xs cursor-pointer"
          >
            Remove
          </button>
        </div>
      </div>
    </div>
  );
}

