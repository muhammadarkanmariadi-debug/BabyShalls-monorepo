import type { Metadata } from 'next';
import type { Product } from '@/types';
import type { PublicEventDto } from '@/lib/event-types';
import { stripHtmlTags } from '@/lib/rich-text';

export const SITE_NAME = 'BabyShalls';
export const STORE_DISPLAY_NAME = "Baby Shall's Books & Gifts";
export const DEFAULT_OG_IMAGE = '/images/store/toko-tampak-depan.webp';

export const BABYSHALLS_NAP = {
  name: STORE_DISPLAY_NAME,
  alternateName: 'BabyShalls',
  streetAddress: 'Citraland Puncak Tidar Blok HH-26',
  addressLocality: 'Malang',
  addressRegion: 'Jawa Timur',
  postalCode: '65146',
  addressCountry: 'ID',
  latitude: -7.9611005,
  longitude: 112.5870094,
  telephone: '+62-812-3456-7890',
  email: 'halo@babyshalls.com',
  openingHours: 'Mo-Su 10:00-17:00',
  googleMapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Baby+Shall%27s+Books+%26+Gifts+Malang',
  sameAs: ['https://instagram.com/babyshalls', 'https://www.tiktok.com/@babyshalls'],
} as const;

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return 'https://babyshalls.com';
  return raw.replace(/\/+$/, '');
}

export function absoluteUrl(path: string): string {
  if (!path) return getSiteUrl();
  if (/^https?:\/\//i.test(path)) return path;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${getSiteUrl()}${normalized}`;
}

export function truncateDescription(text: string, maxLen = 155): string {
  const clean = stripHtmlTags(text);
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  const base = lastSpace > maxLen * 0.6 ? sliced.slice(0, lastSpace) : sliced;
  return `${base.trimEnd()}…`;
}

export interface BuildPageMetadataOptions {
  title: string;
  description: string;
  path: string;
  ogImage?: string | null;
  noIndex?: boolean;
  follow?: boolean;
  keywords?: string[];
  useAbsoluteTitle?: boolean;
}

export function buildPageMetadata({
  title,
  description,
  path,
  ogImage,
  noIndex = false,
  follow = true,
  keywords,
  useAbsoluteTitle = false,
}: BuildPageMetadataOptions): Metadata {
  const cleanDesc = truncateDescription(description, 160);
  const resolvedImage = absoluteUrl(ogImage || DEFAULT_OG_IMAGE);
  const resolvedCanonical = path;

  return {
    title: useAbsoluteTitle ? { absolute: title } : title,
    description: cleanDesc,
    ...(keywords && keywords.length > 0 ? { keywords } : {}),
    alternates: {
      canonical: resolvedCanonical,
    },
    openGraph: {
      type: 'website',
      locale: 'en_US',
      siteName: SITE_NAME,
      title,
      description: cleanDesc,
      url: absoluteUrl(resolvedCanonical),
      images: [
        {
          url: resolvedImage,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: cleanDesc,
      images: [resolvedImage],
    },
    robots: noIndex
      ? {
        index: false,
        follow,
        googleBot: {
          index: false,
          follow,
        },
      }
      : {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          'max-image-preview': 'large',
          'max-snippet': -1,
          'max-video-preview': -1,
        },
      },
  };
}

export function buildLocalBusinessJsonLd(
  verifiedRating?: { ratingValue: number; reviewCount: number } | null
): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const payload: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': ['BookStore', 'ToyStore', 'LocalBusiness'],
    '@id': `${siteUrl}/#store`,
    name: BABYSHALLS_NAP.name,
    alternateName: BABYSHALLS_NAP.alternateName,
    description:
      'Curated children’s book boutique, Montessori wooden toys, gift hampers, UV-C sanitized preloved books, and weekend kids workshops in Citraland Puncak Tidar, Malang.',
    url: siteUrl,
    logo: absoluteUrl('/images/brand/babyshalls-logo.webp'),
    image: [
      absoluteUrl('/images/store/toko-tampak-depan.webp'),
      absoluteUrl('/images/store/toko-interior-rak.webp'),
      absoluteUrl('/images/store/toko-area-bermain.webp'),
    ],
    telephone: BABYSHALLS_NAP.telephone,
    email: BABYSHALLS_NAP.email,
    priceRange: 'Rp',
    hasMap: BABYSHALLS_NAP.googleMapsUrl,
    sameAs: BABYSHALLS_NAP.sameAs,
    address: {
      '@type': 'PostalAddress',
      streetAddress: BABYSHALLS_NAP.streetAddress,
      addressLocality: BABYSHALLS_NAP.addressLocality,
      addressRegion: BABYSHALLS_NAP.addressRegion,
      postalCode: BABYSHALLS_NAP.postalCode,
      addressCountry: BABYSHALLS_NAP.addressCountry,
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: BABYSHALLS_NAP.latitude,
      longitude: BABYSHALLS_NAP.longitude,
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: [
          'Monday',
          'Tuesday',
          'Wednesday',
          'Thursday',
          'Friday',
          'Saturday',
          'Sunday',
        ],
        opens: '10:00',
        closes: '17:00',
      },
    ],
  };

  if (verifiedRating && verifiedRating.reviewCount > 0) {
    payload.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: Number(verifiedRating.ratingValue.toFixed(1)),
      reviewCount: verifiedRating.reviewCount,
      bestRating: 5,
      worstRating: 1,
    };
  }

  return payload;
}

export function buildWebsiteJsonLd(): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${siteUrl}/#website`,
    name: SITE_NAME,
    url: siteUrl,
    publisher: {
      '@id': `${siteUrl}/#store`,
    },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${siteUrl}/shop?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function buildProductJsonLd(product: Product): Record<string, unknown> {
  const canonicalPath = `/product/${encodeURIComponent(product.slug || product.id)}`;
  const productUrl = absoluteUrl(canonicalPath);
  const rawImages = Array.from(
    new Set(
      [product.coverImage, ...(product.images || [])].filter(
        (img): img is string => Boolean(img && img.trim().length > 0)
      )
    )
  );
  const images = (rawImages.length > 0 ? rawImages : [DEFAULT_OG_IMAGE]).map(absoluteUrl);

  const isBook =
    product.category.toLowerCase().includes('book') ||
    Boolean(product.isbn) ||
    Boolean(product.pages);
  const isOutOfStock =
    product.stock !== undefined ? product.stock <= 0 : product.inStock === false;
  const isPreloved = product.isPreloved || product.condition === 'preloved';
  const sku = product.tags?.[0] || product.slug || product.id;

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': isBook ? ['Product', 'Book'] : 'Product',
    '@id': `${productUrl}#product`,
    name: product.title,
    description: truncateDescription(product.description || product.title, 300),
    image: images,
    sku,
    category: product.subCategory
      ? `${product.category} > ${product.subCategory}`
      : product.category,
    brand: {
      '@type': 'Brand',
      name: product.authorOrBrand || product.author || SITE_NAME,
    },
    offers: {
      '@type': 'Offer',
      url: productUrl,
      priceCurrency: 'IDR',
      price: product.price,
      availability: isOutOfStock
        ? 'https://schema.org/OutOfStock'
        : 'https://schema.org/InStock',
      itemCondition: isPreloved
        ? 'https://schema.org/UsedCondition'
        : 'https://schema.org/NewCondition',
      seller: {
        '@type': 'Organization',
        name: STORE_DISPLAY_NAME,
        url: getSiteUrl(),
      },
    },
  };

  if (isBook) {
    if (product.isbn) schema.isbn = product.isbn;
    if (product.author || product.authorOrBrand) {
      schema.author = {
        '@type': 'Person',
        name: product.author || product.authorOrBrand,
      };
    }
    if (product.publisher) {
      schema.publisher = {
        '@type': 'Organization',
        name: product.publisher,
      };
    }
    if (product.pages) {
      const parsedPages = Number.parseInt(product.pages, 10);
      if (Number.isFinite(parsedPages) && parsedPages > 0) {
        schema.numberOfPages = parsedPages;
      }
    }
  }

  return schema;
}

export function buildEventJsonLd(event: PublicEventDto): Record<string, unknown> {
  const canonicalPath = `/events/${encodeURIComponent(event.slug || event.id)}`;
  const eventUrl = absoluteUrl(canonicalPath);
  const price = Number(event.price || 0);
  const isSoldOut = Number(event.quota ?? 0) <= 0;
  const parsedStart = new Date(event.eventDate);
  const startDateIso = Number.isNaN(parsedStart.getTime())
    ? event.eventDate
    : parsedStart.toISOString();

  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    '@id': `${eventUrl}#event`,
    name: event.title,
    description: truncateDescription(event.description || event.title, 300),
    startDate: startDateIso,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus: 'https://schema.org/EventScheduled',
    image: [absoluteUrl(event.bannerImage || '/images/events/event-workshop-alam.png')],
    location: {
      '@type': 'Place',
      name: event.location || STORE_DISPLAY_NAME,
      address: {
        '@type': 'PostalAddress',
        streetAddress: BABYSHALLS_NAP.streetAddress,
        addressLocality: BABYSHALLS_NAP.addressLocality,
        addressRegion: BABYSHALLS_NAP.addressRegion,
        postalCode: BABYSHALLS_NAP.postalCode,
        addressCountry: BABYSHALLS_NAP.addressCountry,
      },
    },
    organizer: {
      '@type': 'Organization',
      name: STORE_DISPLAY_NAME,
      url: getSiteUrl(),
    },
    performer: event.speaker
      ? {
        '@type': 'Person',
        name: event.speaker,
      }
      : undefined,
    offers: {
      '@type': 'Offer',
      url: eventUrl,
      price,
      priceCurrency: 'IDR',
      availability: isSoldOut
        ? 'https://schema.org/SoldOut'
        : 'https://schema.org/InStock',
    },
  };
}

export function buildFaqJsonLd(
  items: Array<{ question: string; answer: string }>
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

export function buildCollectionPageJsonLd(opts: {
  name: string;
  description: string;
  path: string;
  items: Array<{ name: string; path: string }>;
}): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: opts.name,
    description: opts.description,
    url: absoluteUrl(opts.path),
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: opts.items.length,
      itemListElement: opts.items.slice(0, 24).map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: item.name,
        url: absoluteUrl(item.path),
      })),
    },
  };
}

export function buildServiceJsonLd(opts: {
  name: string;
  description: string;
  path: string;
}): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: opts.name,
    description: opts.description,
    url: absoluteUrl(opts.path),
    serviceType: 'Children Book Curation & Custom Import Sourcing',
    areaServed: {
      '@type': 'Country',
      name: 'Indonesia',
    },
    provider: {
      '@type': 'BookStore',
      name: STORE_DISPLAY_NAME,
      url: getSiteUrl(),
    },
  };
}

