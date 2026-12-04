export type CmsPageId = 'home' | 'about' | 'faq' | 'preloved' | 'web_info';
export type HomeSectionId = 'hero' | 'age_banner' | 'hampers_banner' | 'request_visit';

export const PAGE_LIST: Array<{ id: CmsPageId; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About Us' },
  { id: 'faq', label: 'FAQ' },
  { id: 'preloved', label: 'Preloved' },
];

export const HOME_SECTIONS: Array<{ id: HomeSectionId; title: string; subtitle: string }> = [
  {
    id: 'hero',
    title: 'Hero Carousel',
    subtitle: 'Tag, main title, description, photos & background colors',
  },
  {
    id: 'age_banner',
    title: 'Campaign / Age Banner',
    subtitle: 'Title, description, image & background color',
  },
  {
    id: 'hampers_banner',
    title: 'Gift Hampers Banner',
    subtitle: 'Title, description, banner image & background color',
  },
  {
    id: 'request_visit',
    title: 'Book Request & Store Visit',
    subtitle: 'Book procurement card & Malang boutique location info',
  },
];

export const FAQ_CATEGORIES = [
  'Orders & Payment',
  'Shipping & Delivery',
  'Returns & Refunds',
  'Workshops & Events',
  'Preloved Books',
];

export const BG_SWATCHES = [
  '#FFF6EA',
  '#FFFBF5',
  '#FFFFFF',
  '#FBE6D8',
  '#FFF1C7',
  '#B05A26',
  '#DDF1E5',
];

export function normalizeFaqCategory(raw?: string): string {
  const clean = (raw || '').trim();
  const lower = clean.toLowerCase();
  if (lower === 'belanja' || lower === 'shopping' || lower === 'orders') {
    return 'Orders & Payment';
  }
  if (lower === 'pengiriman' || lower === 'shipping') {
    return 'Shipping & Delivery';
  }
  if (lower === 'pengembalian' || lower === 'returns') {
    return 'Returns & Refunds';
  }
  if (lower === 'event' || lower === 'workshops') {
    return 'Workshops & Events';
  }
  return FAQ_CATEGORIES.includes(clean) ? clean : 'Orders & Payment';
}

export function isValidOptionalUrl(raw: string): boolean {
  const clean = raw.trim();
  if (!clean) return true;
  if (clean.startsWith('/')) return !clean.startsWith('//');
  try {
    const u = new URL(clean);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

