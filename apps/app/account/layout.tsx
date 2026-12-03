import type { Metadata } from 'next';
import { MidtransSnapScript } from '@/components/common/MidtransSnapScript';

export const metadata: Metadata = {
  title: 'My Account',
  robots: { index: false, follow: false },
};

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <MidtransSnapScript />
    </>
  );
}

