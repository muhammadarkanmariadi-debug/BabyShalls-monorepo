import type { Metadata } from 'next';
import { FaqView } from '@/features/faq/components/FaqView';
import { JsonLd } from '@/components/seo/JsonLd';
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildPageMetadata,
} from '@/lib/seo';
import { getServerFaqItems } from '@/server/lib/seo-data';

export const revalidate = 3600;

export const metadata: Metadata = buildPageMetadata({
  title: 'Help Center (FAQ)',
  description:
    'Frequently asked questions about ordering children’s books, nationwide shipping from Malang, UV-C sterilized preloved standards, gift hampers, and kids workshops.',
  path: '/faq',
  keywords: [
    'BabyShalls FAQ',
    'Children Bookstore Shipping Malang',
    'UV-C Preloved Book Standards',
    'Workshop E-Ticket Help',
  ],
});

export default async function FaqPage() {
  const faqItems = await getServerFaqItems();

  return (
    <>
      <JsonLd data={buildFaqJsonLd(faqItems)} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'FAQ', path: '/faq' },
        ])}
      />
      <FaqView initialFaqItems={faqItems} />
    </>
  );
}
