'use client';

import React from 'react';
import { BookOpen, ChevronDown, ChevronUp } from 'lucide-react';
import { FormattedNumberInput } from '@/components/admin/ui/FormattedNumberInput';
import { SellerFormRow } from '@/components/admin/ui/SellerFormRow';
import { PRELOVED_GRADES } from './constants';
import type { ProductEditorFormState } from './useProductEditorForm';

interface ConditionSpecsSectionProps {
  form: ProductEditorFormState;
  bookSpecsExpanded: boolean;
  onToggleBookSpecs: () => void;
  setField: <K extends keyof ProductEditorFormState>(key: K, value: ProductEditorFormState[K]) => void;
}

const CONDITION_OPTIONS = [
  {
    value: 'NEW',
    title: 'Brand New',
    desc: 'Factory-sealed or store-new curated stock.',
  },
  {
    value: 'PRELOVED',
    title: 'Preloved (Curated)',
    desc: 'UV-C sanitized, inspected 1 unique piece.',
  },
] as const;

export function ConditionSpecsSection({
  form,
  bookSpecsExpanded,
  onToggleBookSpecs,
  setField,
}: ConditionSpecsSectionProps) {
  return (
    <section
      id="sec-specs"
      className="scroll-mt-[84px] bg-white border border-[#F2E4D6] rounded-md p-5 sm:p-6 space-y-5 shadow-xs"
    >
      <div className="border-b border-[#F2E4D6] pb-3">
        <h2 className="font-heading text-base font-bold text-[#4A2A1C]">
          Condition &amp; Specifications
        </h2>
        <p className="text-[11px] text-[#7A5644] mt-0.5">
          Specify brand-new vs preloved condition and book publisher metadata when applicable.
        </p>
      </div>

      <SellerFormRow label="Item Condition" required>
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {CONDITION_OPTIONS.map((opt) => {
              const active = form.condition === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setField('condition', opt.value)}
                  className={`text-left p-3 rounded-md border transition-colors cursor-pointer ${active
                      ? 'bg-[#FBE6D8] border-[#B05A26]'
                      : 'bg-white border-[#E6D2C0] hover:bg-[#FFFBF5]'
                    }`}
                >
                  <div className="font-bold text-xs text-[#4A2A1C]">{opt.title}</div>
                  <div className="text-[11px] text-[#7A5644] mt-0.5">{opt.desc}</div>
                </button>
              );
            })}
          </div>

          {form.condition === 'PRELOVED' && (
            <div className="p-4 rounded-md bg-[#FFFBF5] border border-[#E6D2C0] space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-[#4A2A1C]">Quality Grade:</span>
                {PRELOVED_GRADES.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setField('prelovedGrade', g)}
                    className={`px-3 py-1 rounded-md font-semibold border cursor-pointer ${form.prelovedGrade === g
                        ? 'bg-[#B05A26] text-white border-[#B05A26]'
                        : 'bg-white text-[#4A2A1C] border-[#E6D2C0]'
                      }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                value={form.conditionNote}
                onChange={(e) => setField('conditionNote', e.target.value)}
                placeholder="Condition details (e.g. Minor name inscription on inner cover, pages 95% crisp)."
                aria-label="Condition Notes"
                className="w-full p-3 rounded-md bg-white border border-[#E6D2C0] text-[#4A2A1C] placeholder-[#C9B3A5] focus:outline-none focus:border-[#B05A26]"
              />
            </div>
          )}
        </div>
      </SellerFormRow>

      <SellerFormRow label="Book Metadata" sublabel="Optional for books">
        <div className="space-y-3">
          <button
            type="button"
            onClick={onToggleBookSpecs}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-md bg-[#FFFBF5] border border-[#E6D2C0] hover:border-[#B05A26] text-xs font-semibold text-[#4A2A1C] cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#B05A26]" />
            <span>
              {bookSpecsExpanded ? 'Hide Publisher, ISBN & Pages' : 'Add Publisher, ISBN & Pages'}
            </span>
            {bookSpecsExpanded ? (
              <ChevronUp className="w-3.5 h-3.5 text-[#7A5644]" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-[#7A5644]" />
            )}
          </button>

          {bookSpecsExpanded && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-md bg-[#FFFBF5] border border-[#F2E4D6]">
              <div>
                <label className="block text-[11px] font-semibold text-[#7A5644] mb-1">
                  Publisher
                </label>
                <input
                  type="text"
                  value={form.publisher}
                  onChange={(e) => setField('publisher', e.target.value)}
                  placeholder="Puffin / Usborne"
                  className="w-full h-9 px-3 rounded-md border border-[#E6D2C0] bg-white text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#7A5644] mb-1">
                  ISBN
                </label>
                <input
                  type="text"
                  value={form.isbn}
                  onChange={(e) => setField('isbn', e.target.value)}
                  placeholder="978-0-399-22690-8"
                  className="w-full h-9 px-3 rounded-md border border-[#E6D2C0] bg-white font-mono text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#7A5644] mb-1">
                  Pages
                </label>
                <FormattedNumberInput
                  size="sm"
                  value={form.pages}
                  onChange={(val) => setField('pages', val)}
                  suffix="pg"
                  placeholder="32"
                  max={5000}
                />
              </div>
            </div>
          )}
        </div>
      </SellerFormRow>
    </section>
  );
}

