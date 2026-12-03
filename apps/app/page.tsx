import type { Metadata } from 'next';
import { HomeView } from '@/features/home/components/HomeView';
import { JsonLd } from '@/components/seo/JsonLd';
import {
  buildLocalBusinessJsonLd,
  buildPageMetadata,
  buildWebsiteJsonLd,
} from '@/lib/seo';
import {
  getServerPublicEvents,
  getServerStorefrontProducts,
  getServerVerifiedGoogleRating,
} from '@/server/lib/seo-data';

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  title: 'BabyShalls — Curated Children’s Books & Educational Toys | Malang',
  useAbsoluteTitle: true,
  description:
    'Curated children’s book boutique & educational wooden toys at Citraland Malang. Featuring board books, picture books, gift hampers, UV-sterilized preloved books, and kids workshops.',
  path: '/',
  keywords: [
    'BabyShalls',
    'Children Bookstore Malang',
    'Montessori Wooden Toys Indonesia',
    'Curated Picture Books',
    'UV Sterilized Preloved Books',
    'Citraland Malang',
  ],
});

export default async function HomePage() {
  const [initialProducts, initialEvents, verifiedRating] = await Promise.all([
    getServerStorefrontProducts(100),
    getServerPublicEvents(),
    getServerVerifiedGoogleRating(),
  ]);

  return (
    <>
      <JsonLd data={buildLocalBusinessJsonLd(verifiedRating)} />
      <JsonLd data={buildWebsiteJsonLd()} />
      <HomeView initialProducts={initialProducts} initialEvents={initialEvents} />
    </>
  );
}
