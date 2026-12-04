'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import { Calendar, Loader2 } from 'lucide-react';
import { EventCard } from '@/components/events/EventCard';
import { usePublicEvents } from '@/hooks/useEvents';
import { PublicEventDto } from '@/lib/event-types';

interface EventsViewProps {
  initialEvents?: PublicEventDto[];
}

export function EventsView({ initialEvents }: EventsViewProps) {
  const [activeFilter, setActiveFilter] = useState<string>('All');
  const { data: events = [], isLoading } = usePublicEvents(initialEvents);

  const filterTabs = [
    'All',
    'Free',
    'Paid',
    'Workshop',
    'Story Time',
    'Market Day',
    'Live Sale',
  ];

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      const isFree = Number(ev.price || 0) === 0;
      if (activeFilter === 'All') return true;
      if (activeFilter === 'Free') return isFree;
      if (activeFilter === 'Paid') return !isFree;
      return (ev.category || '').toLowerCase() === activeFilter.toLowerCase();
    });
  }, [events, activeFilter]);

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans">
      {/* Hero Event Banner */}
      <section className="bg-[#FFF6EA] py-12 sm:py-16 border-b border-[#F2E4D6]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="flex-1 max-w-2xl">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#B05A26] block mb-2">
                EVENTS &amp; WORKSHOPS
              </span>
              <h1 className="font-heading text-3xl sm:text-4xl lg:text-[44px] font-medium text-[#4A2A1C] leading-tight tracking-tight mb-3">
                Learn and play at BabyShalls
              </h1>
              <p className="text-base sm:text-lg text-[#7A5644] leading-relaxed">
                Join our <strong>Complimentary</strong> gatherings (Story Time, Market Day, Live Sale) and{' '}
                <strong>Special Workshops</strong> with certificates and full craft kits. Easy online
                registration with instant QR e-tickets.
              </p>
            </div>

            <div className="relative w-52 h-44 sm:w-64 sm:h-52 shrink-0">
              <Image
                src="/images/mascot/maskot-tiket.png"
                alt="BabyShalls Event Ticket Mascot"
                fill
                priority
                className="object-contain"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Main Events Section */}
      <section className="py-12 sm:py-16 flex-1">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
          {/* Filter Chips Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-10 pb-4 border-b border-[#F2E4D6]">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              {filterTabs.map((tab) => {
                const isActive = activeFilter === tab;
                return (
                  <button
                    key={tab}
                    onClick={() => setActiveFilter(tab)}
                    className={`px-4 py-2 text-xs font-medium rounded-[2px] transition-colors cursor-pointer whitespace-nowrap ${isActive
                        ? 'bg-[#B05A26] text-white shadow-xs'
                        : 'bg-white border border-[#E6D2C0] text-[#4A2A1C] hover:border-[#B05A26]'
                      }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>

            <div className="text-xs text-[#7A5644] font-medium bg-[#FFF6EA] px-3 py-1.5 rounded-[2px] border border-[#E6D2C0]">
              Live Schedule · Malang Boutique
            </div>
          </div>

          {/* Upcoming Events */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-8">
              <h2 className="text-2xl sm:text-3xl font-medium text-[#4A2A1C] tracking-tight">
                Upcoming Events ({filteredEvents.length})
              </h2>
              <span className="text-xs text-[#7A5644]">
                Click any card to view details &amp; register
              </span>
            </div>

            {isLoading && events.length === 0 ? (
              <div className="py-16 flex flex-col items-center justify-center gap-2 text-sm text-[#7A5644]">
                <Loader2 className="w-6 h-6 animate-spin text-[#B05A26]" />
                <span>Loading events &amp; workshops...</span>
              </div>
            ) : filteredEvents.length === 0 ? (
              <div className="py-14 px-6 bg-[#FFFBF5] border border-[#F2E4D6] rounded-[2px] text-center">
                <Calendar className="w-8 h-8 text-[#B05A26] mx-auto mb-3 opacity-75" />
                <h3 className="text-base font-semibold text-[#4A2A1C]">
                  No events available for this filter
                </h3>
                <p className="text-xs text-[#7A5644] mt-1 max-w-md mx-auto">
                  Check back soon for new story time sessions and kids workshops at BabyShalls Boutique Malang.
                </p>
                {activeFilter !== 'All' && (
                  <button
                    type="button"
                    onClick={() => setActiveFilter('All')}
                    className="mt-4 px-4 py-2 bg-[#B05A26] text-white text-xs font-semibold rounded-[2px] hover:bg-[#8E431A] transition-colors cursor-pointer"
                  >
                    Show All Events
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
                {filteredEvents.map((ev) => (
                  <EventCard key={ev.id} event={ev} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

