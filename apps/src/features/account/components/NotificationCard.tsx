'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Check, Copy, Tag } from 'lucide-react';
import toast from 'react-hot-toast';
import type { NotificationItem } from '@/hooks/useNotifications';
import {
  formatNotificationRelativeTime,
  getNotificationCategoryMeta,
} from '@/lib/domain/notification-meta';

interface NotificationCardProps {
  item: NotificationItem;
  isMarking: boolean;
  onMarkRead: (item: NotificationItem) => Promise<void>;
}

export function NotificationCard({ item, isMarking, onMarkRead }: NotificationCardProps) {
  const router = useRouter();
  const [copiedCode, setCopiedCode] = useState(false);
  const meta = getNotificationCategoryMeta(item.category);

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      toast.success(`Voucher code ${code} copied`);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      toast.error('Unable to copy voucher code.');
    }
  };

  const handleActionClick = () => {
    if (!item.isRead) {
      void onMarkRead(item);
    }
    if (!item.ctaUrl) return;
    if (item.ctaUrl.startsWith('http://') || item.ctaUrl.startsWith('https://')) {
      window.open(item.ctaUrl, '_blank', 'noopener,noreferrer');
    } else {
      router.push(item.ctaUrl);
    }
  };

  return (
    <article
      className={`p-4 sm:p-5 transition-colors ${!item.isRead ? 'bg-[#FFF6EA]/55' : 'bg-white hover:bg-[#FFFBF5]'
        }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <span
            aria-hidden="true"
            className={`mt-1.5 w-2.5 h-2.5 rounded-full shrink-0 ${!item.isRead ? 'bg-[#B05A26]' : 'bg-[#E6D2C0]'
              }`}
          />
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${meta.badgeClass}`}>
                {item.badgeText || meta.label}
              </span>
              <span className="text-[11px] text-[#7A5644]">
                {formatNotificationRelativeTime(item.createdAt)}
              </span>
            </div>

            <h3 className="font-heading font-bold text-sm text-[#4A2A1C] leading-snug">
              {item.title}
            </h3>

            <p className="text-xs text-[#7A5644] leading-relaxed whitespace-pre-line">
              {item.message}
            </p>

            {item.highlightCode && (
              <div className="pt-1 flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#FFFBF5] border border-dashed border-[#B05A26] text-xs">
                  <Tag className="w-3.5 h-3.5 text-[#B05A26]" />
                  <span className="font-mono font-bold text-[#4A2A1C]">{item.highlightCode}</span>
                  <button
                    type="button"
                    onClick={() => void handleCopyCode(item.highlightCode!)}
                    aria-label="Copy promo code"
                    className="ml-1 text-[#B05A26] hover:text-[#8E431A] cursor-pointer"
                  >
                    {copiedCode ? (
                      <Check className="w-3.5 h-3.5 text-[#2A6E37]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-3 pl-5 flex flex-wrap items-center justify-end gap-2">
        {!item.isRead && (
          <button
            type="button"
            disabled={isMarking}
            onClick={() => void onMarkRead(item)}
            className="px-3 py-1.5 rounded-md border border-[#E6D2C0] bg-white hover:bg-[#FFFBF5] text-[11px] font-semibold text-[#7A5644] hover:text-[#4A2A1C] transition-colors cursor-pointer disabled:opacity-50"
          >
            Mark as Read
          </button>
        )}

        {item.ctaUrl && (
          <button
            type="button"
            onClick={handleActionClick}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#B05A26] hover:bg-[#8E431A] text-white text-[11px] font-semibold transition-colors cursor-pointer"
          >
            <span>{item.ctaLabel || 'View Details'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </article>
  );
}

