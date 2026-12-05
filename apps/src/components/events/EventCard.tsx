'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Calendar, MapPin, Users } from 'lucide-react';
import { PublicEventDto } from '@/lib/event-types';
import { stripHtmlTags } from '@/lib/rich-text';
import { formatIDR } from '@/lib/utils';

function formatEventDate(rawDate: string): string {
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return rawDate;
  return parsed.toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

interface EventCardProps {
  event: PublicEventDto;
  className?: string;
}

export function EventCard({ event, className = '' }: EventCardProps) {
  const price = Number(event.price || 0);
  const isFree = price === 0;
  const priceLabel = isFree ? 'FREE' : formatIDR(price);
  const seatsLeft = Number(event.quota ?? 0);
  const isFull = seatsLeft <= 0;
  const isLimited = seatsLeft > 0 && seatsLeft <= 5;
  const slugOrId = encodeURIComponent(event.slug || event.id);
  const eventDetailHref = `/events/${slugOrId}`;
  const eventRegisterHref = `/events/${slugOrId}/register`;
  const summaryText = stripHtmlTags(event.description || '');

  return (
    <article
      className={`group bg-white border border-[#F2E4D6] rounded-[2px] overflow-hidden flex flex-col hover:border-[#B05A26] transition-all hover:shadow-md text-left ${className}`}
    >
      <Link href={eventDetailHref} className="block relative aspect-video w-full bg-[#F0F0F0] overflow-hidden">
        <Image
          src={event.bannerImage || '/images/events/event-workshop-alam.png'}
          alt={event.title}
          fill
          className="object-cover group-hover:scale-103 transition-transform duration-300"
          sizes="(max-width: 768px) 100vw, 384px"
        />

        <div className="absolute top-3 left-3 flex items-center gap-1.5 z-10">
          <span className="bg-[#FFF6EA] text-[#B05A26] text-[11px] font-semibold px-2.5 py-0.5 rounded-[2px] border border-[#E6D2C0]">
            {event.category || 'Workshop'}
          </span>
          {isFree ? (
            <span className="bg-[#2A6E37] text-white text-[11px] font-bold px-2 py-0.5 rounded-[2px] shadow-xs">
              FREE
            </span>
          ) : (
            <span className="bg-[#B05A26] text-white text-[11px] font-bold px-2 py-0.5 rounded-[2px] shadow-xs">
              {priceLabel}
            </span>
          )}
        </div>

        <div className="absolute top-3 right-3 z-10">
          {isFull ? (
            <span className="bg-[#F7C94B] text-[#4A2A1C] text-[11px] font-bold px-2.5 py-0.5 rounded-[2px] shadow-xs">
              Full Booked
            </span>
          ) : isLimited ? (
            <span className="bg-[#C0392B] text-white text-[11px] font-medium px-2 py-0.5 rounded-[2px]">
              {seatsLeft} seats left
            </span>
          ) : (
            <span className="bg-[#2A6E37] text-white text-[11px] font-medium px-2 py-0.5 rounded-[2px]">
              Available
            </span>
          )}
        </div>
      </Link>

      <div className="p-5 flex-1 flex flex-col justify-between">
        <Link href={eventDetailHref} className="block">
          <div className="flex items-center gap-2 text-xs text-[#7A5644] mb-2 font-medium">
            <Calendar className="w-3.5 h-3.5 text-[#B05A26] shrink-0" />
            <span>
              {formatEventDate(event.eventDate)}
              {event.timeString ? ` · ${event.timeString}` : ''}
            </span>
          </div>

          <h3 className="text-base font-semibold text-[#4A2A1C] group-hover:text-[#B05A26] transition-colors leading-snug mb-2">
            {event.title}
          </h3>

          <div className="space-y-1 text-xs text-[#7A5644] mb-3">
            <div className="flex items-start gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#7A5644] shrink-0 mt-0.5" />
              <span className="line-clamp-1">{event.location || 'BabyShalls Boutique Malang'}</span>
            </div>
            {event.ageRecommendation && (
              <div className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#7A5644] shrink-0" />
                <span>Recommended: {event.ageRecommendation}</span>
              </div>
            )}
          </div>

          {summaryText && (
            <p className="text-xs text-[#7A5644] line-clamp-2 leading-relaxed mb-4">
              {summaryText}
            </p>
          )}
        </Link>

        <div className="pt-3 border-t border-[#F2E4D6]">
          {isFull ? (
            <Link
              href={eventDetailHref}
              className="w-full py-2.5 bg-[#F2E4D6] text-[#7A5644] hover:text-[#4A2A1C] text-xs font-semibold rounded-[2px] text-center block transition-colors"
            >
              Fully Booked · View Details
            </Link>
          ) : (
            <div className="grid grid-cols-12 gap-2">
              <Link
                href={eventDetailHref}
                className="col-span-4 py-2.5 border border-[#E6D2C0] bg-white hover:border-[#B05A26] text-[#4A2A1C] text-xs font-semibold rounded-[2px] text-center transition-colors"
              >
                Details
              </Link>
              <Link
                href={eventRegisterHref}
                className="col-span-8 py-2.5 bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold rounded-[2px] transition-colors text-center shadow-xs"
              >
                {isFree ? 'Register Free' : `Register (${priceLabel})`}
              </Link>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

