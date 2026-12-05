'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, CheckCheck, ChevronRight, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  type NotificationItem,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  useUnreadNotificationCount,
} from '@/hooks/useNotifications';
import {
  formatNotificationRelativeTime,
  getNotificationCategoryMeta,
} from '@/lib/domain/notification-meta';

interface NotificationBellDropdownProps {
  mounted: boolean;
  isLoggedIn: boolean;
}

export const NotificationBellDropdown: React.FC<NotificationBellDropdownProps> = ({
  mounted,
  isLoggedIn,
}) => {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  const enabled = mounted && isLoggedIn;
  const { data: unreadData } = useUnreadNotificationCount(enabled);
  const { data: feedData, isLoading: isFeedLoading } = useNotifications(enabled && isOpen, {
    category: 'ALL',
    page: 1,
    limit: 5,
  });
  const markReadMutation = useMarkNotificationRead();
  const markAllMutation = useMarkAllNotificationsRead();

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  if (!enabled) return null;

  const unreadCount = unreadData?.unreadCount ?? 0;
  const items = feedData?.items ?? [];

  const handleOpenItem = async (item: NotificationItem) => {
    setIsOpen(false);
    if (!item.isRead) {
      void markReadMutation.mutateAsync({ source: item.source, id: item.id }).catch(() => null);
    }
    if (item.ctaUrl) {
      if (item.ctaUrl.startsWith('http://') || item.ctaUrl.startsWith('https://')) {
        window.open(item.ctaUrl, '_blank', 'noopener,noreferrer');
      } else {
        router.push(item.ctaUrl);
      }
    } else {
      router.push('/account?tab=notifications');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllMutation.mutateAsync('ALL');
      toast.success('All notifications marked as read.');
    } catch {
      toast.error('Failed to mark notifications as read.');
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="Notifications"
        aria-expanded={isOpen}
        className="relative flex flex-col items-center justify-center p-1.5 sm:p-0 text-[#4A2A1C] hover:text-[#B05A26] transition-colors cursor-pointer group"
      >
        <div className="relative w-[24px] h-[24px] sm:w-[20px] sm:h-[20px] flex items-center justify-center">
          <Bell className="w-[20px] h-[20px] stroke-[2] transition-transform group-hover:scale-105" />
          {unreadCount > 0 && (
            <span
              suppressHydrationWarning
              className="absolute -top-1.5 -right-2 bg-[#B05A26] text-white text-[10px] font-bold min-w-[17px] h-[17px] px-1 rounded-full flex items-center justify-center shadow-xs"
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </div>
        <span className="hidden sm:inline text-[11px] font-semibold tracking-wider text-[#4A2A1C] group-hover:text-[#B05A26] mt-0.5">
          Updates
        </span>
      </button>

      {isOpen && (
        <div className="fixed sm:absolute right-3 sm:right-0 top-[68px] sm:top-full sm:mt-2.5 w-[calc(100vw-24px)] max-w-[360px] bg-white border border-[#E6D2C0] rounded-md shadow-xl z-50 overflow-hidden text-left">
          <div className="px-4 py-3 bg-[#FFFBF5] border-b border-[#F2E4D6] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h3 className="font-heading font-bold text-sm text-[#4A2A1C]">Notifications</h3>
              {unreadCount > 0 && (
                <span className="bg-[#FBE6D8] text-[#B05A26] text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                disabled={markAllMutation.isPending}
                onClick={() => void handleMarkAllRead()}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B05A26] hover:text-[#8E431A] cursor-pointer disabled:opacity-50"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          <div className="max-h-[340px] overflow-y-auto divide-y divide-[#F2E4D6]">
            {isFeedLoading ? (
              <div className="py-10 flex items-center justify-center gap-2 text-xs text-[#7A5644]">
                <Loader2 className="w-4 h-4 animate-spin text-[#B05A26]" />
                <span>Loading updates...</span>
              </div>
            ) : items.length === 0 ? (
              <div className="py-10 px-5 text-center space-y-1">
                <p className="font-heading font-bold text-xs text-[#4A2A1C]">
                  You&apos;re all caught up
                </p>
                <p className="text-[11px] text-[#7A5644]">
                  Order updates, promos, and workshop news will appear here.
                </p>
              </div>
            ) : (
              items.map((item) => {
                const meta = getNotificationCategoryMeta(item.category);
                return (
                  <button
                    key={`${item.source}-${item.id}`}
                    type="button"
                    onClick={() => void handleOpenItem(item)}
                    className={`w-full text-left px-4 py-3 hover:bg-[#FFFBF5] transition-colors cursor-pointer flex items-start gap-2.5 ${!item.isRead ? 'bg-[#FFF6EA]/60' : 'bg-white'
                      }`}
                  >
                    <span
                      className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${!item.isRead ? 'bg-[#B05A26]' : 'bg-transparent'
                        }`}
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                        <span className="text-[10px] text-[#7A5644]">
                          {formatNotificationRelativeTime(item.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-[#4A2A1C] line-clamp-1">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-[#7A5644] line-clamp-2 leading-relaxed">
                        {item.message}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <Link
            href="/account?tab=notifications"
            onClick={() => setIsOpen(false)}
            className="px-4 py-2.5 bg-[#FFFBF5] border-t border-[#F2E4D6] flex items-center justify-center gap-1 text-xs font-semibold text-[#B05A26] hover:text-[#8E431A] transition-colors"
          >
            <span>View All Notifications</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
};

