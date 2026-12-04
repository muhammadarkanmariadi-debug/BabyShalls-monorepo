'use client';

import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { EventAgendaItem } from '@/hooks/useAdminEvents';
import { CurrencyInput } from '@/components/ui/CurrencyInput';
import { FormattedNumberInput } from '@/components/admin/ui/FormattedNumberInput';
import { SellerFormRow } from '@/components/admin/ui/SellerFormRow';
import type { EventEditorFormState } from './constants';

interface EventAgendaTicketsSectionsProps {
  form: EventEditorFormState;
  errors: Record<string, string>;
  isEditing: boolean;
  setField: <K extends keyof EventEditorFormState>(key: K, value: EventEditorFormState[K]) => void;
  clearFieldError: (field: string) => void;
  onAddAgendaRow: () => void;
  onUpdateAgendaRow: (idx: number, patch: Partial<EventAgendaItem>) => void;
  onRemoveAgendaRow: (idx: number) => void;
}

export function EventAgendaTicketsSections({
  form,
  errors,
  isEditing,
  setField,
  clearFieldError,
  onAddAgendaRow,
  onUpdateAgendaRow,
  onRemoveAgendaRow,
}: EventAgendaTicketsSectionsProps) {
  return (
    <>
      <section
        id="ev-agenda"
        className="scroll-mt-[84px] bg-white border border-[#F2E4D6] rounded-md p-5 sm:p-6 space-y-5 shadow-xs"
      >
        <div className="border-b border-[#F2E4D6] pb-3">
          <h2 className="font-heading text-base font-bold text-[#4A2A1C]">
            Agenda, Schedule &amp; Venue
          </h2>
          <p className="text-[11px] text-[#7A5644] mt-0.5">
            Set the session rundown, date, time window, and Malang boutique venue details.
          </p>
        </div>

        <SellerFormRow
          label="Event Date & Time"
          required
          error={errors.eventDate || errors.timeString}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="date"
              required
              value={form.eventDate}
              onChange={(e) => {
                setField('eventDate', e.target.value);
                clearFieldError('eventDate');
              }}
              aria-label="Event Date"
              className={`w-full h-10 px-3 rounded-md border bg-white text-[#4A2A1C] focus:outline-none ${
                errors.eventDate ? 'border-[#C0392B]' : 'border-[#E6D2C0] focus:border-[#B05A26]'
              }`}
            />
            <input
              type="text"
              value={form.timeString}
              onChange={(e) => {
                setField('timeString', e.target.value);
                clearFieldError('timeString');
              }}
              placeholder="10:00 - 12:00 WIB"
              aria-label="Event Time Window"
              className={`w-full h-10 px-3 rounded-md border bg-white text-[#4A2A1C] focus:outline-none ${
                errors.timeString ? 'border-[#C0392B]' : 'border-[#E6D2C0] focus:border-[#B05A26]'
              }`}
            />
          </div>
        </SellerFormRow>

        <SellerFormRow label="Location" required error={errors.location}>
          <input
            type="text"
            value={form.location}
            onChange={(e) => {
              setField('location', e.target.value);
              clearFieldError('location');
            }}
            placeholder="BabyShalls Boutique, Citraland Puncak Tidar Blok HH-26, Malang"
            className="w-full h-10 px-3.5 rounded-md border border-[#E6D2C0] bg-white text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
          />
        </SellerFormRow>

        <SellerFormRow label="Session Agenda" sublabel="Rundown for parents">
          <div className="space-y-3 rounded-md bg-[#FFFBF5] border border-[#E6D2C0] p-3.5">
            <div className="hidden sm:grid sm:grid-cols-12 gap-2 px-1 text-[11px] font-bold text-[#7A5644] uppercase tracking-wider">
              <span className="sm:col-span-3">Time</span>
              <span className="sm:col-span-8">Activity Description</span>
              <span className="sm:col-span-1 text-right">Action</span>
            </div>

            <div className="space-y-2">
              {form.agenda.map((item, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={item.time}
                    onChange={(e) => onUpdateAgendaRow(idx, { time: e.target.value })}
                    placeholder="10:00"
                    aria-label={`Agenda row ${idx + 1} time`}
                    className="col-span-4 sm:col-span-3 h-9 px-3 rounded-md border border-[#E6D2C0] bg-white text-[#4A2A1C]"
                  />
                  <input
                    type="text"
                    value={item.activity}
                    onChange={(e) => onUpdateAgendaRow(idx, { activity: e.target.value })}
                    placeholder="Registration & check-in"
                    aria-label={`Agenda row ${idx + 1} activity`}
                    className="col-span-7 sm:col-span-8 h-9 px-3 rounded-md border border-[#E6D2C0] bg-white text-[#4A2A1C]"
                  />
                  <button
                    type="button"
                    onClick={() => onRemoveAgendaRow(idx)}
                    aria-label="Remove agenda row"
                    className="col-span-1 p-1.5 text-[#C0392B] hover:bg-[#FDF0ED] rounded-md cursor-pointer justify-self-end"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={onAddAgendaRow}
              className="h-9 px-3.5 rounded-md border border-[#E6D2C0] bg-white font-semibold text-[#4A2A1C] hover:border-[#B05A26] hover:text-[#B05A26] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Agenda Row</span>
            </button>
          </div>
        </SellerFormRow>
      </section>

      <section
        id="ev-tickets"
        className="scroll-mt-[84px] bg-white border border-[#E6D2C0] rounded-md p-5 sm:p-6 space-y-5 shadow-xs"
      >
        <div className="border-b border-[#F2E4D6] pb-3">
          <h2 className="font-heading text-base font-bold text-[#4A2A1C]">
            Tickets &amp; Quota
          </h2>
          <p className="text-[11px] text-[#7A5644] mt-0.5">
            Configure workshop admission fee, participant capacity, and notifications.
          </p>
        </div>

        <SellerFormRow
          label="Ticket Price"
          error={errors.price}
          hint="Set Rp 0 for a free complimentary session."
        >
          <CurrencyInput
            value={form.price}
            onChange={(val) => setField('price', val)}
            placeholder="0"
            error={errors.price}
          />
        </SellerFormRow>

        <SellerFormRow label="Maximum Quota" required error={errors.quota}>
          <FormattedNumberInput
            value={form.quota}
            onChange={(val) => {
              setField('quota', val);
              clearFieldError('quota');
            }}
            suffix="seats"
            max={5000}
            error={errors.quota}
          />
        </SellerFormRow>

        {!isEditing && (
          <SellerFormRow label="Notification">
            <label className="inline-flex items-center gap-2.5 px-3 py-2 rounded-md bg-[#FFFBF5] border border-[#E6D2C0] cursor-pointer">
              <input
                type="checkbox"
                checked={form.broadcastEmail}
                onChange={(e) => setField('broadcastEmail', e.target.checked)}
                className="accent-[#B05A26]"
              />
              <span className="font-semibold text-[#4A2A1C]">
                Broadcast workshop announcement email to opt-in subscribers on publish
              </span>
            </label>
          </SellerFormRow>
        )}
      </section>
    </>
  );
}

