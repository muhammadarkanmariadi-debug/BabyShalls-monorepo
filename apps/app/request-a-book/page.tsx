import type { Metadata } from 'next';
import { RequestBookView } from '@/features/request-book/components/RequestBookView';
import { JsonLd } from '@/components/seo/JsonLd';
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  buildServiceJsonLd,
} from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Custom Children’s Book Request & Curation Service',
  description:
    'Looking for a specific imported picture book or board book in Indonesia? Submit a bespoke book request to BabyShalls Malang and get pricing within 24 hours.',
  path: '/request-a-book',
  ogImage: '/images/mascot/maskot-menulis-surat.png',
  keywords: [
    'Custom Children Book Request Indonesia',
    'Imported Kids Books Malang',
    'Jastip Children Books Indonesia',
    'BabyShalls Book Curation',
  ],
});

export default function RequestABookPage() {
  return (
    <>
      <JsonLd
        data={buildServiceJsonLd({
          name: 'BabyShalls Custom Children’s Book Request & Curation Service',
          description:
            'Bespoke sourcing for imported and local children’s books across Indonesia with WhatsApp price confirmation within 24 hours.',
          path: '/request-a-book',
        })}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Request a Book', path: '/request-a-book' },
        ])}
      />
      <RequestBookView />
    </>
  );
}
