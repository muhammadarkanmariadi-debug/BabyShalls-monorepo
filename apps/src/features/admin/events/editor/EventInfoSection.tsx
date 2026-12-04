'use client';

import React from 'react';
import { MultiImageUploader } from '@/components/admin/MultiImageUploader';
import { RichTextEditor } from '@/components/admin/RichTextEditor';
import { SellerFormRow } from '@/components/admin/ui/SellerFormRow';
import {
  EVENT_CATEGORIES,
  EVENT_DESCRIPTION_TEMPLATES,
  type EventEditorFormState,
} from './constants';

interface EventInfoSectionProps {
  form: EventEditorFormState;
  errors: Record<string, string>;
  setField: <K extends keyof EventEditorFormState>(key: K, value: EventEditorFormState[K]) => void;
  clearFieldError: (field: string) => void;
}

export function EventInfoSection({
  form,
  errors,
  setField,
  clearFieldError,
}: EventInfoSectionProps) {
  return (
    <section
      id="ev-basic"
      className="scroll-mt-[84px] bg-white border border-[#E6D2C0] rounded-md p-5 sm:p-6 space-y-5 shadow-xs"
    >
      <div className="border-b border-[#F2E4D6] pb-3">
        <h2 className="font-heading text-base font-bold text-[#4A2A1C]">Event Information</h2>
        <p className="text-[11px] text-[#7A5644] mt-0.5">
          Upload a 16:9 workshop banner, choose the category, and format the workshop overview.
        </p>
      </div>

      <SellerFormRow label="Event Banner" sublabel="16:9 Cover Image">
        <MultiImageUploader
          images={form.bannerImages}
          onChange={(imgs) => setField('bannerImages', imgs)}
          folder="babyshalls/events"
          maxImages={1}
          aspect="video"
          label="Workshop Banner (16:9)"
        />
      </SellerFormRow>

      <SellerFormRow label="Event Title" required error={errors.title} htmlFor="event-title">
        <input
          id="event-title"
          type="text"
          required
          value={form.title}
          onChange={(e) => {
            setField('title', e.target.value);
            clearFieldError('title');
          }}
          placeholder="e.g. Nature Craft & Sensory Play"
          className={`w-full h-10 px-3.5 rounded-md border bg-white text-[#4A2A1C] placeholder-[#C9B3A5] focus:outline-none ${errors.title ? 'border-[#C0392B]' : 'border-[#E6D2C0] focus:border-[#B05A26]'
            }`}
        />
      </SellerFormRow>

      <SellerFormRow label="Category & Details">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            value={form.category}
            onChange={(e) => setField('category', e.target.value)}
            aria-label="Workshop Category"
            className="w-full h-10 px-3 rounded-md border border-[#E6D2C0] bg-white text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
          >
            {EVENT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={form.ageRecommendation}
            onChange={(e) => setField('ageRecommendation', e.target.value)}
            placeholder="Target Age (e.g. 3–6 years)"
            aria-label="Participant Age"
            className="w-full h-10 px-3 rounded-md border border-[#E6D2C0] bg-white text-[#4A2A1C] placeholder-[#C9B3A5] focus:outline-none focus:border-[#B05A26]"
          />
          <input
            type="text"
            value={form.speaker}
            onChange={(e) => setField('speaker', e.target.value)}
            placeholder="Facilitator (e.g. Kak Rina)"
            aria-label="Speaker or Facilitator"
            className="w-full h-10 px-3 rounded-md border border-[#E6D2C0] bg-white text-[#4A2A1C] placeholder-[#C9B3A5] focus:outline-none focus:border-[#B05A26]"
          />
        </div>
      </SellerFormRow>

      <SellerFormRow
        label="Description"
        sublabel="Activities & benefits"
        error={errors.description}
      >
        <RichTextEditor
          value={form.description}
          onChange={(html) => {
            setField('description', html);
            clearFieldError('description');
          }}
          placeholder="Describe workshop activities, materials provided, and developmental benefits..."
          maxLength={3000}
          error={errors.description}
          templates={EVENT_DESCRIPTION_TEMPLATES}
        />
      </SellerFormRow>
    </section>
  );
}

