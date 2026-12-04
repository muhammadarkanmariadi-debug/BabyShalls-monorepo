'use client';

import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { CmsData } from '@/context/CmsContext';
import type { HeroSlideCms } from '@/hooks/useCms';
import { AdminDrawer } from '@/components/admin/ui/AdminDrawer';
import { MultiImageUploader } from '@/components/admin/MultiImageUploader';
import { HOME_SECTIONS, type HomeSectionId } from './cms-constants';
import { BgColorPicker, CmsInputField, CmsTextareaField } from './CmsFormControls';

interface CmsHomeDrawerProps {
  drawerSection: HomeSectionId | null;
  onClose: () => void;
  draft: CmsData;
  setDraft: React.Dispatch<React.SetStateAction<CmsData>>;
  heroSlides: HeroSlideCms[];
  activeSlideIdx: number;
  setActiveSlideIdx: (idx: number) => void;
  onAddSlide: () => void;
  onUpdateSlide: (patch: Partial<HeroSlideCms>) => void;
  onRemoveSlide: () => void;
  onSave: () => void;
  isSaving: boolean;
}

export function CmsHomeDrawer({
  drawerSection,
  onClose,
  draft,
  setDraft,
  heroSlides,
  activeSlideIdx,
  setActiveSlideIdx,
  onAddSlide,
  onUpdateSlide,
  onRemoveSlide,
  onSave,
  isSaving,
}: CmsHomeDrawerProps) {
  const currentSlide = heroSlides[activeSlideIdx] || heroSlides[0];
  const updateHome = (patch: Partial<CmsData['home']>) =>
    setDraft((p) => ({ ...p, home: { ...p.home, ...patch } }));

  return (
    <AdminDrawer
      isOpen={Boolean(drawerSection)}
      onClose={onClose}
      title={HOME_SECTIONS.find((s) => s.id === drawerSection)?.title || 'Edit Section'}
      width="lg"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-md border border-[#E6D2C0] font-semibold text-[#7A5644] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={onSave}
            className="h-9 px-5 rounded-md bg-[#B05A26] hover:bg-[#8E431A] text-white font-semibold cursor-pointer disabled:opacity-60"
          >
            {isSaving ? 'Saving...' : 'Save & Publish'}
          </button>
        </>
      }
    >
      {drawerSection === 'hero' && (
        <div className="space-y-4">
          <BgColorPicker
            label="Hero Background Color"
            value={draft.home.heroBgColor || '#FFF6EA'}
            onChange={(v) => updateHome({ heroBgColor: v })}
          />

          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#E6D2C0]">
            {heroSlides.map((s, idx) => (
              <button
                key={s.id ?? idx}
                type="button"
                onClick={() => setActiveSlideIdx(idx)}
                className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${activeSlideIdx === idx
                    ? 'bg-[#B05A26] text-white'
                    : 'bg-[#FFF6EA] text-[#4A2A1C] border border-[#E6D2C0]'
                  }`}
              >
                Slide {idx + 1}
              </button>
            ))}
            <button
              type="button"
              onClick={onAddSlide}
              className="px-2.5 py-1.5 rounded-md border border-dashed border-[#B05A26] text-[#B05A26] font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Slide
            </button>
          </div>

          {currentSlide && (
            <div className="space-y-3 p-4 rounded-md bg-[#FFFBF5] border border-[#E6D2C0]">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#4A2A1C]">
                  Slide {activeSlideIdx + 1} Content
                </span>
                {heroSlides.length > 1 && (
                  <button
                    type="button"
                    onClick={onRemoveSlide}
                    className="text-[#C0392B] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete Slide
                  </button>
                )}
              </div>

              <MultiImageUploader
                images={currentSlide.image ? [currentSlide.image] : []}
                onChange={(imgs) => onUpdateSlide({ image: imgs[0] || '' })}
                folder="babyshalls/cms"
                maxImages={1}
                label={`Background Banner Slide ${activeSlideIdx + 1} (Empty = display mascot)`}
              />
              <CmsTextareaField
                label="Slide Title (H1)"
                value={currentSlide.title}
                onChange={(v) => onUpdateSlide({ title: v })}
              />
              <CmsTextareaField
                label="Slide Subtitle"
                value={currentSlide.subtitle}
                onChange={(v) => onUpdateSlide({ subtitle: v })}
              />
              <div className="grid grid-cols-2 gap-3">
                <CmsInputField
                  label="CTA Button Text"
                  value={currentSlide.ctaLabel}
                  onChange={(v) => onUpdateSlide({ ctaLabel: v })}
                />
                <CmsInputField
                  label="CTA Button Link"
                  value={currentSlide.ctaHref}
                  onChange={(v) => onUpdateSlide({ ctaHref: v })}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {drawerSection === 'age_banner' && (
        <div className="space-y-4">
          <BgColorPicker
            label="Campaign Banner Background Color"
            value={draft.home.ageBannerBgColor || '#B05A26'}
            onChange={(v) => updateHome({ ageBannerBgColor: v })}
          />
          <MultiImageUploader
            images={draft.home.ageBannerImage ? [draft.home.ageBannerImage] : []}
            onChange={(imgs) => updateHome({ ageBannerImage: imgs[0] || '' })}
            folder="babyshalls/cms"
            maxImages={1}
            label="Banner Background Image (Optional)"
          />
          <CmsInputField
            label="Campaign / Age Banner Title"
            value={draft.home.ageBannerTitle}
            onChange={(v) => updateHome({ ageBannerTitle: v })}
          />
          <CmsTextareaField
            label="Description"
            value={draft.home.ageBannerSubtitle}
            onChange={(v) => updateHome({ ageBannerSubtitle: v })}
          />
          <CmsInputField
            label="Button Text"
            value={draft.home.ageBannerButtonText}
            onChange={(v) => updateHome({ ageBannerButtonText: v })}
          />
        </div>
      )}

      {drawerSection === 'hampers_banner' && (
        <div className="space-y-4">
          <BgColorPicker
            label="Hampers Banner Background Color"
            value={draft.home.hampersBannerBgColor || '#FFFBF5'}
            onChange={(v) => updateHome({ hampersBannerBgColor: v })}
          />
          <MultiImageUploader
            images={
              draft.home.hampersBannerImage
                ? [draft.home.hampersBannerImage]
                : ['/images/products/banner-hampers.png']
            }
            onChange={(imgs) => updateHome({ hampersBannerImage: imgs[0] || '' })}
            folder="babyshalls/cms"
            maxImages={1}
            label="Hampers Banner Image"
          />
          <CmsInputField
            label="Hampers Banner Title"
            value={draft.home.hampersBannerTitle}
            onChange={(v) => updateHome({ hampersBannerTitle: v })}
          />
          <CmsTextareaField
            label="Description"
            value={draft.home.hampersBannerSubtitle}
            onChange={(v) => updateHome({ hampersBannerSubtitle: v })}
          />
          <CmsInputField
            label="Button Text"
            value={draft.home.hampersBannerButtonText}
            onChange={(v) => updateHome({ hampersBannerButtonText: v })}
          />
        </div>
      )}

      {drawerSection === 'request_visit' && (
        <div className="space-y-4">
          <CmsInputField
            label="Book Request Title"
            value={draft.home.requestCardTitle}
            onChange={(v) => updateHome({ requestCardTitle: v })}
          />
          <CmsTextareaField
            label="Book Request Subtitle"
            value={draft.home.requestCardSubtitle}
            onChange={(v) => updateHome({ requestCardSubtitle: v })}
          />
          <CmsInputField
            label="Visit Boutique Title"
            value={draft.home.storeVisitTitle}
            onChange={(v) => updateHome({ storeVisitTitle: v })}
          />
          <CmsTextareaField
            label="Visit Boutique Subtitle"
            value={draft.home.storeVisitSubtitle}
            onChange={(v) => updateHome({ storeVisitSubtitle: v })}
          />
        </div>
      )}
    </AdminDrawer>
  );
}

