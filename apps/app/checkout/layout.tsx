import type { Metadata } from 'next';
import { MidtransSnapScript } from '@/components/common/MidtransSnapScript';

export const metadata: Metadata = {
  title: 'Checkout',
  robots: { index: false, follow: false },
};

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <MidtransSnapScript />
    </>
  );
}

