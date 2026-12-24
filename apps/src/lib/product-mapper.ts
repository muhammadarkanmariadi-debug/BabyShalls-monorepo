import { AgeGroup, Product, ProductCategory } from '../types';

export interface ProductImageDto {
  id: string;
  url: string;
  caption?: string | null;
  sortOrder: number;
}

export interface ProductDto {
  id: string;
  name: string;
  slug: string;
  sku?: string | null;
  description: string;
  price: number;
  originalPrice: number | null;
  authorOrBrand: string | null;
  condition?: string;
  prelovedGrade?: string | null;
  conditionNote?: string | null;
  stock: number;
  weight: number;
  publisher?: string | null;
  isbn?: string | null;
  pages?: number | null;
  ageGroup: string;
  category: string;
  subCategory: string | null;
  images: string[];
  galleryImages?: ProductImageDto[];
  features?: string[] | Record<string, unknown> | unknown;
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller?: boolean;
}

export function mapAgeGroup(age: string): AgeGroup {
  switch (age) {
    case 'NEWBORN_PLUS':
    case 'Newborn+':
      return 'Newborn+';
    case 'AGES_1_3':
    case 'Ages 1-3':
      return 'Ages 1-3';
    case 'AGES_3_PLUS':
    case 'Ages 3+':
      return 'Ages 3+';
    case 'AGES_6_PLUS':
    case 'Ages 6+':
      return 'Ages 6+';
    default:
      return 'Ages 1-3';
  }
}

export function mapProductDtoToProduct(dto: ProductDto): Product {
  const isPreloved =
    dto.condition === 'PRELOVED' ||
    dto.subCategory?.toLowerCase() === 'preloved' ||
    dto.category.toLowerCase().includes('preloved') ||
    dto.name.toLowerCase().includes('[preloved]');

  const baseImages = Array.isArray(dto.images)
    ? dto.images.filter((img): img is string => typeof img === 'string' && img.trim().length > 0)
    : [];
  const galleryUrls = Array.isArray(dto.galleryImages)
    ? dto.galleryImages
      .map((g) => g.url)
      .filter((url): url is string => typeof url === 'string' && url.trim().length > 0)
    : [];
  const mergedImages = Array.from(new Set([...baseImages, ...galleryUrls]));
  const images = mergedImages.length > 0 ? mergedImages : ['/images/prod-boardbook.jpg'];

  const featureMeta =
    dto.features && typeof dto.features === 'object' && !Array.isArray(dto.features)
      ? (dto.features as Record<string, unknown>)
      : null;

  const features = Array.isArray(dto.features)
    ? dto.features.filter((f): f is string => typeof f === 'string')
    : Array.isArray(featureMeta?.items)
      ? featureMeta.items.filter((f): f is string => typeof f === 'string')
      : undefined;

  const price = Number(dto.price);
  const originalPrice = dto.originalPrice !== null ? Number(dto.originalPrice) : undefined;
  const discountPercent =
    originalPrice && originalPrice > price
      ? Math.round(((originalPrice - price) / originalPrice) * 100)
      : undefined;

  const badge = dto.isBestSeller
    ? 'Bestseller'
    : dto.isNewArrival
      ? 'New'
      : dto.isFeatured
        ? 'Featured'
        : undefined;

  const readString = (key: string): string | undefined =>
    featureMeta && typeof featureMeta[key] === 'string' ? (featureMeta[key] as string) : undefined;

  const pagesValue =
    readString('pages') ?? (typeof dto.pages === 'number' && dto.pages > 0 ? String(dto.pages) : undefined);

  return {
    id: dto.id,
    slug: dto.slug,
    title: dto.name,
    author: dto.authorOrBrand || '',
    authorOrBrand: dto.authorOrBrand || undefined,
    price,
    originalPrice,
    discountPercent,
    weightInGrams: dto.weight || 300,
    ageGroup: mapAgeGroup(dto.ageGroup),
    category: dto.category as ProductCategory,
    subCategory: dto.subCategory || undefined,
    stock: dto.stock,
    inStock: dto.stock > 0,
    coverImage: images[0],
    images,
    description: dto.description,
    features,
    badge,
    condition: isPreloved ? 'preloved' : 'baru',
    prelovedGrade: dto.prelovedGrade || undefined,
    conditionNote: dto.conditionNote || undefined,
    featured: dto.isFeatured,
    isNewArrival: dto.isNewArrival,
    isBestSeller: dto.isBestSeller,
    isPreloved,
    publisher: readString('publisher') ?? (dto.publisher || undefined),
    publicationYear: readString('publicationYear'),
    format: readString('format'),
    pages: pagesValue,
    language: readString('language'),
    isbn: readString('isbn') ?? (dto.isbn || undefined),
    dimensions: readString('dimensions'),
    staffNote: readString('staffNote'),
    excerpt: readString('excerpt'),
    tags: dto.sku ? [dto.sku] : undefined,
  };
}

