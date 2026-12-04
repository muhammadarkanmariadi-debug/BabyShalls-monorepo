import type { Product } from '@/types';

export function getProductAgeBadge(age?: string) {
  if (!age || age === 'All' || age === 'All Ages') {
    return { label: 'All ages', bg: 'bg-[#FBE6D8]', text: 'text-[#B05A26]' };
  }
  if (age.includes('0–1') || age.includes('0–2') || age.toLowerCase().includes('newborn')) {
    return { label: 'Newborn (0–1 yr)', bg: 'bg-[#FDE3E8]', text: 'text-[#C0392B]' };
  }
  if (age.includes('1–3') || age.includes('1-3')) {
    return { label: '1–3 yrs', bg: 'bg-[#FFF1C7]', text: 'text-[#8A5A00]' };
  }
  if (age.includes('3–5') || age.includes('3+')) {
    return { label: '3+ yrs', bg: 'bg-[#DDF1E5]', text: 'text-[#2A6E37]' };
  }
  if (age.includes('6+')) {
    return { label: '6+ yrs', bg: 'bg-[#E4ECFB]', text: 'text-[#3F5FA0]' };
  }
  return { label: age, bg: 'bg-[#DDF1E5]', text: 'text-[#2A6E37]' };
}

export function buildProductGalleryImages(product: Product): string[] {
  const images = Array.from(
    new Set(
      [product.coverImage, ...(Array.isArray(product.images) ? product.images : [])].filter(
        (img): img is string => Boolean(img && img.trim().length > 0)
      )
    )
  );
  return images.length > 0 ? images : ['/images/prod-boardbook.jpg'];
}

export function getRelatedProducts(
  productId: string | undefined,
  productCategory: string | undefined,
  productAgeGroup: string | undefined,
  storefrontProducts: Product[],
  initialRelatedProducts: Product[]
): Product[] {
  if (!productId) return [];
  if (
    initialRelatedProducts.length > 0 &&
    storefrontProducts.length <= initialRelatedProducts.length
  ) {
    return initialRelatedProducts.filter((p) => p.id !== productId).slice(0, 4);
  }
  const pool = storefrontProducts.length > 0 ? storefrontProducts : initialRelatedProducts;
  const catLower = (productCategory || '').toLowerCase();
  const ageLower = (productAgeGroup || '').toLowerCase();
  return pool
    .filter((p) => p.id !== productId)
    .map((p) => {
      let score = 0;
      if ((p.category || '').toLowerCase() === catLower) score += 4;
      if ((p.ageGroup || '').toLowerCase() === ageLower) score += 2;
      if (p.featured || p.isNewArrival) score += 1;
      return { p, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((entry) => entry.p);
}

