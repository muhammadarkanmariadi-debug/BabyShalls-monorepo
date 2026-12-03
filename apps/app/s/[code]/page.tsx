import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
  title: 'Redirecting',
  robots: { index: false, follow: false },
};

export default async function ShortlinkRedirectPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  if (!code) {
    redirect('/');
  }
  redirect(`/babyshalls/${encodeURIComponent(code)}`);
}
