'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Share2,
  Check,
  ChevronDown,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { TombolKembali } from '@/components/common/TombolKembali';
import { usePublicEvent } from '@/hooks/useEvents';
import { PublicEventDto } from '@/lib/event-types';
import { formatIDR } from '@/lib/utils';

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

  const eventData = {
    id: resolvedEvent.slug || resolvedEvent.id,
    title: resolvedEvent.title,
    category: resolvedEvent.category || 'Workshop',
    age: resolvedEvent.ageRecommendation || 'All Ages',
    date: formattedDate,
    time: resolvedEvent.timeString || '',
    location: resolvedEvent.location || 'BabyShalls Boutique, Citraland Puncak Tidar Malang',
    companion: resolvedEvent.speaker || 'BabyShalls Facilitator Team',
    description: resolvedEvent.description || '',
    image: resolvedEvent.bannerImage || '/images/events/event-workshop-alam.png',
    price,
    priceLabel: price === 0 ? 'FREE' : formatIDR(price),
    isFree: price === 0,
    quotaTotal,
    seatsLeft,
    quotaFilled,
  };

  const isFree = eventData.isFree || eventData.price === 0;
  const totalPrice = childrenCount * eventData.price;
  const quotaPercent = Math.min(
    100,
    Math.round((eventData.quotaFilled / eventData.quotaTotal) * 100)
  );

  const handleShare = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2500);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans">
      {/* Top Header / Breadcrumbs & Navigation */}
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
              {eventData.title}
            </li>
          </ol>
        </nav>
        <TombolKembali fallbackUrl="/events" label="Back to Events List" className="!px-0 !pt-0 !pb-1" />
      </div>

      <div className="flex-1">
        {/* Hero Section */}
        <section className="pt-1 pb-6">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
            <div className="relative w-full h-[260px] sm:h-[340px] md:h-[400px] bg-[#F2E4D6] rounded-[2px] overflow-hidden shadow-xs">
              <Image
                src={eventData.image}
                alt={eventData.title}
                fill
                priority
                className="object-cover"
                sizes="(max-width: 1200px) 100vw, 1200px"
              />
            </div>
          </div>
        </section>

        {/* Content Section */}
        <section className="pb-20">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
            <div className="flex flex-col lg:flex-row items-start gap-12">
              <div className="flex-1 w-full space-y-7">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="bg-[#FFF6EA] text-[#B05A26] border border-[#E6D2C0] text-[13px] font-medium px-2.5 py-1 rounded-[2px]">
                    {eventData.category}
                  </span>
                  <span className="bg-[#DDF1E5] text-[#2A6E37] text-[13px] font-medium px-2.5 py-1 rounded-[2px]">
                    {eventData.age}
                  </span>
                  {isFree ? (
                    <span className="bg-[#2A6E37] text-white text-[13px] font-semibold px-2.5 py-1 rounded-[2px] shadow-xs">
                      FREE (Complimentary)
                    </span>
                  ) : (
                    <span className="bg-[#B05A26] text-white text-[13px] font-semibold px-2.5 py-1 rounded-[2px] shadow-xs">
                      Paid Workshop ({eventData.priceLabel})
                    </span>
                  )}
                </div>

                <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-medium text-[#4A2A1C] leading-[1.25] tracking-tight">
                  {eventData.title}
                </h1>

                <div className="bg-[#FFFBF5] border border-[#E6D2C0] rounded-[2px] p-6 space-y-3.5">
                  <div className="flex items-center gap-2.5 text-base text-[#7A5644]">
                    <Calendar className="w-5 h-5 text-[#B05A26] shrink-0" />
                    <span>{eventData.date}</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-base text-[#7A5644]">
                    <Clock className="w-5 h-5 text-[#B05A26] shrink-0" />
                    <span>{eventData.time}</span>
                  </div>
                  <div className="flex items-start gap-2.5 text-base text-[#7A5644]">
                    <MapPin className="w-5 h-5 text-[#B05A26] shrink-0 mt-0.5" />
                    <span>{eventData.location}</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-base text-[#7A5644]">
                    <Users className="w-5 h-5 text-[#B05A26] shrink-0" />
                    <span>{eventData.companion}</span>
                  </div>
                </div>

                <div className="space-y-3">
                  <h2 className="text-2xl font-medium text-[#4A2A1C]">
                    About This Event
                  </h2>
                  <p className="text-base text-[#7A5644] leading-relaxed whitespace-pre-line">
                    {eventData.description}
                  </p>
                </div>

                <div className="space-y-3">
                  <h2 className="text-2xl font-medium text-[#4A2A1C]">
                    Boutique Location
                  </h2>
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

              {/* Sticky Registration Sidebar */}
              <div className="w-full lg:w-[384px] shrink-0 lg:sticky lg:top-24">
                <div className="bg-white border border-[#E6D2C0] rounded-[2px] p-7 shadow-[0px_2px_8px_rgba(74,42,28,0.06),0px_8px_24px_rgba(74,42,28,0.06)] space-y-4">
                  <div className="flex items-baseline gap-2 pb-2">
                    {isFree ? (
                      <>
                        <span className="text-[32px] font-bold text-[#2A6E37] leading-none">
                          FREE
                        </span>
                        <span className="text-sm text-[#7A5644]">
                          (Complimentary / child)
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-[32px] font-medium text-[#4A2A1C] leading-none">
                          {eventData.priceLabel}
                        </span>
                        <span className="text-base text-[#7A5644]">
                          / child
                        </span>
                      </>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="font-medium text-[#4A2A1C]">Participant Quota</span>
                      <span className="text-[#7A5644]">
                        {eventData.quotaFilled} / {eventData.quotaTotal} booked
                      </span>
                    </div>
                    <div className="w-full h-2 bg-[#F2E4D6] rounded-[2px] overflow-hidden">
                      <div
                        className={`h-full rounded-[2px] transition-all duration-300 ${eventData.seatsLeft <= 0
                            ? 'bg-gray-400'
                            : isFree
                              ? 'bg-[#2A6E37]'
                              : 'bg-[#8A5A00]'
                          }`}
                        style={{ width: `${quotaPercent}%` }}
                      />
                    </div>
                    {eventData.seatsLeft > 0 && eventData.seatsLeft <= 5 && (
                      <span className="text-[11px] font-medium text-[#C0392B] block">
                        Only {eventData.seatsLeft} seats remaining!
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <label className="block text-[13px] font-medium text-[#4A2A1C]">
                      Number of children attending
                    </label>
                    <div className="relative">
                      <select
                        value={childrenCount}
                        onChange={(e) => setChildrenCount(Number(e.target.value))}
                        disabled={eventData.seatsLeft <= 0}
                        className="w-full appearance-none px-4 py-2.5 bg-white border border-[#E6D2C0] rounded-[2px] text-base text-[#4A2A1C] focus:outline-hidden focus:border-[#B05A26] cursor-pointer disabled:bg-gray-100 disabled:cursor-not-allowed"
                      >
                        <option value={1}>1 child</option>
                        <option value={2}>2 children</option>
                        <option value={3}>3 children</option>
                        <option value={4}>4 children</option>
                      </select>
                      <ChevronDown className="w-4 h-4 text-[#7A5644] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[#F2E4D6]">
                    <span className="text-base text-[#7A5644]">Total Fee</span>
                    <span className="text-lg font-bold text-[#4A2A1C]">
                      {isFree ? (
                        <span className="text-[#2A6E37]">FREE (Rp0)</span>
                      ) : (
                        `Rp${totalPrice.toLocaleString('id-ID')}`
                      )}
                    </span>
                  </div>

                  {eventData.seatsLeft <= 0 ? (
                    <button
                      type="button"
                      disabled
                      className="w-full py-3.5 bg-gray-200 text-gray-500 font-medium text-base rounded-[2px] text-center cursor-not-allowed"
                    >
                      Fully Booked
                    </button>
                  ) : (
                    <Link
                      href={`/events/${eventData.id}/register`}
                      className="w-full py-3.5 bg-[#B05A26] hover:bg-[#8E431A] text-white font-medium text-base rounded-[2px] text-center transition-colors flex items-center justify-center gap-2 shadow-xs"
                    >
                      {isFree ? 'Register for Free Workshop' : 'Register Now'}
                    </Link>
                  )}

                  <p className="text-[13px] text-[#7A5644] leading-relaxed">
                    QR tickets are delivered to your email and accessible in Account → Event Tickets.
                  </p>

                  <div className="pt-2 border-t border-[#F2E4D6]">
                    <button
                      type="button"
                      onClick={handleShare}
                      className="w-full py-2 flex items-center justify-center gap-2 text-sm font-medium text-[#B05A26] hover:text-[#8E431A] transition-colors cursor-pointer"
                    >
                      {copiedShare ? (
                        <>
                          <Check className="w-4 h-4 text-[#2A6E37]" />
                          <span className="text-[#2A6E37]">Link Copied!</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="w-4 h-4" />
                          <span>Share Event</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

