import type { Metadata } from 'next';
import { MidtransSnapScript } from '@/components/common/MidtransSnapScript';

export const metadata: Metadata = {
  title: 'Event Registration',
  robots: { index: false, follow: false },
};

export default function EventRegisterLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <MidtransSnapScript />
    </>
  );
}

