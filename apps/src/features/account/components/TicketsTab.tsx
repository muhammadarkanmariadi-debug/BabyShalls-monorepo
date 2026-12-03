'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import {
  Calendar,
  MapPin,
  Users,
  Plus,
  Loader2,
  Maximize2,
  X,
  Ticket,
} from 'lucide-react';
import type { AccountTicket } from '@/hooks/useAccount';
import { formatIDR } from '@/lib/utils';

interface TicketsTabProps {
  tickets: AccountTicket[];
  isLoading: boolean;
}

const getTicketStatusBadge = (status: string) => {
  switch (status.toUpperCase()) {
    case 'CHECKED_IN':
      return {
        label: 'Checked In',
        className: 'bg-[#DDF1E5] text-[#2A6E37] border border-[#A7DBB8]',
      };
    case 'CONFIRMED':
      return {
        label: 'Confirmed',
        className: 'bg-[#E4ECFB] text-[#3F5FA0] border border-[#92B2F3]/60',
      };
    default:
      return {
        label: 'Active Ticket',
        className: 'bg-[#DDF1E5] text-[#2A6E37] border border-[#A7DBB8]',
      };
  }
};

const getPaymentBadge = (paymentStatus: string) => {
  switch (paymentStatus.toUpperCase()) {
    case 'PAID':
      return {
        label: 'Paid',
        className: 'bg-[#DDF1E5] text-[#2A6E37]',
      };
    case 'PENDING':
      return {
        label: 'Payment Pending',
        className: 'bg-[#FFF1C7] text-[#8A5A00]',
      };
    default:
      return {
        label: 'Free Event',
        className: 'bg-[#FBE6D8] text-[#B05A26]',
      };
  }
};

export const TicketsTab: React.FC<TicketsTabProps> = ({
  tickets,
  isLoading,
}) => {
  const [enlargedTicket, setEnlargedTicket] = useState<AccountTicket | null>(null);

  return (
    <div className="bg-white border border-[#F2E4D6] rounded-md shadow-xs overflow-hidden">
      {/* Header */}
      <div className="px-6 py-5 border-b border-[#F2E4D6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-lg font-bold text-[#4A2A1C]">
            Workshop &amp; Event Tickets ({tickets.length})
          </h1>
          <p className="text-xs text-[#7A5644] mt-0.5">
            Present your QR e-ticket at the BabyShalls Malang boutique check-in desk
          </p>
        </div>

        <Link
          href="/events"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold rounded-md transition-colors self-start sm:self-auto shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Browse Workshops</span>
        </Link>
      </div>

      {/* Body */}
      <div className="p-6">
        {isLoading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-[#7A5644]">
            <Loader2 className="w-6 h-6 text-[#B05A26] animate-spin" />
            <span>Loading your workshop tickets...</span>
          </div>
        ) : tickets.length > 0 ? (
          <div className="space-y-4">
            {tickets.map((tkt) => {
              const qrValue = tkt.ticketCode || tkt.id;
              const statusBadge = getTicketStatusBadge(tkt.status);
              const paymentBadge = getPaymentBadge(tkt.paymentStatus);
              const formattedDate = tkt.event?.eventDate
                ? new Date(tkt.event.eventDate).toLocaleDateString('en-US', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })
                : 'Schedule TBA';

              return (
                <div
                  key={tkt.id}
                  className="border border-[#E6D2C0] rounded-md bg-[#FFFBF5] overflow-hidden flex flex-col sm:flex-row"
                >
                  {/* Left Ticket Details */}
                  <div className="flex-1 p-5 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded ${statusBadge.className}`}
                      >
                        {statusBadge.label}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded ${paymentBadge.className}`}
                      >
                        {paymentBadge.label}
                      </span>
                      {tkt.event?.price !== undefined && tkt.event.price > 0 && (
                        <span className="text-[11px] font-semibold text-[#4A2A1C]">
                          {formatIDR(tkt.event.price * tkt.ticketQuantity)}
                        </span>
                      )}
                    </div>

                    <div>
                      <h2 className="font-heading font-bold text-base text-[#4A2A1C]">
                        {tkt.event?.title || 'BabyShalls Workshop'}
                      </h2>
                      {tkt.event?.category && (
                        <p className="text-[11px] text-[#B05A26] font-medium mt-0.5">
                          {tkt.event.category}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5 text-xs text-[#7A5644]">
                      <p className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-[#B05A26] shrink-0" />
                        <span>
                          <strong className="text-[#4A2A1C]">{formattedDate}</strong>
                          {tkt.event?.timeString ? ` · ${tkt.event.timeString}` : ''}
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-[#B05A26] shrink-0" />
                        <span>{tkt.event?.location || 'BabyShalls Boutique Malang'}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Users className="w-3.5 h-3.5 text-[#B05A26] shrink-0" />
                        <span>
                          Attendee: <strong className="text-[#4A2A1C]">{tkt.childName}</strong>{' '}
                          ({tkt.childAge}) · Guardian: {tkt.participantName} ·{' '}
                          <strong>{tkt.ticketQuantity}</strong> seat
                          {tkt.ticketQuantity > 1 ? 's' : ''}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Perforated Divider + Real QR Code */}
                  <div className="sm:w-48 border-t sm:border-t-0 sm:border-l border-dashed border-[#E6D2C0] bg-white p-4 flex flex-col items-center justify-center text-center shrink-0">
                    <button
                      type="button"
                      onClick={() => setEnlargedTicket(tkt)}
                      className="p-2 rounded-md bg-white border border-[#F2E4D6] hover:border-[#B05A26] transition-colors cursor-pointer group relative"
                      title="Click to enlarge QR Code"
                    >
                      <QRCodeSVG
                        value={qrValue}
                        size={96}
                        bgColor="#FFFFFF"
                        fgColor="#4A2A1C"
                        level="M"
                      />
                      <span className="mt-1.5 inline-flex items-center justify-center gap-1 text-[10px] text-[#7A5644] group-hover:text-[#B05A26] font-medium">
                        <Maximize2 className="w-3 h-3" />
                        <span>Tap to enlarge</span>
                      </span>
                    </button>

                    <span className="mt-2 text-[11px] font-mono font-semibold text-[#4A2A1C] break-all">
                      {qrValue}
                    </span>
                    <span className="text-[10px] text-[#2A6E37] font-semibold mt-0.5">
                      Show at Check-In
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-12 text-center">
            <div className="w-12 h-12 rounded-full bg-[#DDF1E5] text-[#2A6E37] flex items-center justify-center mx-auto mb-3">
              <Ticket className="w-5 h-5" />
            </div>
            <h3 className="font-heading text-sm font-bold text-[#4A2A1C] mb-1">
              No Workshop Tickets Yet
            </h3>
            <p className="text-xs text-[#7A5644] mb-4 max-w-sm mx-auto">
              Join our storytelling mornings, sensory playdates, and creative workshops in Malang.
            </p>
            <Link
              href="/events"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold rounded-md transition-colors"
            >
              <span>Explore Upcoming Workshops</span>
            </Link>
          </div>
        )}
      </div>

      {/* QR Code Lightbox Modal */}
      {enlargedTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white border border-[#E6D2C0] rounded-md p-6 max-w-sm w-full shadow-2xl relative text-center">
            <button
              type="button"
              onClick={() => setEnlargedTicket(null)}
              className="absolute top-4 right-4 text-[#7A5644] hover:text-[#4A2A1C] p-1 cursor-pointer"
              aria-label="Close QR modal"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-heading text-base font-bold text-[#4A2A1C] pr-6">
              {enlargedTicket.event?.title || 'Workshop E-Ticket'}
            </h3>
            <p className="text-xs text-[#7A5644] mt-1 mb-5">
              Attendee: <strong>{enlargedTicket.childName}</strong> ({enlargedTicket.ticketQuantity}{' '}
              seat{enlargedTicket.ticketQuantity > 1 ? 's' : ''})
            </p>

            <div className="inline-block p-4 bg-white border-2 border-[#E6D2C0] rounded-md">
              <QRCodeSVG
                value={enlargedTicket.ticketCode || enlargedTicket.id}
                size={210}
                bgColor="#FFFFFF"
                fgColor="#4A2A1C"
                level="M"
              />
            </div>

            <p className="mt-3 font-mono text-xs font-bold text-[#B05A26] tracking-wide">
              {enlargedTicket.ticketCode || enlargedTicket.id}
            </p>
            <p className="text-[11px] text-[#7A5644] mt-1">
              Show this code to our staff at BabyShalls Malang check-in.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
