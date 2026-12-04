'use client';

import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { CmsData, CmsFaqItem } from '@/context/CmsContext';
import { AdminField } from '@/components/admin/ui/AdminField';
import { PhoneInput } from '@/components/admin/ui/PhoneInput';
import { FAQ_CATEGORIES, normalizeFaqCategory } from './cms-constants';
import { CmsInputField } from './CmsFormControls';

export function CmsFaqEditor({
  faq,
  error,
  onAdd,
  onUpdate,
  onRemove,
}: {
  faq: CmsFaqItem[];
  error?: string;
  onAdd: () => void;
  onUpdate: (idx: number, patch: Partial<CmsFaqItem>) => void;
  onRemove: (idx: number) => void;
}) {
  return (
    <div className="bg-white border border-[#F2E4D6] rounded-md p-6 space-y-4 shadow-xs">
      <div className="flex items-center justify-between">
        <h3 className="font-heading text-base font-bold text-[#4A2A1C]">FAQ List (/faq)</h3>
        <button
          type="button"
          onClick={onAdd}
          className="h-9 px-3.5 rounded-md bg-[#B05A26] hover:bg-[#8E431A] text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Add FAQ
        </button>
      </div>
      {error && <p className="text-[11px] font-medium text-[#C0392B]">{error}</p>}
      <div className="space-y-4">
        {faq.map((item, idx) => (
          <div
            key={item.id}
            className="p-4 rounded-md border border-[#E6D2C0] bg-[#FFFBF5] space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <select
                value={normalizeFaqCategory(item.category)}
                onChange={(e) => onUpdate(idx, { category: e.target.value })}
                className="h-8 px-2.5 rounded-md border border-[#E6D2C0] bg-white text-[#4A2A1C]"
              >
                {FAQ_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => onRemove(idx)}
                aria-label="Remove FAQ item"
                className="p-1.5 text-[#C0392B] hover:bg-[#FDF0ED] rounded-md cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={item.question}
              onChange={(e) => onUpdate(idx, { question: e.target.value })}
              placeholder="Question..."
              className="w-full h-9 px-3 rounded-md border border-[#E6D2C0] bg-white text-[#4A2A1C] font-semibold focus:outline-none focus:border-[#B05A26]"
            />
            <textarea
              rows={2}
              value={item.answer}
              onChange={(e) => onUpdate(idx, { answer: e.target.value })}
              placeholder="Answer..."
              className="w-full p-2.5 rounded-md border border-[#E6D2C0] bg-white text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export function CmsStoreInfoEditor({
  store,
  errors,
  onChange,
  onClearError,
}: {
  store: CmsData['store'];
  errors: Record<string, string>;
  onChange: (patch: Partial<CmsData['store']>) => void;
  onClearError: (field: string) => void;
}) {
  return (
    <div className="bg-white border border-[#F2E4D6] rounded-md p-6 space-y-4 shadow-xs">
      <h3 className="font-heading text-base font-bold text-[#4A2A1C]">
        Web Info, Social Media &amp; Contacts
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <AdminField label="WhatsApp Number" error={errors.whatsappNumber}>
          <PhoneInput
            value={store.whatsappNumber}
            onChange={(v) => {
              onChange({ whatsappNumber: v });
              onClearError('whatsappNumber');
            }}
            error={errors.whatsappNumber}
          />
        </AdminField>
        <CmsInputField
          label="WhatsApp Community Group Link"
          value={store.whatsappCommunityUrl}
          error={errors.whatsappCommunityUrl}
          onChange={(v) => {
            onChange({ whatsappCommunityUrl: v });
            onClearError('whatsappCommunityUrl');
          }}
        />
        <CmsInputField
          label="Instagram Link"
          value={store.instagramUrl}
          error={errors.instagramUrl}
          onChange={(v) => {
            onChange({ instagramUrl: v });
            onClearError('instagramUrl');
          }}
        />
        <CmsInputField
          label="Instagram Handle (@...)"
          value={store.instagramHandle}
          onChange={(v) => onChange({ instagramHandle: v })}
        />
        <CmsInputField
          label="YouTube Link"
          value={store.youtubeUrl || ''}
          error={errors.youtubeUrl}
          onChange={(v) => {
            onChange({ youtubeUrl: v });
            onClearError('youtubeUrl');
          }}
        />
        <CmsInputField
          label="TikTok Link"
          value={store.tiktokUrl || ''}
          error={errors.tiktokUrl}
          onChange={(v) => {
            onChange({ tiktokUrl: v });
            onClearError('tiktokUrl');
          }}
        />
        <CmsInputField
          label="Contact Email"
          value={store.email || ''}
          error={errors.email}
          onChange={(v) => {
            onChange({ email: v });
            onClearError('email');
          }}
        />
        <CmsInputField
          label="Google Maps Link"
          value={store.googleMapsUrl}
          error={errors.googleMapsUrl}
          onChange={(v) => {
            onChange({ googleMapsUrl: v });
            onClearError('googleMapsUrl');
          }}
        />
      </div>
      <CmsInputField
        label="Boutique Address"
        value={store.address}
        onChange={(v) => onChange({ address: v })}
      />
      <CmsInputField
        label="Operating Hours"
        value={store.operatingHours}
        onChange={(v) => onChange({ operatingHours: v, openingHours: v })}
      />
    </div>
  );
}

