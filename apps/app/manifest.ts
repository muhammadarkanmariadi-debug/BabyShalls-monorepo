import type { MetadataRoute } from 'next';
import { SITE_NAME } from '@/lib/seo';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} — Curated Children’s Books & Educational Toys`,
    short_name: SITE_NAME,
    description:
      'Independent children’s bookstore, Montessori wooden toys, gift hampers, and kids workshops in Citraland Malang.',
    start_url: '/',
    display: 'standalone',
    background_color: '#FFF6EA',
    theme_color: '#B05A26',
    icons: [
      {
        src: '/icon.png',
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: '/apple-icon.png',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  };
}

