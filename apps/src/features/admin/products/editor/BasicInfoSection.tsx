'use client';

import React from 'react';
import type { PrismaAgeGroup } from '@/hooks/useAdminDashboard';
import { HighlightsListBuilder } from '@/components/admin/ui/HighlightsListBuilder';
import { SellerFormRow } from '@/components/admin/ui/SellerFormRow';
import { MultiImageUploader } from '@/components/admin/MultiImageUploader';
import { RichTextEditor } from '@/components/admin/RichTextEditor';
import { AGE_GROUP_OPTIONS, DESCRIPTION_TEMPLATES, HIGHLIGHT_PRESETS } from './constants';
import type { ProductEditorFormState } from './useProductEditorForm';

interface BasicInfoSectionProps {
  form: ProductEditorFormState;
  errors: Record<string, string>;
  categoryChoices: string[];
  subCategorySuggestions: string[];
  setField: <K extends keyof ProductEditorFormState>(key: K, value: ProductEditorFormState[K]) => void;
  clearFieldError: (field: string) => void;
  onSelectCategory: (cat: string) => void;
}

export function BasicInfoSection({
  form,
  errors,
  categoryChoices,
  subCategorySuggestions,
  setField,
  clearFieldError,
  onSelectCategory,
}: BasicInfoSectionProps) {
  return (
    <section
      id="sec-basic"
      className="scroll-mt-[84px] bg-white border border-[#E6D2C0] rounded-md p-5 sm:p-6 space-y-5 shadow-xs"
    >
      <div className="border-b border-[#F2E4D6] pb-3">
        <h2 className="font-heading text-base font-bold text-[#4A2A1C]">Basic Information</h2>
        <p className="text-[11px] text-[#7A5644] mt-0.5">
          Start with clear square product photos, searchable name, and structured description.
        </p>
      </div>

      <SellerFormRow label="Product Photos" required sublabel="Up to 8 photos (1:1)">
        <MultiImageUploader
          images={form.images}
          onChange={(imgs) => setField('images', imgs)}
          folder="babyshalls/products"
          maxImages={8}
          label="Product Photos"
        />
      </SellerFormRow>

      <SellerFormRow label="Product Name" required error={errors.name} htmlFor="product-name">
        <div className="relative">
          <input
            id="product-name"
            type="text"
            required
            maxLength={150}
            value={form.name}
            onChange={(e) => {
              setField('name', e.target.value);
              clearFieldError('name');
            }}
            placeholder="Example: The Very Hungry Caterpillar (Board Book)"
            className={`w-full h-10 pl-3.5 pr-16 rounded-md border bg-white text-[#4A2A1C] placeholder-[#C9B3A5] focus:outline-none ${errors.name ? 'border-[#C0392B]' : 'border-[#E6D2C0] focus:border-[#B05A26]'
              }`}
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-[#7A5644] tabular-nums">
            {form.name.length}/150
          </span>
        </div>
      </SellerFormRow>

      <SellerFormRow label="Main Category" required error={errors.category}>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {categoryChoices.map((cat) => {
            const selected = form.category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onSelectCategory(cat)}
                className={`h-9 px-3 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${selected
                    ? 'bg-[#B05A26] border-[#B05A26] text-white'
                    : 'bg-white border-[#E6D2C0] text-[#4A2A1C] hover:border-[#B05A26] hover:bg-[#FFFBF5]'
                  }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </SellerFormRow>

      <SellerFormRow label="Sub-Category & Age" sublabel="Helps curation & search">
        <div className="space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={form.subCategory}
              onChange={(e) => setField('subCategory', e.target.value)}
              placeholder="e.g. Board Books, Montessori"
              aria-label="Sub-Category"
              className="w-full h-10 px-3.5 rounded-md border border-[#E6D2C0] bg-white text-[#4A2A1C] placeholder-[#C9B3A5] focus:outline-none focus:border-[#B05A26]"
            />
            <select
              value={form.ageGroup}
              onChange={(e) => setField('ageGroup', e.target.value as PrismaAgeGroup)}
              aria-label="Age Group"
              className="w-full h-10 px-3 rounded-md border border-[#E6D2C0] bg-white text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
            >
              {AGE_GROUP_OPTIONS.map((a) => (
                <option key={a.value} value={a.value}>
                  {a.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-[#7A5644] mr-0.5">Suggestions:</span>
            {subCategorySuggestions.map((tag) => {
              const active = form.subCategory.trim().toLowerCase() === tag.toLowerCase();
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setField('subCategory', tag)}
                  className={`px-2.5 py-0.5 rounded-full border text-[11px] font-medium cursor-pointer transition-colors ${active
                      ? 'bg-[#FBE6D8] border-[#B05A26] text-[#8E431A]'
                      : 'bg-[#FFFBF5] border-[#E6D2C0] text-[#7A5644] hover:text-[#4A2A1C]'
                    }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>
      </SellerFormRow>

      <SellerFormRow label="Author / Brand & SKU" error={errors.sku}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={form.authorOrBrand}
            onChange={(e) => setField('authorOrBrand', e.target.value)}
            placeholder="Author or Brand (e.g. Eric Carle)"
            aria-label="Author or Brand"
            className="w-full h-10 px-3.5 rounded-md border border-[#E6D2C0] bg-white text-[#4A2A1C] placeholder-[#C9B3A5] focus:outline-none focus:border-[#B05A26]"
          />
          <input
            type="text"
            value={form.sku}
            onChange={(e) => {
              setField('sku', e.target.value);
              clearFieldError('sku');
            }}
            placeholder="SKU (e.g. BS-BK-0192)"
            aria-label="SKU"
            className="w-full h-10 px-3.5 rounded-md border border-[#E6D2C0] bg-white font-mono text-[#4A2A1C] placeholder-[#C9B3A5] focus:outline-none focus:border-[#B05A26]"
          />
        </div>
      </SellerFormRow>

      <SellerFormRow
        label="Description"
        required
        sublabel="Formatted story & specs"
        error={errors.description}
      >
        <RichTextEditor
          value={form.description}
          onChange={(html) => {
            setField('description', html);
            clearFieldError('description');
          }}
          placeholder="Write a warm editorial overview, learning benefits, and package contents..."
          maxLength={3000}
          error={errors.description}
          templates={DESCRIPTION_TEMPLATES}
        />
      </SellerFormRow>

      <SellerFormRow label="Key Highlights" sublabel="Bullet points shown on product page">
        <HighlightsListBuilder
          items={form.features}
          onChange={(items) => setField('features', items)}
          presets={HIGHLIGHT_PRESETS}
        />
      </SellerFormRow>
    </section>
  );
}

