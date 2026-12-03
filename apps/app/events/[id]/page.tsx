import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { EventDetailView } from '@/features/events/components/EventDetailView';
import { JsonLd } from '@/components/seo/JsonLd';
import {
  buildBreadcrumbJsonLd,
  buildEventJsonLd,
  buildPageMetadata,
  truncateDescription,
} from '@/lib/seo';
import { getServerPublicEventByIdOrSlug } from '@/server/lib/seo-data';

export const revalidate = 300;

interface EventDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: EventDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const event = await getServerPublicEventByIdOrSlug(id);

  if (!event) {
    return {
      title: 'Event Not Found',
      description: 'The requested workshop or event could not be found at BabyShalls Malang.',
      robots: { index: false, follow: false },
    };
  }

  const canonicalSlug = event.slug || event.id;
  const priceLabel = Number(event.price || 0) === 0
    ? 'Free'
    : `Rp${Number(event.price).toLocaleString('id-ID')}`;
  const desc = `${event.title} (${event.category}, ${priceLabel}) at ${event.location}. ${event.description}`;

  return buildPageMetadata({
    title: `${event.title} — Kids Workshop`,
    description: truncateDescription(desc, 158),
    path: `/events/${encodeURIComponent(canonicalSlug)}`,
    ogImage: event.bannerImage || '/images/events/event-workshop-alam.png',
    keywords: [
      event.title,
      event.category,
      'Kids Workshop Malang',
      'BabyShalls Events',
    ],
  });
}

export default async function EventDetailPage({ params }: EventDetailPageProps) {
  const { id } = await params;
  const event = await getServerPublicEventByIdOrSlug(id);

  if (!event) {
    notFound();
  }

  if (event.slug && id !== event.slug) {
    permanentRedirect(`/events/${encodeURIComponent(event.slug)}`);
  }

  const canonicalPath = `/events/${encodeURIComponent(event.slug || event.id)}`;

  return (
    <>
      <JsonLd data={buildEventJsonLd(event)} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Events & Workshops', path: '/events' },
          { name: event.title, path: canonicalPath },
        ])}
      />
      <EventDetailView initialEvent={event} />
    </>
  );
}
