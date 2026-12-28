'use client';

import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAdminCms, useUpdateAdminCms } from '@/hooks/useAdminDashboard';
import { DEFAULT_HERO_SLIDES, HeroSlideCms, parseHeroSlides } from '@/hooks/useCms';
import { CmsData, CmsFaqItem, initialCmsData } from '@/context/CmsContext';
import { extractApiError } from '@/lib/axios';
import { useAdminI18n } from '@/features/admin/i18n/AdminPreferencesContext';
import { normalizeWhatsAppNumber } from '@/components/admin/ui/PhoneInput';
import {
  type CmsPageId,
  type HomeSectionId,
  isValidOptionalUrl,
  normalizeFaqCategory,
} from './cms-constants';

export function useAdminCmsEditor(enabled: boolean) {
  const { t } = useAdminI18n();
  const { data: cmsData, isLoading, isError, error, refetch } = useAdminCms(enabled);
  const updateCmsMutation = useUpdateAdminCms();

  const [activePage, setActivePage] = useState<CmsPageId>('home');
  const [draft, setDraft] = useState<CmsData>(initialCmsData);
  const [heroSlides, setHeroSlides] = useState<HeroSlideCms[]>(DEFAULT_HERO_SLIDES);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [drawerSection, setDrawerSection] = useState<HomeSectionId | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!cmsData) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      if (cmsData.cms_data_json) {
        try {
          const parsed = JSON.parse(cmsData.cms_data_json) as Partial<CmsData>;
          const normalizedFaqs = Array.isArray(parsed.faq)
            ? parsed.faq.map((item) => ({
              ...item,
              category: normalizeFaqCategory(item.category),
            }))
            : initialCmsData.faq;

          setDraft({
            ...initialCmsData,
            ...parsed,
            home: { ...initialCmsData.home, ...(parsed.home || {}) },
            about: { ...initialCmsData.about, ...(parsed.about || {}) },
            preloved: { ...initialCmsData.preloved, ...(parsed.preloved || {}) },
            store: { ...initialCmsData.store, ...(parsed.store || {}) },
            faq: normalizedFaqs,
          });
        } catch {
          // keep defaults
        }
      }
      if (cmsData.hero_slides_json) {
        setHeroSlides(parseHeroSlides(cmsData.hero_slides_json));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [cmsData]);

  const clearError = useCallback((field: string) => {
    setErrors((prev) => ({ ...prev, [field]: '' }));
  }, []);

  const validateDraft = useCallback((): Record<string, string> => {
    const nextErrors: Record<string, string> = {};
    const waDigits = normalizeWhatsAppNumber(draft.store.whatsappNumber || '');
    if (waDigits && (waDigits.length < 10 || waDigits.length > 15)) {
      nextErrors.whatsappNumber = 'WhatsApp number must be 10–15 digits (e.g. 6281234567890).';
    }
    const email = (draft.store.email || '').trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = 'Please enter a valid contact email address.';
    }
    const urlChecks: Array<[keyof CmsData['store'], string]> = [
      ['whatsappCommunityUrl', draft.store.whatsappCommunityUrl || ''],
      ['instagramUrl', draft.store.instagramUrl || ''],
      ['youtubeUrl', draft.store.youtubeUrl || ''],
      ['tiktokUrl', draft.store.tiktokUrl || ''],
      ['googleMapsUrl', draft.store.googleMapsUrl || ''],
    ];
    for (const [key, val] of urlChecks) {
      if (!isValidOptionalUrl(val)) {
        nextErrors[key] = 'Enter a valid https:// link.';
      }
    }
    if (draft.faq.some((f) => !f.question.trim() || !f.answer.trim())) {
      nextErrors.faq = 'Every FAQ item must have both a question and an answer.';
    }
    return nextErrors;
  }, [draft]);

  const handleSaveAll = useCallback(async () => {
    const nextErrors = validateDraft();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setActivePage(nextErrors.faq ? 'faq' : 'web_info');
      toast.error(Object.values(nextErrors)[0]);
      return;
    }

    setErrors({});
    const normalizedWa = normalizeWhatsAppNumber(draft.store.whatsappNumber || '6281234567890');
    const cleanDraft: CmsData = {
      ...draft,
      store: { ...draft.store, whatsappNumber: normalizedWa },
      home: { ...draft.home, heroSlides },
    };

    try {
      await updateCmsMutation.mutateAsync({
        cms_data_json: JSON.stringify(cleanDraft),
        hero_slides_json: JSON.stringify(heroSlides),
        announcement_wa_url: `https://wa.me/${normalizedWa || '6281234567890'}`,
        hampers_title: draft.home.hampersBannerTitle,
        hampers_description: draft.home.hampersBannerSubtitle,
        about_banner_title: draft.about.title,
        about_intro_1: draft.about.storyParagraph1,
        about_intro_2: draft.about.description || '',
        about_visit_address: draft.store.address,
        about_hours_weekday: draft.store.operatingHours,
        about_block_3_email: draft.store.email || 'halo@babyshalls.com',
      });
      toast.success(t('cms.toast.saved'));
      setDrawerSection(null);
    } catch (err) {
      toast.error(extractApiError(err, t('cms.toast.saveFailed')));
    }
  }, [draft, heroSlides, t, updateCmsMutation, validateDraft]);

  const handleConfirmReset = useCallback(() => {
    setDraft(initialCmsData);
    setHeroSlides(DEFAULT_HERO_SLIDES);
    setErrors({});
    setConfirmResetOpen(false);
    toast('Content reset to defaults (click Save to publish).');
  }, []);

  const addFaq = useCallback(() => {
    const newItem: CmsFaqItem = {
      id: `faq-${Date.now()}`,
      category: 'Orders & Payment',
      question: 'New question',
      answer: 'Detailed answer...',
      isActive: true,
    };
    setDraft((prev) => ({ ...prev, faq: [...prev.faq, newItem] }));
  }, []);

  const updateFaq = useCallback((idx: number, patch: Partial<CmsFaqItem>) => {
    setDraft((prev) => ({
      ...prev,
      faq: prev.faq.map((f, i) => (i === idx ? { ...f, ...patch } : f)),
    }));
  }, []);

  const removeFaq = useCallback((idx: number) => {
    setDraft((prev) => ({ ...prev, faq: prev.faq.filter((_, i) => i !== idx) }));
  }, []);

  const addHeroSlide = useCallback(() => {
    setHeroSlides((prev) => {
      const next = [
        ...prev,
        {
          id: Date.now(),
          label: `Slide ${prev.length + 1}`,
          title: 'New Slide Title',
          subtitle: 'Short description for this carousel slide.',
          ctaLabel: 'Shop Now',
          ctaHref: '/shop',
          image: '/images/hero/slide-1.jpg',
          imageAlt: 'BabyShalls Malang',
        },
      ];
      setActiveSlideIdx(next.length - 1);
      return next;
    });
  }, []);

  const updateHeroSlide = useCallback(
    (patch: Partial<HeroSlideCms>) => {
      setHeroSlides((prev) =>
        prev.map((item, i) => (i === activeSlideIdx ? { ...item, ...patch } : item))
      );
    },
    [activeSlideIdx]
  );

  const removeHeroSlide = useCallback(() => {
    setHeroSlides((prev) => prev.filter((_, i) => i !== activeSlideIdx));
    setActiveSlideIdx(0);
  }, [activeSlideIdx]);

  return {
    isLoading,
    isError,
    error,
    refetch,
    isSaving: updateCmsMutation.isPending,
    activePage,
    setActivePage,
    draft,
    setDraft,
    heroSlides,
    activeSlideIdx,
    setActiveSlideIdx,
    drawerSection,
    setDrawerSection,
    confirmResetOpen,
    setConfirmResetOpen,
    errors,
    clearError,
    handleSaveAll,
    handleConfirmReset,
    addFaq,
    updateFaq,
    removeFaq,
    addHeroSlide,
    updateHeroSlide,
    removeHeroSlide,
  };
}

