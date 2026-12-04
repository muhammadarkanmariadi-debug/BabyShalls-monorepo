'use client';

import React from 'react';
import type { CmsData } from '@/context/CmsContext';
import { MultiImageUploader } from '@/components/admin/MultiImageUploader';
import { BgColorPicker, CmsInputField, CmsTextareaField } from './CmsFormControls';

export function CmsAboutEditor({
  about,
  onChange,
}: {
  about: CmsData['about'];
  onChange: (patch: Partial<CmsData['about']>) => void;
}) {
  return (
    <div className="bg-white border border-[#F2E4D6] rounded-md p-6 space-y-5 shadow-xs">
      <h3 className="font-heading text-base font-bold text-[#4A2A1C]">
        Direct Edit: About Us (/about)
      </h3>
      <BgColorPicker
        label="About Hero Background Color"
        value={about.heroBgColor || '#FFF6EA'}
        onChange={(v) => onChange({ heroBgColor: v })}
      />
      <MultiImageUploader
        images={
          about.heroImage ? [about.heroImage] : ['/images/mascot/maskot-peluk-hati.png']
        }
        onChange={(imgs) => onChange({ heroImage: imgs[0] || '' })}
        folder="babyshalls/cms"
        maxImages={1}
        label="About Hero / Mascot Image"
      />
      <CmsInputField
        label="Top Badge"
        value={about.badge}
        onChange={(v) => onChange({ badge: v })}
      />
      <CmsInputField
        label="Main Title"
        value={about.title}
        onChange={(v) => onChange({ title: v })}
      />
      <CmsTextareaField
        label="Short Description"
        value={about.description || ''}
        onChange={(v) => onChange({ description: v })}
      />
      <CmsTextareaField
        label="Story Paragraph 1"
        value={about.storyParagraph1}
        onChange={(v) => onChange({ storyParagraph1: v })}
      />
      <CmsTextareaField
        label="Story Paragraph 2"
        value={about.storyParagraph2}
        onChange={(v) => onChange({ storyParagraph2: v })}
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <CmsTextareaField
          label="Vision"
          value={about.vision}
          onChange={(v) => onChange({ vision: v })}
        />
        <CmsTextareaField
          label="Mission"
          value={about.mission}
          onChange={(v) => onChange({ mission: v })}
        />
      </div>
    </div>
  );
}

export function CmsPrelovedEditor({
  preloved,
  onChange,
}: {
  preloved: CmsData['preloved'];
  onChange: (patch: Partial<CmsData['preloved']>) => void;
}) {
  return (
    <div className="bg-white border border-[#F2E4D6] rounded-md p-6 space-y-4 shadow-xs">
      <h3 className="font-heading text-base font-bold text-[#4A2A1C]">
        Preloved Page (/shop?category=Preloved)
      </h3>
      <CmsInputField
        label="Preloved Page Title"
        value={preloved.title || ''}
        onChange={(v) => onChange({ title: v })}
      />
      <CmsTextareaField
        label="Preloved Curation Description"
        value={preloved.description || ''}
        onChange={(v) => onChange({ description: v })}
      />
      <CmsInputField
        label="UV-C Sterilization Notice"
        value={preloved.sterilizationNotice}
        onChange={(v) => onChange({ sterilizationNotice: v })}
      />
    </div>
  );
}

