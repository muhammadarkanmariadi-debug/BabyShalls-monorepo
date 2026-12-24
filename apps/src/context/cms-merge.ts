import { parseHeroSlides } from '@/hooks/useCms';
import type { CmsData } from './cms-defaults';

/** Merges flat CMS site-content key/value entries into structured CmsData. */
export function mergeSiteContentToCmsData(
  base: CmsData,
  siteContent?: Record<string, string>
): CmsData {
  if (!siteContent || Object.keys(siteContent).length === 0) return base;

  let nextBase = base;
  if (siteContent.cms_data_json) {
    try {
      const parsed = JSON.parse(siteContent.cms_data_json) as Partial<CmsData>;
      nextBase = {
        ...base,
        ...parsed,
        home: { ...base.home, ...(parsed.home || {}) },
        about: { ...base.about, ...(parsed.about || {}) },
        preloved: { ...base.preloved, ...(parsed.preloved || {}) },
        store: { ...base.store, ...(parsed.store || {}) },
        faq: Array.isArray(parsed.faq) ? parsed.faq : base.faq,
      };
    } catch {
      // ignore invalid json
    }
  }

  const slides = siteContent.hero_slides_json ? parseHeroSlides(siteContent.hero_slides_json) : null;
  const heroHeadline = siteContent.hero_headline?.trim();
  const announcementBar = siteContent.announcement_bar?.trim();
  const rawSlides = slides ?? nextBase.home.heroSlides;
  const mergedSlides =
    heroHeadline && Array.isArray(rawSlides) && rawSlides.length > 0
      ? [{ ...rawSlides[0], title: heroHeadline }, ...rawSlides.slice(1)]
      : rawSlides;
  const firstSlide = mergedSlides?.[0];
  const waMatch = siteContent.announcement_wa_url?.match(/wa\.me\/(\d+)/);

  return {
    ...nextBase,
    home: {
      ...nextBase.home,
      ...(announcementBar ? { announcementBar } : {}),
      ...(mergedSlides ? { heroSlides: mergedSlides } : {}),
      ...(firstSlide
        ? {
          heroTitle: firstSlide.title || nextBase.home.heroTitle,
          heroSubtitle: firstSlide.subtitle || nextBase.home.heroSubtitle,
          heroPrimaryCtaText: firstSlide.ctaLabel || nextBase.home.heroPrimaryCtaText,
          heroImage: firstSlide.image || nextBase.home.heroImage,
        }
        : {}),
      ...(heroHeadline ? { heroTitle: heroHeadline } : {}),
      ...(siteContent.hampers_title ? { hampersBannerTitle: siteContent.hampers_title } : {}),
      ...(siteContent.hampers_description ? { hampersBannerSubtitle: siteContent.hampers_description } : {}),
      ...(siteContent.hampers_image ? { hampersBannerImage: siteContent.hampers_image } : {}),
    },
    about: {
      ...nextBase.about,
      ...(siteContent.about_banner_title ? { title: siteContent.about_banner_title } : {}),
      ...(siteContent.about_intro_1 ? { storyParagraph1: siteContent.about_intro_1 } : {}),
      ...(siteContent.about_intro_2 ? { description: siteContent.about_intro_2 } : {}),
      ...(siteContent.about_block_1_p1 ? { storyParagraph2: siteContent.about_block_1_p1 } : {}),
      ...(siteContent.about_block_2_p1 ? { storyParagraph3: siteContent.about_block_2_p1 } : {}),
    },
    store: {
      ...nextBase.store,
      ...(siteContent.about_visit_address ? { address: siteContent.about_visit_address } : {}),
      ...(siteContent.about_hours_weekday
        ? { operatingHours: siteContent.about_hours_weekday, openingHours: siteContent.about_hours_weekday }
        : {}),
      ...(siteContent.about_block_3_email ? { email: siteContent.about_block_3_email } : {}),
      ...(waMatch?.[1] ? { whatsappNumber: waMatch[1] } : {}),
    },
  };
}

