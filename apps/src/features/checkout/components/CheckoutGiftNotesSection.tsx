'use client';

import React from 'react';
import { Gift } from 'lucide-react';

interface CheckoutGiftNotesSectionProps {
  isGift: boolean;
  onIsGiftChange: (val: boolean) => void;
  giftNote: string;
  onGiftNoteChange: (val: string) => void;
  orderNotes: string;
  onOrderNotesChange: (val: string) => void;
}

export function CheckoutGiftNotesSection({
  isGift,
  onIsGiftChange,
  giftNote,
  onGiftNoteChange,
  orderNotes,
  onOrderNotesChange,
}: CheckoutGiftNotesSectionProps) {
  return (
    <div className="bg-white p-6 sm:p-7 border border-[#F2E4D6] rounded-[2px]">
      <h2 className="text-lg font-medium text-[#4A2A1C] flex items-center gap-2 mb-5">
        <span className="w-6 h-6 rounded-full bg-[#FFF6EA] text-[#B05A26] text-xs font-bold flex items-center justify-center">
          3
        </span>
        <span>Gift Wrapping &amp; Order Notes</span>
      </h2>

      <div className="flex items-center justify-between pb-4 border-b border-[#F2E4D6] mb-4">
        <div className="flex items-center gap-3">
          <Gift className="w-5 h-5 text-[#B05A26]" />
          <div>
            <p className="text-sm font-semibold text-[#4A2A1C]">
              Complimentary Gift Wrapping &amp; Greeting Card
            </p>
            <p className="text-xs text-[#7A5644]">
              Wrapped in aesthetic kraft paper &amp; signature BabyShalls ribbon (Free Promo)
            </p>
          </div>
        </div>
        <label className="relative inline-flex items-center cursor-pointer">
          <input
            type="checkbox"
            checked={isGift}
            onChange={(e) => onIsGiftChange(e.target.checked)}
            className="sr-only peer"
          />
          <div className="w-9 h-5 bg-[#E6D2C0] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-[#E6D2C0] after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#B05A26]" />
        </label>
      </div>

      {isGift && (
        <div className="mb-4">
          <label className="block text-xs text-[#7A5644] font-medium mb-1">
            Personalized Message for Gift Card
          </label>
          <textarea
            rows={3}
            value={giftNote}
            onChange={(e) => onGiftNoteChange(e.target.value)}
            placeholder="e.g. Happy 3rd Birthday Kenzo! Wishing you joyful learning and big smiles."
            className="w-full text-xs px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
          />
        </div>
      )}

      <div>
        <label className="block text-xs text-[#7A5644] font-medium mb-1">
          Special Instructions for Seller (Optional)
        </label>
        <input
          type="text"
          value={orderNotes}
          onChange={(e) => onOrderNotesChange(e.target.value)}
          placeholder="e.g. Please include a BabyShalls bookmark or deliver before 4:00 PM"
          className="w-full text-xs px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
        />
      </div>
    </div>
  );
}

