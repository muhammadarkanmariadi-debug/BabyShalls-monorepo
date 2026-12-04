'use client';

import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { X } from 'lucide-react';
import type { AccountTicket } from '@/hooks/useAccount';

interface TicketQrModalProps {
  ticket: AccountTicket | null;
  onClose: () => void;
}

export function TicketQrModal({ ticket, onClose }: TicketQrModalProps) {
  if (!ticket) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#4A2A1C]/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white border border-[#E6D2C0] rounded-md p-6 max-w-sm w-full shadow-2xl relative text-center">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-[#7A5644] hover:text-[#4A2A1C] p-1 cursor-pointer"
          aria-label="Close QR modal"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="font-heading text-base font-bold text-[#4A2A1C] pr-6">
          {ticket.event?.title || 'Workshop E-Ticket'}
        </h3>
        <p className="text-xs text-[#7A5644] mt-1 mb-5">
          Attendee: <strong>{ticket.childName}</strong> ({ticket.ticketQuantity} seat
          {ticket.ticketQuantity > 1 ? 's' : ''})
        </p>

        <div className="inline-block p-4 bg-white border-2 border-[#E6D2C0] rounded-md">
          <QRCodeSVG
            value={ticket.ticketCode || ticket.id}
            size={210}
            bgColor="#FFFFFF"
            fgColor="#4A2A1C"
            level="M"
          />
        </div>

        <p className="mt-3 font-mono text-xs font-bold text-[#B05A26] tracking-wide">
          {ticket.ticketCode || ticket.id}
        </p>
        <p className="text-[11px] text-[#7A5644] mt-1">
          Show this code to our staff at BabyShalls Malang check-in.
        </p>
      </div>
    </div>
  );
}

