import type { Metadata } from 'next';
import { ContactView } from '@/features/contact/components/ContactView';
import { JsonLd } from '@/components/seo/JsonLd';
import {
  buildBreadcrumbJsonLd,
  buildLocalBusinessJsonLd,
  buildPageMetadata,
} from '@/lib/seo';

export const revalidate = 86400;

export const metadata: Metadata = buildPageMetadata({
  title: 'Contact Us',
  description:
    'Contact Baby Shall’s Books & Gifts in Citraland Puncak Tidar Blok HH-26, Malang. Phone & WhatsApp: 081384086083. Email: halo@babyshalls.com. Open daily 10:00 AM – 5:00 PM WIB.',
  path: '/contact',
  keywords: [
    'Contact BabyShalls',
    'BabyShalls Malang Phone',
    'BabyShalls Citraland Address',
    'BabyShalls Customer Support',
  ],
});

export default function ContactPage() {
  return (
    <>
      <JsonLd data={buildLocalBusinessJsonLd()} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Contact', path: '/contact' },
        ])}
      />
      <ContactView />
    </>
  );
}

