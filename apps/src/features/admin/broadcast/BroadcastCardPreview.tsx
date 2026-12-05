'use client';

import React from 'react';
import { ArrowRight, Bell, Tag } from 'lucide-react';
import type { AdminBroadcastCategory } from '@/hooks/useAdminBroadcasts';
import { getNotificationCategoryMeta } from '@/lib/domain/notification-meta';

interface BroadcastCardPreviewProps {
  category: AdminBroadcastCategory;
  title: string;
  body: string;
  highlightCode?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  audienceLabel: string;
}

export function BroadcastCardPreview({
  category,
  title,
  body,
  highlightCode,
  ctaLabel,
  ctaUrl,
  audienceLabel,
}: BroadcastCardPreviewProps) {
  const meta = getNotificationCategoryMeta(category);

  return (
    <div className="bg-[#FFF6EA] p-4 sm:p-6 rounded-md border border-[#E6D2C0] space-y-3">
      <div className="flex items-center justify-between text-[11px] text-[#7A5644]">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#4A2A1C]">
          <Bell className="w-3.5 h-3.5 text-[#B05A26]" />
          <span>Customer Dashboard Card Preview</span>
        </span>
        <span className="px-2 py-0.5 rounded bg-white border border-[#E6D2C0] font-medium">
          Audience: {audienceLabel}
        </span>
      </div>

      <div className="bg-[#FFF6EA]/60 border border-[#F2E4D6] rounded-md p-4 sm:p-5 bg-white shadow-xs space-y-3">
        <div className="flex items-start gap-2.5">
          <span className="mt-1.5 w-2.5 h-2.5 rounded-full bg-[#B05A26] shrink-0" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center gap-2">
              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${meta.badgeClass}`}>
                {meta.label}
              </span>
              <span className="text-[11px] text-[#7A5644]">Just now</span>
            </div>

            <h4 className="font-heading font-bold text-sm text-[#4A2A1C]">
              {title.trim() || 'Notification title will appear here'}
            </h4>

            <p className="text-xs text-[#7A5644] leading-relaxed whitespace-pre-line">
              {body.trim() || 'Your notification message will appear here for customers.'}
            </p>

            {highlightCode?.trim() && (
              <div className="pt-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#FFFBF5] border border-dashed border-[#B05A26] text-xs font-mono font-bold text-[#4A2A1C]">
                  <Tag className="w-3.5 h-3.5 text-[#B05A26]" />
                  <span>{highlightCode.trim().toUpperCase()}</span>
                </span>
              </div>
            )}
          </div>
        </div>

        {ctaUrl?.trim() && (
          <div className="flex justify-end pt-1">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#B05A26] text-white text-[11px] font-semibold">
              <span>{ctaLabel?.trim() || 'View Details'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

