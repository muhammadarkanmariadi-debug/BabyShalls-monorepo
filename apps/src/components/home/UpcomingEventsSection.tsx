'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Calendar, Loader2 } from 'lucide-react';
import { usePublicEvents } from '@/hooks/useEvents';
import { EventCard } from '@/components/events/EventCard';
import { PublicEventDto } from '@/lib/event-types';
import { isEventEnded } from '@/lib/event-status';

interface UpcomingEventsSectionProps {
  initialEvents?: PublicEventDto[];
}

export const UpcomingEventsSection: React.FC<UpcomingEventsSectionProps> = ({ initialEvents }) => {
  const { data: publicEvents = [], isLoading } = usePublicEvents(initialEvents);
  const featuredEvents = publicEvents.filter((ev) => !isEventEnded(ev.eventDate)).slice(0, 3);

  return (
    <section id="workshops" className="py-16 sm:py-20 bg-white w-full">
      <div className="max-w-[1240px] mx-auto px-6 sm:px-10 lg:px-12">
        <div className="mb-8 sm:mb-10 text-center">
          <h2 className="text-[28px] sm:text-[32px] font-semibold uppercase text-[#4A2A1C] tracking-tight">
            Event &amp; Workshop
          </h2>
        </div>

        {isLoading && featuredEvents.length === 0 ? (
          <div className="py-12 flex items-center justify-center gap-2 text-sm text-[#7A5644]">
            <Loader2 className="w-5 h-5 animate-spin text-[#B05A26]" />
            <span>Loading upcoming workshops...</span>
          </div>
        ) : featuredEvents.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
            {featuredEvents.map((ev) => (
              <EventCard key={ev.id} event={ev} />
            ))}
          </div>
        ) : (
          <div className="py-10 px-6 bg-[#FFFBF5] border border-[#F2E4D6] rounded-[2px] text-center">
            <Calendar className="w-7 h-7 text-[#B05A26] mx-auto mb-2 opacity-75" />
            <p className="text-sm font-medium text-[#4A2A1C]">No upcoming events scheduled yet</p>
            <p className="text-xs text-[#7A5644] mt-1">
              Stay tuned for our next story time and sensory play workshops in Malang.
            </p>
          </div>
        )}

        <div className="mt-10 sm:mt-12 text-center">
          <Link
            href="/events"
            className="inline-flex items-center gap-2 text-[#B05A26] hover:text-[#8E431A] text-[16px] font-medium transition-colors group"
          >
            <span>View All Events</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </section>
  );
};
