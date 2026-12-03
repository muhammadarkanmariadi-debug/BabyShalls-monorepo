import type { Metadata } from 'next';
import { EventsView } from '@/features/events/components/EventsView';
import { JsonLd } from '@/components/seo/JsonLd';
import {
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  buildPageMetadata,
} from '@/lib/seo';
import { getServerPublicEvents } from '@/server/lib/seo-data';

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  title: 'Kids Workshops, Story Time & Events in Malang',
  description:
    'Join BabyShalls weekend story time sessions, sensory play workshops, and family community events at Citraland Puncak Tidar, Malang. Instant QR e-tickets.',
  path: '/events',
  ogImage: '/images/events/event-workshop-alam.png',
  keywords: [
    'Kids Workshop Malang',
    'Story Time Malang',
    'Sensory Play Workshop Citraland Malang',
    'BabyShalls Events',
  ],
});

export default async function EventsPage() {
  const initialEvents = await getServerPublicEvents();

  return (
    <>
      <JsonLd
        data={buildCollectionPageJsonLd({
          name: 'BabyShalls Events & Kids Workshops in Malang',
          description:
            'Upcoming story time gatherings, nature crafts, and sensory play workshops at BabyShalls Boutique Malang.',
          path: '/events',
          items: initialEvents.map((ev) => ({
            name: ev.title,
            path: `/events/${encodeURIComponent(ev.slug || ev.id)}`,
          })),
        })}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Events & Workshops', path: '/events' },
        ])}
      />
      <EventsView initialEvents={initialEvents} />
    </>
  );
}
