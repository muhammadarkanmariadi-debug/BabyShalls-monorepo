import { resolveProductTaxonomy } from '@/lib/catalog-categories';
import type { Product } from '@/types';

export interface MegaMenuLinkItem {
  label: string;
  href: string;
  categoryKey?: string;
}

export interface MegaMenuSpotlightItem {
  id: 'Books' | 'Toys' | 'Preloved' | 'Hampers';
  title: string;
  description: string;
  href: string;
}

export const MEGA_MENU_SPOTLIGHTS: readonly MegaMenuSpotlightItem[] = [
  {
    id: 'Books',
    title: 'Curated Books',
    description: 'Board books, illustrated stories & early readers.',
    href: '/shop?category=Books',
  },
  {
    id: 'Toys',
    title: 'Montessori Toys',
    description: 'Safe wooden puzzles & sensory play sets.',
    href: '/shop?category=Toys',
  },
  {
    id: 'Preloved',
    title: 'UV-C Preloved',
    description: 'Like-new imported books, UV-C sanitized in Malang.',
    href: '/shop?category=Preloved',
  },
  {
    id: 'Hampers',
    title: 'Gift Hampers',
    description: 'Keepsake gift boxes with ribbon & handwritten card.',
    href: '/shop?category=Hampers',
  },
];

export const MEGA_MENU_AGE_GROUPS: readonly MegaMenuLinkItem[] = [
  { label: 'Newborn (0–12 mo)', href: '/shop?age=0%E2%80%931+yrs' },
  { label: 'Toddlers (1–3 yrs)', href: '/shop?age=1%E2%80%933+yrs' },
  { label: 'Preschool (3+ yrs)', href: '/shop?age=3%2B+yrs' },
  { label: 'Early Readers (6+ yrs)', href: '/shop?age=6%2B+yrs' },
];

export const FALLBACK_BOOK_SUBS: readonly MegaMenuLinkItem[] = [
  { label: 'Board Books', href: '/shop?category=Books&q=Board+Book' },
  { label: 'Picture Books', href: '/shop?category=Books&q=Picture+Book' },
  { label: 'Activity Books', href: '/shop?category=Books&q=Activity' },
  { label: 'Cloth & Sound Books', href: '/shop?category=Books&q=Cloth' },
  { label: 'Chapter & Early Readers', href: '/shop?category=Books&q=Chapter' },
];

export const FALLBACK_PLAY_AND_GIFT_SUBS: readonly MegaMenuLinkItem[] = [
  { label: 'Wooden Puzzles', href: '/shop?category=Toys&q=Puzzle' },
  { label: 'Sensory & Stacking', href: '/shop?category=Toys&q=Stack' },
  { label: 'Newborn Hampers', href: '/shop?category=Hampers&q=Newborn' },
  { label: 'Birthday Hampers', href: '/shop?category=Hampers&q=Birthday' },
  { label: 'UV-C Preloved Picks', href: '/shop?category=Preloved' },
];

export const MEGA_MENU_UTILITY_LINKS: readonly MegaMenuLinkItem[] = [
  { label: 'Weekend Workshops', href: '/events' },
  { label: 'Book Request (Jastip)', href: '/request-a-book' },
  { label: 'About Our Boutique', href: '/about' },
];

export function buildMegaMenuSubGroups(products: Product[]): {
  bookSubs: MegaMenuLinkItem[];
  playAndGiftSubs: MegaMenuLinkItem[];
} {
  const bookMap = new Map<string, MegaMenuLinkItem>();
  const playMap = new Map<string, MegaMenuLinkItem>();

  for (const product of products) {
    const { mainCategory, subCategory } = resolveProductTaxonomy(product);
    if (!subCategory) continue;
    const key = subCategory.toLowerCase();

    if (mainCategory === 'Books') {
      if (!bookMap.has(key)) {
        bookMap.set(key, {
          label: subCategory,
          href: `/shop?category=Books&q=${encodeURIComponent(subCategory)}`,
          categoryKey: 'Books',
        });
      }
    } else if (!playMap.has(key)) {
      playMap.set(key, {
        label: subCategory,
        href: `/shop?category=${encodeURIComponent(mainCategory)}&q=${encodeURIComponent(subCategory)}`,
        categoryKey: mainCategory,
      });
    }
  }

  const sortedBooks = Array.from(bookMap.values())
    .sort((a, b) => a.label.localeCompare(b.label))
    .slice(0, 6);
  const sortedPlay = Array.from(playMap.values())
    .sort((a, b) => a.label.localeCompare(b.label))
    .slice(0, 6);

  return {
    bookSubs: sortedBooks.length > 0 ? sortedBooks : [...FALLBACK_BOOK_SUBS],
    playAndGiftSubs: sortedPlay.length > 0 ? sortedPlay : [...FALLBACK_PLAY_AND_GIFT_SUBS],
  };
}

