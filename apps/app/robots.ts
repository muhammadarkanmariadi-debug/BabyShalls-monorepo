import type { MetadataRoute } from 'next';
import { absoluteUrl } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin/',
          '/api/',
          '/cart',
          '/checkout',
          '/account',
          '/login',
          '/order-success/',
          '/s/',
          '/w/',
          '/babyshalls/',
          '/events/*/register',
          '/*?*q=*',
          '/*?*sort=*',
        ],
      },
    ],
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}

