import type { MetadataRoute } from 'next';
import { prisma } from '@/server/lib/prisma';
import { absoluteUrl } from '@/lib/seo';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: absoluteUrl('/'),
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: absoluteUrl('/shop'),
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: absoluteUrl('/shop?category=Books'),
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.85,
    },
    {
      url: absoluteUrl('/shop?category=Toys'),
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.85,
    },
    {
      url: absoluteUrl('/shop?category=Hampers'),
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: absoluteUrl('/shop?category=Preloved'),
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.85,
    },
    {
      url: absoluteUrl('/events'),
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: absoluteUrl('/request-a-book'),
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.75,
    },
    {
      url: absoluteUrl('/about'),
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.75,
    },
    {
      url: absoluteUrl('/faq'),
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: absoluteUrl('/contact'),
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: absoluteUrl('/terms-and-policy'),
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: absoluteUrl('/refund-policy'),
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
  ];

  let productEntries: MetadataRoute.Sitemap = [];
  let eventEntries: MetadataRoute.Sitemap = [];

  try {
    const [products, events] = await Promise.all([
      prisma.product.findMany({
        select: { slug: true, updatedAt: true },
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.event.findMany({
        where: { isActive: true, isDraft: false },
        select: { slug: true, createdAt: true },
        orderBy: { eventDate: 'asc' },
      }),
    ]);

    productEntries = products
      .filter((p) => Boolean(p.slug))
      .map((p) => ({
        url: absoluteUrl(`/product/${encodeURIComponent(p.slug)}`),
        lastModified: p.updatedAt,
        changeFrequency: 'weekly' as const,
        priority: 0.8,
      }));

    eventEntries = events
      .filter((ev) => Boolean(ev.slug))
      .map((ev) => ({
        url: absoluteUrl(`/events/${encodeURIComponent(ev.slug)}`),
        lastModified: ev.createdAt,
        changeFrequency: 'weekly' as const,
        priority: 0.75,
      }));
  } catch {
    // Graceful fallback if DB is unreachable during build
  }

  return [...staticEntries, ...productEntries, ...eventEntries];
}

