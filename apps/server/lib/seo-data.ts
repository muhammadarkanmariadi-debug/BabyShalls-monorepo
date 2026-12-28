import { cache } from 'react';
import { prisma } from './prisma';
import { getCache, setCache } from './redis';
import { mapProductDtoToProduct, ProductDto } from '@/lib/product-mapper';
import type { PublicEventDto } from '@/lib/event-types';
import { DEFAULT_FAQ_ITEMS, DefaultFaqItem } from '@/lib/default-faq';
import type { Product } from '@/types';

const SEO_CACHE_TTL_SECONDS = 300;
const GOOGLE_RATING_CACHE_TTL_SECONDS = 3600;

function toProductDto(row: {
  id: string;
  name: string;
  slug: string;
  sku: string | null;
  description: string;
  price: { toString(): string } | number;
  originalPrice: { toString(): string } | number | null;
  authorOrBrand: string | null;
  condition: string;
  prelovedGrade: string | null;
  conditionNote: string | null;
  stock: number;
  weight: number;
  publisher: string | null;
  isbn: string | null;
  pages: number | null;
  ageGroup: string;
  category: string;
  subCategory: string | null;
  images: unknown;
  galleryImages?: Array<{
    id: string;
    url: string;
    caption: string | null;
    sortOrder: number;
  }>;
  features: unknown;
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
}): ProductDto {
  const baseImages = Array.isArray(row.images)
    ? row.images.filter((img): img is string => typeof img === 'string' && img.trim().length > 0)
    : [];

  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    sku: row.sku,
    description: row.description,
    price: Number(row.price),
    originalPrice: row.originalPrice !== null ? Number(row.originalPrice) : null,
    authorOrBrand: row.authorOrBrand,
    condition: row.condition,
    prelovedGrade: row.prelovedGrade,
    conditionNote: row.conditionNote,
    stock: row.stock,
    weight: row.weight,
    publisher: row.publisher,
    isbn: row.isbn,
    pages: row.pages,
    ageGroup: row.ageGroup,
    category: row.category,
    subCategory: row.subCategory,
    images: baseImages,
    galleryImages: row.galleryImages,
    features: row.features,
    isFeatured: row.isFeatured,
    isNewArrival: row.isNewArrival,
    isBestSeller: row.isBestSeller,
  };
}

function toPublicEventDto(row: {
  id: string;
  slug: string;
  shortCode: string | null;
  title: string;
  category: string;
  speaker: string | null;
  ageRecommendation: string | null;
  description: string;
  bannerImage: string;
  eventDate: Date;
  timeString: string;
  location: string;
  price: { toString(): string } | number;
  quota: number;
}): PublicEventDto {
  return {
    id: row.id,
    slug: row.slug,
    shortCode: row.shortCode,
    title: row.title,
    category: row.category,
    speaker: row.speaker,
    ageRecommendation: row.ageRecommendation,
    description: row.description,
    bannerImage: row.bannerImage,
    eventDate: row.eventDate.toISOString(),
    timeString: row.timeString,
    location: row.location,
    price: Number(row.price),
    quota: row.quota,
  };
}

export const getServerStorefrontProducts = cache(async (limit = 100): Promise<Product[]> => {
  const cacheKey = `seo:products:list:${limit}`;
  const cached = await getCache<Product[]>(cacheKey);
  if (cached && cached.length > 0) return cached;

  try {
    const rows = await prisma.product.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        galleryImages: { orderBy: { sortOrder: 'asc' } },
      },
    });
    const mapped = rows.map((r) => mapProductDtoToProduct(toProductDto(r)));
    await setCache(cacheKey, mapped, SEO_CACHE_TTL_SECONDS);
    return mapped;
  } catch {
    return [];
  }
});

export const getServerProductBySlugOrId = cache(async (slugOrId: string): Promise<Product | null> => {
  const trimmed = slugOrId.trim();
  if (!trimmed) return null;

  const cacheKey = `seo:product:${trimmed}`;
  const cached = await getCache<Product>(cacheKey);
  if (cached) return cached;

  try {
    const row = await prisma.product.findFirst({
      where: {
        deletedAt: null,
        OR: [{ slug: trimmed }, { id: trimmed }],
      },
      include: {
        galleryImages: { orderBy: { sortOrder: 'asc' } },
      },
    });
    if (!row) return null;
    const mapped = mapProductDtoToProduct(toProductDto(row));
    await setCache(cacheKey, mapped, SEO_CACHE_TTL_SECONDS);
    return mapped;
  } catch {
    return null;
  }
});

export const getServerRelatedProducts = cache(
  async (productId: string, category: string, ageGroup: string, limit = 4): Promise<Product[]> => {
    const all = await getServerStorefrontProducts(100);
    const catLower = category.toLowerCase();
    const ageLower = ageGroup.toLowerCase();

    const scored = all
      .filter((item) => item.id !== productId)
      .map((item) => {
        let score = 0;
        if (item.category.toLowerCase() === catLower) score += 4;
        if (item.ageGroup.toLowerCase() === ageLower) score += 2;
        if (item.featured || item.isNewArrival) score += 1;
        return { item, score };
      })
      .sort((a, b) => b.score - a.score);

    return scored.slice(0, limit).map((entry) => entry.item);
  }
);

export const getServerPublicEvents = cache(async (): Promise<PublicEventDto[]> => {
  const cacheKey = 'seo:events:list:v1';
  const cached = await getCache<PublicEventDto[]>(cacheKey);
  if (cached && cached.length > 0) return cached;

  try {
    const rows = await prisma.event.findMany({
      where: { isActive: true, isDraft: false, deletedAt: null },
      orderBy: { eventDate: 'asc' },
    });
    const mapped = rows.map(toPublicEventDto);
    await setCache(cacheKey, mapped, SEO_CACHE_TTL_SECONDS);
    return mapped;
  } catch {
    return [];
  }
});

export const getServerPublicEventByIdOrSlug = cache(
  async (idOrSlug: string): Promise<PublicEventDto | null> => {
    const trimmed = idOrSlug.trim();
    if (!trimmed) return null;

    const cacheKey = `seo:event:${trimmed}`;
    const cached = await getCache<PublicEventDto>(cacheKey);
    if (cached) return cached;

    try {
      const row = await prisma.event.findFirst({
        where: {
          isActive: true,
          deletedAt: null,
          OR: [
            { id: trimmed },
            { slug: { equals: trimmed, mode: 'insensitive' } },
          ],
        },
      });
      if (!row) return null;
      const mapped = toPublicEventDto(row);
      await setCache(cacheKey, mapped, SEO_CACHE_TTL_SECONDS);
      return mapped;
    } catch {
      return null;
    }
  }
);

export const getServerPublicCmsMap = cache(async (): Promise<Record<string, string>> => {
  const cacheKey = 'seo:cms:map:v1';
  const cached = await getCache<Record<string, string>>(cacheKey);
  if (cached) return cached;

  try {
    const rows = await prisma.siteContent.findMany();
    const map: Record<string, string> = {};
    for (const row of rows) {
      map[row.key] = row.value;
    }
    await setCache(cacheKey, map, SEO_CACHE_TTL_SECONDS);
    return map;
  } catch {
    return {};
  }
});

export const getServerFaqItems = cache(async (): Promise<DefaultFaqItem[]> => {
  try {
    const cms = await getServerPublicCmsMap();
    const raw = cms.faq_items_json;
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const valid = parsed.filter(
          (item): item is DefaultFaqItem =>
            Boolean(item) &&
            typeof item === 'object' &&
            typeof (item as DefaultFaqItem).question === 'string' &&
            typeof (item as DefaultFaqItem).answer === 'string' &&
            (item as DefaultFaqItem).isActive !== false
        );
        if (valid.length > 0) return valid;
      }
    }
  } catch {
    // fallback to default FAQ items
  }
  return DEFAULT_FAQ_ITEMS;
});

export const getServerVerifiedGoogleRating = cache(
  async (): Promise<{ ratingValue: number; reviewCount: number } | null> => {
    const apiKey = process.env.GOOGLE_PLACES_API_KEY?.trim();
    const placeId = process.env.GOOGLE_PLACE_ID?.trim();
    if (!apiKey || !placeId) return null;

    const cacheKey = 'seo:google:rating:v1';
    const cached = await getCache<{ ratingValue: number; reviewCount: number }>(cacheKey);
    if (cached && cached.reviewCount > 0) return cached;

    try {
      const url = `https://places.googleapis.com/v1/places/${encodeURIComponent(
        placeId
      )}?languageCode=en`;
      const res = await fetch(url, {
        headers: {
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': 'rating,userRatingCount',
        },
        next: { revalidate: 3600 },
      });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        rating?: number;
        userRatingCount?: number;
      };
      if (
        typeof data.rating === 'number' &&
        typeof data.userRatingCount === 'number' &&
        data.userRatingCount > 0
      ) {
        const rating = {
          ratingValue: data.rating,
          reviewCount: data.userRatingCount,
        };
        await setCache(cacheKey, rating, GOOGLE_RATING_CACHE_TTL_SECONDS);
        return rating;
      }
      return null;
    } catch {
      return null;
    }
  }
);

