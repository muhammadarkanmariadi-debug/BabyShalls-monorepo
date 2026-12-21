import type { Metadata } from 'next';
import { RefundPolicyView } from '@/features/legal/components/RefundPolicyView';
import { JsonLd } from '@/components/seo/JsonLd';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';

export const revalidate = 86400;

export const metadata: Metadata = buildPageMetadata({
  title: 'Refund, Return & Cancellation Policy',
  description:
    'Official Refund, Return & Cancellation Policy for BabyShalls Books & Gifts Malang. Learn about order cancellations, 3-day return eligibility, and Midtrans or bank transfer refund timelines.',
  path: '/refund-policy',
  keywords: [
    'BabyShalls Refund Policy',
    'BabyShalls Return Policy',
    'Order Cancellation Policy Malang',
    'Midtrans Refund Timeline',
  ],
});

export default function RefundPolicyPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Refund Policy', path: '/refund-policy' },
        ])}
      />
      <RefundPolicyView />
    </>
  );
}

