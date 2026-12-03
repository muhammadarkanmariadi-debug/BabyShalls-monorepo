import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { prisma } from '@/server/lib/prisma';

export const metadata: Metadata = {
  title: 'Redirecting to Workshop',
  robots: { index: false, follow: false },
};

export default async function WorkshopShortlinkRedirectPage({
  params,
}: {
  params: Promise<{ shortCode: string }>;
}) {
  const { shortCode } = await params;
  const normalized = (shortCode || '').trim();

  if (!normalized) {
    redirect('/events');
  }

  let targetHref = '/events';
  try {
    const matched = await prisma.event.findFirst({
      where: {
        isActive: true,
        OR: [
          { shortCode: { equals: normalized, mode: 'insensitive' } },
          { slug: { equals: normalized, mode: 'insensitive' } },
        ],
      },
      select: { id: true, slug: true },
    });

    if (matched) {
      targetHref = `/events/${encodeURIComponent(matched.slug || matched.id)}/register`;
    }
  } catch {
    targetHref = '/events';
  }

  redirect(targetHref);
}
