'use client';

import React from 'react';
import Link from 'next/link';
import { Edit2, ExternalLink, Trash2, Users } from 'lucide-react';
import type { AdminEventDto } from '@/hooks/useAdminEvents';
import { isEventEnded } from '@/lib/event-status';
import { formatIDR } from '@/lib/utils';

interface WorkshopsViewProps {
  events: AdminEventDto[];
  onDelete: (event: AdminEventDto) => void;
}

export function WorkshopsListTable({ events, onDelete }: WorkshopsViewProps) {
  return (
    <div className="overflow-x-auto rounded-md border border-[#E6D2C0]">
      <table className="w-full text-left text-xs">
        <thead className="bg-[#FFFBF5] text-[#4A2A1C] font-semibold border-b border-[#E6D2C0]">
          <tr>
            <th className="py-3 px-3.5">Workshop</th>
            <th className="py-3 px-3.5">Schedule &amp; Venue</th>
            <th className="py-3 px-3.5">Ticket Fee</th>
            <th className="py-3 px-3.5">Quota &amp; Attendees</th>
            <th className="py-3 px-3.5">Status</th>
            <th className="py-3 px-3.5 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F2E4D6]">
          {events.map((ev) => {
            const publicHref = `/events/${encodeURIComponent(ev.slug || ev.id)}`;
            const ended = isEventEnded(ev.eventDate);
            return (
              <tr key={ev.id} className="hover:bg-[#FFFBF5] transition-colors">
                <td className="py-3 px-3.5">
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={ev.bannerImage || '/images/event-craft.jpg'}
                      alt={ev.title}
                      className="w-16 h-10 rounded-md object-cover border border-[#E6D2C0] shrink-0 bg-[#FFFBF5]"
                    />
                    <div>
                      <div className="font-bold text-[#4A2A1C] line-clamp-1">{ev.title}</div>
                      <div className="text-[11px] text-[#7A5644] mt-0.5">{ev.category}</div>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-3.5 text-[#7A5644]">
                  <div className="font-medium text-[#4A2A1C]">
                    {new Date(ev.eventDate).toLocaleDateString('en-US', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}{' '}
                    · {ev.timeString}
                  </div>
                  <div className="text-[11px] truncate max-w-[240px]">{ev.location}</div>
                </td>
                <td className="py-3 px-3.5">
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${ev.price > 0
                        ? 'bg-[#FFF1C7] text-[#8A5A00] border border-[#F7C94B]'
                        : 'bg-[#DDF1E5] text-[#2A6E37] border border-[#82BC85]'
                      }`}
                  >
                    {ev.price > 0 ? formatIDR(ev.price) : 'FREE'}
                  </span>
                </td>
                <td className="py-3 px-3.5 tabular-nums text-[#7A5644]">
                  <span className="font-bold text-[#3F5FA0]">{ev.registrationsCount ?? 0}</span> /{' '}
                  <span className="font-semibold text-[#4A2A1C]">{ev.quota} seats</span>
                </td>
                <td className="py-3 px-3.5">
                  {ev.isDraft ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#FDF0ED] border border-[#F5C2B8] text-[10px] font-bold text-[#C0392B]">
                      Draft
                    </span>
                  ) : ended ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#E4ECFB] border border-[#92B2F3] text-[10px] font-bold text-[#3F5FA0]">
                      Completed
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#DDF1E5] border border-[#82BC85] text-[10px] font-bold text-[#2A6E37]">
                      Published
                    </span>
                  )}
                </td>
                <td className="py-3 px-3.5 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <Link
                      href={`/admin/events/${ev.id}/attendees`}
                      className="px-2.5 py-1.5 rounded-md bg-[#DDF6F9] border border-[#8DDBE6] text-[#1F6B76] text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-[#E4ECFB] transition-colors"
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>Attendees ({ev.registrationsCount ?? 0})</span>
                    </Link>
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
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

