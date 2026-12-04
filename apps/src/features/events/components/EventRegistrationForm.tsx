'use client';

import React from 'react';
import { AlertCircle, ArrowRight, ShieldCheck, X } from 'lucide-react';
import type { ChildData } from '../hooks/useEventRegistration';
import { ChildrenListField } from './ChildrenListField';

interface EventRegistrationFormProps {
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  location: string;
  priceLabel: string;
  isFree: boolean;
  errorMessage: string;
  onDismissError: () => void;
  parentName: string;
  onParentNameChange: (val: string) => void;
  phone: string;
  onPhoneChange: (val: string) => void;
  email: string;
  onEmailChange: (val: string) => void;
  childrenList: ChildData[];
  notes: string;
  onNotesChange: (val: string) => void;
  onAddChild: () => void;
  onRemoveChild: (id: number) => void;
  onUpdateChild: (id: number, field: 'name' | 'age', value: string) => void;
  agreedPhotoConsent: boolean;
  onAgreedPhotoConsentChange: (val: boolean) => void;
  totalPrice: number;
  isSubmitting: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export function EventRegistrationForm(props: EventRegistrationFormProps) {
  return (
    <main className="flex-1 py-6 sm:py-10">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#B05A26] block">
              REGISTRATION FORM
            </span>
            {props.isFree ? (
              <span className="bg-[#DDF1E5] text-[#2A6E37] text-[11px] font-bold px-2 py-0.5 rounded-[2px]">
                FREE
              </span>
            ) : (
              <span className="bg-[#FFF6EA] text-[#B05A26] text-[11px] font-bold px-2 py-0.5 rounded-[2px] border border-[#E6D2C0]">
                {props.priceLabel}
              </span>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-[36px] font-medium text-[#4A2A1C] leading-tight mb-2">
            Register: {props.eventTitle}
          </h1>
          <p className="text-sm sm:text-base text-[#7A5644]">
            {props.eventDate} · {props.eventTime} · {props.location}
          </p>
        </div>

        {props.errorMessage && (
          <div className="mb-6 p-4 bg-[#FDF0ED] border border-[#F5C2B8] rounded-[2px] flex items-start justify-between gap-3 text-sm text-[#C0392B]">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 shrink-0 text-[#C0392B] mt-0.5" />
              <div>
                <p className="font-semibold text-xs sm:text-sm">
                  Registration could not be processed
                </p>
                <p className="text-xs mt-0.5">{props.errorMessage}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={props.onDismissError}
              className="text-[#C0392B] hover:text-[#4A2A1C] p-0.5 cursor-pointer"
              aria-label="Close error message"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <form onSubmit={props.onSubmit}>
          <div className="flex flex-col lg:flex-row gap-6 sm:gap-8 items-start">
            <div className="flex-1 w-full space-y-4">
              <div className="bg-white border border-[#E6D2C0] rounded-[2px] p-5 sm:p-6 shadow-xs">
                <h2 className="text-base sm:text-lg font-medium text-[#4A2A1C] mb-4">
                  Parent / guardian details
                </h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4A2A1C] mb-1.5">
                      Full name <span className="text-[#C0392B]">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={props.parentName}
                      onChange={(e) => props.onParentNameChange(e.target.value)}
                      placeholder="Enter parent or guardian full name"
                      className="w-full px-4 py-2.5 bg-white border border-[#E6D2C0] rounded-[2px] text-sm text-[#4A2A1C] focus:outline-hidden focus:border-[#B05A26]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#4A2A1C] mb-1.5">
                        WhatsApp Number <span className="text-[#C0392B]">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        value={props.phone}
                        onChange={(e) => props.onPhoneChange(e.target.value)}
                        placeholder="e.g. 0812-3456-7890"
                        className="w-full px-4 py-2.5 bg-white border border-[#E6D2C0] rounded-[2px] text-sm text-[#4A2A1C] focus:outline-hidden focus:border-[#B05A26]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4A2A1C] mb-1.5">
                        Email address <span className="text-[#C0392B]">*</span>
                      </label>
                      <input
                        type="email"
                        required
                        value={props.email}
                        onChange={(e) => props.onEmailChange(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full px-4 py-2.5 bg-white border border-[#E6D2C0] rounded-[2px] text-sm text-[#4A2A1C] focus:outline-hidden focus:border-[#B05A26]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <ChildrenListField
                childrenList={props.childrenList}
                notes={props.notes}
                onNotesChange={props.onNotesChange}
                onAddChild={props.onAddChild}
                onRemoveChild={props.onRemoveChild}
                onUpdateChild={props.onUpdateChild}
              />

              <div className="bg-white border border-[#E6D2C0] rounded-[2px] p-5 shadow-xs">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={props.agreedPhotoConsent}
                    onChange={(e) => props.onAgreedPhotoConsentChange(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-[#B05A26] border-[#E6D2C0] rounded"
                  />
                  <span className="text-xs text-[#7A5644] leading-relaxed">
                    I agree that event photos and videos may be used for BabyShalls documentation
                    and social media.
                  </span>
                </label>
              </div>
            </div>

            <div className="w-full lg:w-[384px] shrink-0 lg:sticky lg:top-24">
              <div className="bg-white border border-[#E6D2C0] rounded-[2px] p-6 sm:p-7 shadow-xs space-y-5">
                <h2 className="text-lg font-medium text-[#4A2A1C] pb-3 border-b border-[#F2E4D6]">
                  Registration Summary
                </h2>
                <div className="space-y-3 text-xs">
                  <div>
                    <span className="text-[11px] text-[#7A5644] block">Selected event</span>
                    <span className="font-semibold text-[#4A2A1C] text-sm block mt-0.5">
                      {props.eventTitle}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#7A5644] pt-2 border-t border-[#F2E4D6]">
                    <span>Children Attending:</span>
                    <span className="font-bold text-[#4A2A1C]">
                      {props.childrenList.length} child(ren)
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#7A5644]">
                    <span>Fee per Ticket:</span>
                    <span className="font-medium text-[#4A2A1C]">
                      {props.isFree ? 'FREE' : props.priceLabel}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[#F2E4D6] text-sm font-semibold">
                    <span className="text-[#4A2A1C]">Total Due:</span>
                    <span className={`text-base font-bold ${props.isFree ? 'text-[#2A6E37]' : 'text-[#B05A26]'}`}>
                      {props.isFree ? 'FREE (Rp0)' : `Rp${props.totalPrice.toLocaleString('id-ID')}`}
                    </span>
                  </div>
                </div>
                <div className="bg-[#FFFBF5] border border-[#F2E4D6] p-3 rounded-[2px] text-[11px] text-[#7A5644] space-y-1">
                  <div className="flex items-center gap-1.5 text-[#B05A26] font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Guaranteed Reservation</span>
                  </div>
                  <p>
                    QR e-tickets are generated immediately upon reservation. No manual verification
                    required.
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={props.isSubmitting}
                  className="w-full py-3.5 bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold rounded-[2px] transition-colors shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {props.isSubmitting ? (
                    <span>Processing Registration...</span>
                  ) : (
                    <>
                      <span>
                        {props.isFree
                          ? 'Confirm Complimentary Registration'
                          : 'Confirm & Pay Registration'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
                <p className="text-[11px] text-center text-[#7A5644]">
                  QR tickets are delivered to email &amp; accessible under Account &rarr; Event
                  Tickets.
                </p>
              </div>
            </div>
          </div>
        </form>
      </div>
    </main>
  );
}

