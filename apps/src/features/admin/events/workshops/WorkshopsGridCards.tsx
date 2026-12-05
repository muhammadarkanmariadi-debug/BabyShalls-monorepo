'use client';

import React from 'react';
import Link from 'next/link';
import { Calendar, Edit2, ExternalLink, MapPin, Trash2, Users } from 'lucide-react';
import type { AdminEventDto } from '@/hooks/useAdminEvents';
import { isEventEnded } from '@/lib/event-status';
import { formatIDR } from '@/lib/utils';

interface WorkshopsGridCardsProps {
  events: AdminEventDto[];
  onDelete: (event: AdminEventDto) => void;
}

export function WorkshopsGridCards({ events, onDelete }: WorkshopsGridCardsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {events.map((ev) => {
        const publicHref = `/events/${encodeURIComponent(ev.slug || ev.id)}`;
        const ended = isEventEnded(ev.eventDate);
        return (
          <div
            key={ev.id}
            className="border border-[#E6D2C0] hover:border-[#B05A26] rounded-md overflow-hidden flex flex-col justify-between bg-white shadow-xs transition-colors"
          >
            <div>
              <div className="relative aspect-video bg-[#FFFBF5] border-b border-[#F2E4D6] overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={ev.bannerImage || '/images/event-craft.jpg'}
                  alt={ev.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-md bg-[#FFF6EA] text-[#B05A26] border border-[#E6D2C0] text-[10px] font-bold">
                    {ev.category}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${ev.price > 0
                        ? 'bg-[#FFF1C7] text-[#8A5A00] border border-[#F7C94B]'
                        : 'bg-[#DDF1E5] text-[#2A6E37] border border-[#82BC85]'
                      }`}
                  >
                    {ev.price > 0 ? formatIDR(ev.price) : 'FREE'}
                  </span>
                </div>
                <span
                  className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${ev.isDraft
                      ? 'bg-[#FDF0ED] border border-[#F5C2B8] text-[#C0392B]'
                      : ended
                        ? 'bg-[#E4ECFB] border border-[#92B2F3] text-[#3F5FA0]'
                        : 'bg-[#DDF1E5] border border-[#82BC85] text-[#2A6E37]'
                    }`}
                >
                  {ev.isDraft ? 'Draft' : ended ? 'Completed' : 'Published'}
                </span>
              </div>

              <div className="p-4 space-y-2">
                <h3 className="font-heading text-sm font-bold text-[#4A2A1C] line-clamp-2 leading-snug">
                  {ev.title}
                </h3>
                <div className="text-[11px] text-[#7A5644] flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#B05A26] shrink-0" />
                  <span className="truncate">
                    {new Date(ev.eventDate).toLocaleDateString('en-US', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}{' '}
                    · {ev.timeString}
                  </span>
                </div>
                <div className="text-[11px] text-[#7A5644] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#7A5644] shrink-0" />
                  <span className="truncate">{ev.location}</span>
                </div>
                <div className="text-[11px] text-[#7A5644] pt-0.5">
                  Quota: <strong className="text-[#4A2A1C]">{ev.quota}</strong> · Registered:{' '}
                  <strong className="text-[#3F5FA0]">{ev.registrationsCount ?? 0}</strong>
                </div>
              </div>
            </div>

            <div className="px-4 py-3 border-t border-[#F2E4D6] bg-[#FFFBF5] flex items-center justify-between gap-2 text-xs">
              <Link
                href={`/admin/events/${ev.id}/attendees`}
                className="px-2.5 py-1.5 rounded-md bg-[#DDF6F9] border border-[#8DDBE6] text-[#1F6B76] text-[11px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#E4ECFB] transition-colors"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Attendees ({ev.registrationsCount ?? 0})</span>
              </Link>

              <div className="flex items-center gap-1.5">
                <Link
                  href={publicHref}
                  target="_blank"
                  className="p-1.5 rounded-md border border-[#E6D2C0] bg-white text-[#7A5644] hover:border-[#B05A26] hover:text-[#B05A26] transition-colors"
                  title="View Public Event Page"
                  aria-label={`View public page for ${ev.title}`}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
                <Link
                  href={`/admin/events/${ev.id}/edit`}
                  className="p-1.5 rounded-md border border-[#92B2F3] bg-white text-[#3F5FA0] hover:bg-[#E4ECFB] transition-colors"
                  title="Edit Workshop"
                  aria-label={`Edit ${ev.title}`}
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => onDelete(ev)}
                  className="p-1.5 rounded-md border border-[#FBA6B2] bg-white text-[#C0392B] hover:bg-[#FDF0ED] transition-colors cursor-pointer"
                  title="Delete Workshop"
                  aria-label={`Delete ${ev.title}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

