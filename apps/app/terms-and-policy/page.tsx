import type { Metadata } from 'next';
import { TermsPolicyView } from '@/features/legal/components/TermsPolicyView';
import { JsonLd } from '@/components/seo/JsonLd';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';

export const revalidate = 86400;

export const metadata: Metadata = buildPageMetadata({
  title: 'Terms of Service & Privacy Policy',
  description:
    'Official Terms of Service and Privacy Policy for BabyShalls Books & Gifts Malang. Covers Midtrans payment processing, shipping terms, and UU PDP personal data protection.',
  path: '/terms-and-policy',
  keywords: [
    'BabyShalls Terms of Service',
    'BabyShalls Privacy Policy',
    'Midtrans Merchant Policy',
    'Malang Children Bookstore Terms',
  ],
});

export default function TermsAndPolicyPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Terms & Policy', path: '/terms-and-policy' },
        ])}
      />
      <TermsPolicyView />
    </>
  );
}

