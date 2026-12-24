'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Calendar, Clock, CreditCard, MapPin, QrCode } from 'lucide-react';
import type { ChildData } from '../hooks/useEventRegistration';

interface EventTicketSuccessViewProps {
  issuedTicketId: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  location: string;
  parentName: string;
  phone: string;
  email: string;
  childrenList: ChildData[];
  totalPrice: number;
  isFree: boolean;
  paymentStatus?: 'confirmed' | 'pending';
  canRetryPayment?: boolean;
  onRetryPayment?: () => void;
}

export function EventTicketSuccessView({
  issuedTicketId,
  eventTitle,
  eventDate,
  eventTime,
  location,
  parentName,
  phone,
  email,
  childrenList,
  totalPrice,
  isFree,
  paymentStatus = 'confirmed',
  canRetryPayment = false,
  onRetryPayment,
}: EventTicketSuccessViewProps) {
  const isPendingPayment = !isFree && paymentStatus === 'pending';

  return (
    <main className="flex-1 py-12 sm:py-16">
      <div className="max-w-[800px] mx-auto px-4 sm:px-6">
        <div className="bg-white border border-[#E6D2C0] rounded-[2px] p-6 sm:p-10 shadow-sm text-center">
          <div className="relative w-44 h-44 sm:w-56 sm:h-56 mx-auto mb-6">
            <Image
              src={isPendingPayment ? '/images/mascot/maskot-jam-pasir.png' : '/images/mascot/maskot-tiket.png'}
              alt={isPendingPayment ? 'Awaiting Payment' : 'Ticket Issued Successfully'}
              fill
              priority
              className="object-contain"
            />
          </div>

          <span
            className={`inline-block px-3 py-1 text-xs font-semibold rounded-[2px] uppercase tracking-wider mb-3 ${
              isPendingPayment
                ? 'bg-[#FFF1C7] text-[#8A5A00]'
                : 'bg-[#DDF1E5] text-[#2A6E37]'
            }`}
          >
            {isPendingPayment
              ? 'Awaiting Payment'
              : isFree
                ? 'Complimentary Registration Confirmed'
                : 'Registration Confirmed'}
          </span>

          <h1 className="text-2xl sm:text-3xl font-medium text-[#4A2A1C] mb-2">
            {isPendingPayment
              ? 'Complete Payment to Activate Your Ticket'
              : 'Hooray! Your Ticket is Ready'}
          </h1>
          <p className="text-sm text-[#7A5644] max-w-lg mx-auto mb-8 leading-relaxed">
            {isPendingPayment ? (
              <>
                Your seat reservation has been recorded for{' '}
                <strong className="text-[#4A2A1C]">{email}</strong>. Your QR e-ticket will be
                activated once payment is completed (in local dev mode without Midtrans/iPaymu
                keys, settle via webhook or Admin).
              </>
            ) : (
              <>
                Registration confirmation and your QR Code have been recorded for email{' '}
                <strong className="text-[#4A2A1C]">{email}</strong> and WhatsApp{' '}
                <strong className="text-[#4A2A1C]">{phone}</strong>.
              </>
            )}
          </p>

          <div className="bg-[#FFFBF5] border border-[#E6D2C0] rounded-[2px] p-6 text-left max-w-lg mx-auto mb-8 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#F2E4D6]">
              <div>
                <span className="text-[11px] text-[#7A5644] block">
                  {isPendingPayment ? 'Booking Reference' : 'Ticket Code'}
                </span>
                <span className="text-lg font-bold text-[#B05A26]">{issuedTicketId}</span>
              </div>
              <div className="bg-white p-2 rounded border border-[#E6D2C0]">
                {isPendingPayment ? (
                  <Clock className="w-10 h-10 text-[#D89F29]" />
                ) : (
                  <QrCode className="w-10 h-10 text-[#4A2A1C]" />
                )}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#4A2A1C]">{eventTitle}</h3>
              <div className="flex items-center gap-1.5 text-xs text-[#7A5644] mt-1">
                <Calendar className="w-3.5 h-3.5 text-[#B05A26]" />
                <span>
                  {eventDate} · {eventTime}
                </span>
              </div>
              <div className="flex items-start gap-1.5 text-xs text-[#7A5644] mt-1">
                <MapPin className="w-3.5 h-3.5 text-[#7A5644] shrink-0 mt-0.5" />
                <span>{location}</span>
              </div>
            </div>

            <div className="pt-3 border-t border-[#F2E4D6] text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-[#7A5644]">Parent / Guardian:</span>
                <span className="font-medium text-[#4A2A1C]">{parentName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#7A5644]">
                  Children Attending ({childrenList.length}):
                </span>
                <span className="font-medium text-[#4A2A1C]">
                  {childrenList.map((c) => `${c.name || 'Child'} (${c.age})`).join(', ')}
                </span>
              </div>
              <div className="flex justify-between font-semibold pt-1 text-[#4A2A1C]">
                <span>Total Fee:</span>
                <span className={isFree ? 'text-[#2A6E37]' : 'text-[#B05A26]'}>
                  {isFree ? 'FREE (Rp0)' : `Rp${totalPrice.toLocaleString('id-ID')}`}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 max-w-md mx-auto">
            {isPendingPayment && canRetryPayment && onRetryPayment && (
              <button
                type="button"
                onClick={onRetryPayment}
                className="w-full sm:w-auto flex-1 py-3 px-6 bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold rounded-[2px] transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <CreditCard className="w-4 h-4" />
                <span>Pay Now</span>
              </button>
            )}
            <Link
              href="/account"
              className={`w-full sm:w-auto flex-1 py-3 px-6 ${
                isPendingPayment && canRetryPayment
                  ? 'border border-[#E6D2C0] bg-white hover:bg-[#FFFBF5] text-[#4A2A1C]'
                  : 'bg-[#B05A26] hover:bg-[#8E431A] text-white'
              } text-xs font-semibold rounded-[2px] transition-colors flex items-center justify-center gap-2`}
            >
              <QrCode className="w-4 h-4" />
              <span>Go to Account &rarr; Event Tickets</span>
            </Link>
            <Link
              href="/events"
              className="w-full sm:w-auto py-3 px-6 border border-[#E6D2C0] bg-white hover:bg-[#FFFBF5] text-[#4A2A1C] text-xs font-semibold rounded-[2px] transition-colors text-center"
            >
              View Other Events
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

