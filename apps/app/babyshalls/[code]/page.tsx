import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { prisma } from '@/server/lib/prisma';

export const metadata: Metadata = {
  title: 'Link Unavailable',
  robots: { index: false, follow: false },
};

export default async function BabyshallsShortlinkRedirectPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const trimmedCode = (code || '').trim();

  if (!trimmedCode) {
    redirect('/');
  }

  let targetUrl: string | null = null;
  try {
    const link = await prisma.shortLink.findFirst({
      where: {
        code: { equals: trimmedCode, mode: 'insensitive' },
        isActive: true,
        deletedAt: null,
      },
    });
    if (link?.targetUrl) {
      targetUrl = link.targetUrl;
      await prisma.shortLink
        .update({
          where: { id: link.id },
          data: { clicks: { increment: 1 } },
        })
        .catch(() => null);
    } else {
      const event = await prisma.event.findFirst({
        where: {
          shortCode: { equals: trimmedCode, mode: 'insensitive' },
          isDraft: false,
          isActive: true,
          deletedAt: null,
        },
        select: { id: true, slug: true },
      });
      if (event) {
        targetUrl = `/events/${event.slug || event.id}`;
      }
    }
  } catch {
    targetUrl = null;
  }

  if (targetUrl) {
    redirect(targetUrl);
  }

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 text-center text-[#4A2A1C]">
      <h1 className="font-heading text-2xl font-bold mb-2">Link Unavailable</h1>
      <p className="text-sm text-[#7A5644] mb-5">
        This shortlink could not be found or is no longer active.
      </p>
      <Link
        href="/"
        className="px-5 py-2.5 rounded-full bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-bold transition-colors"
      >
        Back to BabyShalls Home
      </Link>
    </div>
  );
}
