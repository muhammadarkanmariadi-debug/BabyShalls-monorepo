'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../lib/axios';

export interface HeroSlideCms {
  id: number;
  label: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  image: string;
  imageAlt: string;
}

export const DEFAULT_HERO_SLIDES: HeroSlideCms[] = [
  {
    id: 1,
    label: '01 Curated Books & Toys',
    title: 'Curated books & toys\nfor your little ones',
    subtitle:
      'From newborn to 6+ years, handpicked by our team in Malang. Shipped nationwide or available for in-store pickup.',
    ctaLabel: 'Shop Now',
    ctaHref: '/shop',
    image: '/images/hero/slide-1.jpg',
    imageAlt: 'Curated collection of books and toys by BabyShalls Malang',
  },
  {
    id: 2,
    label: '02 Special Gift Hampers',
    title: 'Delightful Hampers for Precious Moments',
    subtitle:
      'Beautiful keepsake boxes with satin ribbons and handwritten greeting cards. Ready to ship nationwide.',
    ctaLabel: 'Explore Hampers',
    ctaHref: '/shop?category=Hampers',
    image: '/images/hero/slide-2.jpg',
    imageAlt: 'Curated Gift Hampers Collection by BabyShalls Malang',
  },
  {
    id: 3,
    label: '03 Weekend Workshops',
    title: 'Little Explorers: Nature Craft & Storytime',
    subtitle:
      'Weekend play & storytelling sessions at Citraland Puncak Tidar Blok HH-26, Malang. Limited spots per session.',
    ctaLabel: 'View Events',
    ctaHref: '/events',
    image: '/images/hero/slide-3.jpg',
    imageAlt: 'Children arts and storytelling workshop at BabyShalls Malang',
  },
  {
    id: 4,
    label: '04 Curated Preloved',
    title: 'UV-C Sanitized Curated Preloved Books',
    subtitle:
      'Handpicked imported children’s books in 90–98% like-new condition, thoroughly UV-C sanitized and ready for reading time.',
    ctaLabel: 'Shop Preloved',
    ctaHref: '/shop?category=Preloved',
    image: '/images/hero/slide-4.jpg',
    imageAlt: 'UV-C sanitized preloved books collection at BabyShalls Malang',
  },
];

export const DEFAULT_CMS_VALUES: Record<string, string> = {
  announcement_text_1: 'Complimentary Gift Wrap & Handwritten Card',
  announcement_text_2: 'Verified Malang Courier Shipping (KiriminAja)',
  announcement_wa_url: 'https://wa.me/6281234567890',
  announcement_wa_label: 'WhatsApp CS',
  hampers_title: 'HAMPERS FOR EVERY SPECIAL MOMENT',
  hampers_description:
    'Ready-to-gift book and wooden toy sets, customized for each age milestone. Complimentary gift wrapping and handwritten card included.',
  hampers_image: '/images/hampers-gift.jpg',
  about_banner_title: 'Welcome to BabyShalls!',
  about_intro_1:
    'BabyShalls is an independent, family-run children’s bookshop and wooden toy boutique located in the heart of Citraland Puncak Tidar, Malang. We curate new, UV-C sanitized preloved, and imported picture books for all ages.',
  about_intro_2:
    'Looking for a meaningful gift for a little one? Building a home reading corner? Or wanting to indulge in timeless picturebook art? Stop by our boutique and find a treasure to take home.',
  about_block_1_title: 'The Shop:',
  about_block_1_p1:
    'Nestled in the serene neighborhood of Citraland Puncak Tidar Blok HH-26, Malang, our boutique has a warm, cozy storybook feel while staying bright and playful. While parents browse books and wooden toys, children can draw, build, and read in our kids’ corner.',
  about_block_1_p2:
    'Families are always welcome to settle onto our reading rug and share a story together before choosing favorites to bring home.',
  about_block_1_image: '/images/store/toko-tampak-depan.webp',
  about_block_2_title: 'The Books & Toys:',
  about_block_2_p1:
    'Our curation team brings together a thoughtful mix of timeless classics, sturdy newborn board books, newly published picture books, and SNI/EN71-certified Montessori wooden toys.',
  about_block_2_p2:
    'Our online catalog spans wellbeing, nature, early STEM, emotional literacy, and UV-C sanitized preloved finds — with an even wider selection waiting in our Malang shop. Searching for a specific title? Let us know!',
  about_block_2_image: '/images/store/toko-interior-rak.webp',
  about_block_3_title: 'The Community:',
  about_block_3_p1:
    'BabyShalls is more than a bookstore. We are part of Malang’s family community and love hosting weekend storytime sessions, sensory playdates, nature crafts, and parent read-aloud circles.',
  about_block_3_p2: 'Want to collaborate or arrange a school visit? We’d love to hear from you! Email us at',
  about_block_3_email: 'halo@babyshalls.com',
  about_block_3_image: '/images/store/toko-area-bermain.webp',
  about_visit_title: 'Visit us at BabyShalls Malang',
  about_visit_address: 'Citraland Puncak Tidar Blok HH-26, Malang City, East Java 65146',
  about_hours_weekday: 'Daily 10:00 AM – 5:00 PM WIB',
  about_hours_weekend: 'Daily 10:00 AM – 5:00 PM WIB',
};

export function usePublicCms() {
  return useQuery<Record<string, string>>({
    queryKey: ['public-cms'],
    staleTime: 60_000,
    queryFn: async () => {
      const res = await apiClient.get<{ success: boolean; data: Record<string, string> }>('/cms');
      return res.data.data || {};
    },
  });
}

export function parseHeroSlides(rawJson?: string): HeroSlideCms[] {
  if (!rawJson) return DEFAULT_HERO_SLIDES;
  try {
    const parsed = JSON.parse(rawJson);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // fallback
  }
  return DEFAULT_HERO_SLIDES;
}

