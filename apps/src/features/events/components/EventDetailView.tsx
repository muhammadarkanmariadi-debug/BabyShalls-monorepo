'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import { AlertCircle, Calendar, Clock, Loader2, MapPin, Users } from 'lucide-react';
import { BackButton } from '@/components/common/BackButton';
import { RichTextContent } from '@/components/ui/RichTextContent';
import { usePublicEvent } from '@/hooks/useEvents';
import type { PublicEventDto } from '@/lib/event-types';
import { formatIDR } from '@/lib/utils';
import { isEventEnded } from '@/lib/event-status';
import { EventBookingSidebar } from './EventBookingSidebar';

interface EventDetailViewProps {
  initialEvent?: PublicEventDto;
}

export function EventDetailView({ initialEvent }: EventDetailViewProps) {
  const params = useParams();
  const rawId = typeof params?.id === 'string' ? params.id : '';
  const [childrenCount, setChildrenCount] = useState(1);
  const [copiedShare, setCopiedShare] = useState(false);

  const { data: dbEvent, isLoading } = usePublicEvent(rawId, initialEvent);
  const resolvedEvent = dbEvent ?? initialEvent ?? null;

  if (isLoading && !resolvedEvent) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center gap-3 font-sans">
        <Loader2 className="w-7 h-7 animate-spin text-[#B05A26]" />
        <p className="text-sm text-[#7A5644]">Loading event details...</p>
      </div>
    );
  }

  if (!resolvedEvent) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center px-4 text-center font-sans">
        <AlertCircle className="w-10 h-10 text-[#B05A26] mb-3" />
        <h1 className="text-2xl font-medium text-[#4A2A1C] mb-2">Event Not Found</h1>
        <p className="text-sm text-[#7A5644] mb-6 max-w-md">
          The workshop or event you are looking for is no longer available or does not exist.
        </p>
        <Link
          href="/events"
          className="px-6 py-2.5 bg-[#B05A26] hover:bg-[#8E431A] text-white text-sm font-medium rounded-[2px] transition-colors"
        >
          Back to Events &amp; Workshops
        </Link>
      </div>
    );
  }

  const parsedDate = new Date(resolvedEvent.eventDate);
  const formattedDate = Number.isNaN(parsedDate.getTime())
    ? resolvedEvent.eventDate
    : parsedDate.toLocaleDateString('en-US', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });

  const price = Number(resolvedEvent.price || 0);
  const seatsLeft = Number(resolvedEvent.quota ?? 0);
  const quotaTotal = Math.max(seatsLeft, 20);
  const quotaFilled = Math.max(0, quotaTotal - seatsLeft);
  const eventId = resolvedEvent.slug || resolvedEvent.id;
  const priceLabel = price === 0 ? 'FREE' : formatIDR(price);
  const isFree = price === 0;
  const isEnded = isEventEnded(resolvedEvent.eventDate);
  const totalPrice = childrenCount * price;
  const quotaPercent = Math.min(100, Math.round((quotaFilled / quotaTotal) * 100));

  const handleShare = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2500);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans">
      <div className="max-w-[1200px] w-full mx-auto px-4 sm:px-8 pt-5 pb-2">
        <nav aria-label="Breadcrumb" className="mb-3">
          <ol className="flex items-center gap-2 text-xs text-[#7A5644]">
            <li>
              <Link href="/" className="hover:text-[#B05A26] transition-colors">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href="/events" className="hover:text-[#B05A26] transition-colors">
                Events &amp; Workshops
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-[#4A2A1C] font-semibold truncate max-w-[240px] sm:max-w-none">
              {resolvedEvent.title}
            </li>
          </ol>
        </nav>
        <BackButton fallbackUrl="/events" label="Back to Events List" className="!px-0 !pt-0 !pb-1" />
      </div>

      <div className="flex-1">
        <section className="pt-1 pb-6">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
            <div className="relative w-full h-[260px] sm:h-[340px] md:h-[400px] bg-[#F2E4D6] rounded-[2px] overflow-hidden shadow-xs">
              <Image
                src={resolvedEvent.bannerImage || '/images/events/event-workshop-alam.png'}
                alt={resolvedEvent.title}
                fill
                priority
                className="object-cover"
                sizes="(max-width: 1200px) 100vw, 1200px"
              />
            </div>
          </div>
        </section>

        <section className="pb-20">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
            <div className="flex flex-col lg:flex-row items-start gap-12">
              <div className="flex-1 w-full space-y-7">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="bg-[#FFF6EA] text-[#B05A26] border border-[#E6D2C0] text-[13px] font-medium px-2.5 py-1 rounded-[2px]">
                    {resolvedEvent.category || 'Workshop'}
                  </span>
                  <span className="bg-[#DDF1E5] text-[#2A6E37] text-[13px] font-medium px-2.5 py-1 rounded-[2px]">
                    {resolvedEvent.ageRecommendation || 'All Ages'}
                  </span>
                  {isFree ? (
                    <span className="bg-[#2A6E37] text-white text-[13px] font-semibold px-2.5 py-1 rounded-[2px] shadow-xs">
                      FREE (Complimentary)
                    </span>
                  ) : (
                    <span className="bg-[#B05A26] text-white text-[13px] font-semibold px-2.5 py-1 rounded-[2px] shadow-xs">
                      Paid Workshop ({priceLabel})
                    </span>
                  )}
                </div>

                <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-medium text-[#4A2A1C] leading-[1.25] tracking-tight">
                  {resolvedEvent.title}
                </h1>

                <div className="bg-[#FFFBF5] border border-[#E6D2C0] rounded-[2px] p-6 space-y-3.5">
                  <div className="flex items-center gap-2.5 text-base text-[#7A5644]">
                    <Calendar className="w-5 h-5 text-[#B05A26] shrink-0" />
                    <span>{formattedDate}</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-base text-[#7A5644]">
                    <Clock className="w-5 h-5 text-[#B05A26] shrink-0" />
                    <span>{resolvedEvent.timeString || ''}</span>
                  </div>
                  <div className="flex items-start gap-2.5 text-base text-[#7A5644]">
                    <MapPin className="w-5 h-5 text-[#B05A26] shrink-0 mt-0.5" />
                    <span>
                      {resolvedEvent.location || 'BabyShalls Boutique, Citraland Puncak Tidar Malang'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 text-base text-[#7A5644]">
                    <Users className="w-5 h-5 text-[#B05A26] shrink-0" />
                    <span>{resolvedEvent.speaker || 'BabyShalls Facilitator Team'}</span>
                  </div>
                </div>

                <div className="space-y-3">
                  <h2 className="text-2xl font-medium text-[#4A2A1C]">About This Event</h2>
                  <RichTextContent
                    content={resolvedEvent.description || ''}
                    className="text-base text-[#7A5644] leading-relaxed"
                  />
                </div>

                <div className="space-y-3">
                  <h2 className="text-2xl font-medium text-[#4A2A1C]">Boutique Location</h2>
                  <div className="w-full h-[220px] rounded-[2px] overflow-hidden border border-[#E6D2C0]">
                    <iframe
                      title="Baby Shall’s Books & Gifts Malang Location"
                      src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3951.365762088961!2d112.5870094!3d-7.9611005!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e78838281b46057%3A0x8140782a667853fe!2sBaby%20Shall%E2%80%99s%20Books%20%26%20Gifts!5e0!3m2!1sen!2sid!4v1796292602544!5m2!1sen!2sid"
                      width="100%"
                      height="100%"
                      style={{ border: 0 }}
                      allowFullScreen={false}
                      loading="lazy"
                      referrerPolicy="strict-origin-when-cross-origin"
                    />
                  </div>
                </div>
              </div>

              <EventBookingSidebar
                eventId={eventId}
                isFree={isFree}
                priceLabel={priceLabel}
                isEnded={isEnded}
                quotaFilled={quotaFilled}
                quotaTotal={quotaTotal}
                seatsLeft={seatsLeft}
                quotaPercent={quotaPercent}
                childrenCount={childrenCount}
                onChildrenCountChange={setChildrenCount}
                totalPrice={totalPrice}
                copiedShare={copiedShare}
                onShare={handleShare}
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
