import type { Metadata } from 'next';
import { AboutView } from '@/features/about/components/AboutView';
import { JsonLd } from '@/components/seo/JsonLd';
import {
  buildBreadcrumbJsonLd,
  buildLocalBusinessJsonLd,
  buildPageMetadata,
} from '@/lib/seo';
import {
  getServerPublicCmsMap,
  getServerVerifiedGoogleRating,
} from '@/server/lib/seo-data';

export const revalidate = 3600;

export const metadata: Metadata = buildPageMetadata({
  title: 'About Our Malang Children’s Bookstore & Play Space',
  description:
    'Visit BabyShalls at Citraland Puncak Tidar Blok HH-26, Malang. Explore our curated children’s bookshop, Montessori wooden toys, UV-C preloved books, and weekend family workshops.',
  path: '/about',
  ogImage: '/images/store/toko-tampak-depan.webp',
  keywords: [
    'About BabyShalls',
    'Children Bookstore Citraland Malang',
    'Kids Reading Corner Malang',
    'BabyShalls Books and Gifts',
  ],
});

export default async function AboutPage() {
  const [cmsMap, verifiedRating] = await Promise.all([
    getServerPublicCmsMap(),
    getServerVerifiedGoogleRating(),
  ]);

  return (
    <>
      <JsonLd data={buildLocalBusinessJsonLd(verifiedRating)} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'About', path: '/about' },
        ])}
      />
      <AboutView initialCms={cmsMap} />
    </>
  );
}
