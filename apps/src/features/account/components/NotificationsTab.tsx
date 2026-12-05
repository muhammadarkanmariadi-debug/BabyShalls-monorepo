'use client';

import React, { useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  type NotificationCategory,
  type NotificationItem,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from '@/hooks/useNotifications';
import { QueryStateBoundary } from '@/components/ui/QueryStateBoundary';
import { NotificationCard } from './NotificationCard';

type CategoryFilterKey = 'ALL' | 'ORDER' | 'PROMO' | 'EVENT' | 'INFO';

const CATEGORY_TABS: Array<{ key: CategoryFilterKey; label: string }> = [
  { key: 'ALL', label: 'All' },
  { key: 'ORDER', label: 'Orders' },
  { key: 'PROMO', label: 'Promos' },
  { key: 'EVENT', label: 'Events' },
  { key: 'INFO', label: 'Updates' },
];

export function NotificationsTab() {
  const [category, setCategory] = useState<CategoryFilterKey>('ALL');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, error, refetch } = useNotifications(true, {
    category,
    unreadOnly,
    page,
    limit: 12,
  });

  const markReadMutation = useMarkNotificationRead();
  const markAllMutation = useMarkAllNotificationsRead();

  const items = data?.items ?? [];
  const unreadCount = data?.unreadCount ?? 0;
  const counts = data?.categoryCounts;
  const pagination = data?.pagination;

  const getTabUnreadCount = (key: CategoryFilterKey): number => {
    if (!counts) return 0;
    if (key === 'INFO') return (counts.INFO ?? 0) + (counts.SYSTEM ?? 0);
    return counts[key] ?? 0;
  };

  const handleMarkOneRead = async (item: NotificationItem) => {
    try {
      await markReadMutation.mutateAsync({ source: item.source, id: item.id });
    } catch {
      toast.error('Failed to mark notification as read.');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const targetCategory: 'ALL' | NotificationCategory =
        category === 'ALL' ? 'ALL' : (category as NotificationCategory);
      await markAllMutation.mutateAsync(targetCategory);
      toast.success('Notifications marked as read.');
    } catch {
      toast.error('Failed to update notifications.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-[#F2E4D6] rounded-md shadow-xs overflow-hidden">
        <div className="px-4 py-3.5 sm:px-5 border-b border-[#F2E4D6] bg-[#FFFBF5] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#B05A26]" />
            <div>
              <h2 className="font-heading font-bold text-sm text-[#4A2A1C]">
                Notification Center
              </h2>
              <p className="text-[11px] text-[#7A5644]">
                Order updates, curated book promos, and Malang workshop invitations.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#E6D2C0] bg-white text-xs text-[#4A2A1C] cursor-pointer">
              <input
                type="checkbox"
                checked={unreadOnly}
                onChange={(e) => {
                  setUnreadOnly(e.target.checked);
                  setPage(1);
                }}
                className="accent-[#B05A26]"
              />
              <span>Unread only</span>
            </label>

            {unreadCount > 0 && (
              <button
                type="button"
                disabled={markAllMutation.isPending}
                onClick={() => void handleMarkAllRead()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#B05A26] text-[#B05A26] hover:bg-[#FFF6EA] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark All as Read</span>
              </button>
            )}
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Notification categories"
          className="flex items-center overflow-x-auto scrollbar-none border-b border-[#F2E4D6]"
        >
          {CATEGORY_TABS.map((tab) => {
            const isActive = category === tab.key;
            const tabUnread = getTabUnreadCount(tab.key);
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setCategory(tab.key);
                  setPage(1);
                }}
                className={`flex-1 min-w-[90px] px-4 py-3 text-xs whitespace-nowrap transition-colors cursor-pointer flex items-center justify-center gap-1.5 border-b-2 ${isActive
                    ? 'border-[#B05A26] text-[#B05A26] font-bold bg-[#FFFBF5]'
                    : 'border-transparent text-[#7A5644] hover:text-[#B05A26] font-medium'
                  }`}
              >
                <span>{tab.label}</span>
                {tabUnread > 0 && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full leading-none ${isActive
                        ? 'bg-[#B05A26] text-white font-bold'
                        : 'bg-[#F2E4D6] text-[#7A5644] font-semibold'
                      }`}
                  >
                    {tabUnread}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <QueryStateBoundary
          isLoading={isLoading}
          isError={isError}
          error={error}
          onRetry={() => void refetch()}
          loadingLabel="Loading your notifications..."
          empty={items.length === 0}
          emptyTitle={unreadOnly ? 'No Unread Notifications' : 'No Notifications Yet'}
          emptyDescription={
            unreadOnly
              ? 'You have read all updates in this category.'
              : 'Updates about your orders, store promos, and workshops will appear here.'
          }
          emptyAction={
            unreadOnly ? (
              <button
                type="button"
                onClick={() => {
                  setUnreadOnly(false);
                  setPage(1);
                }}
                className="px-4 py-2 rounded-md border border-[#B05A26] text-[#B05A26] hover:bg-[#FFF6EA] text-xs font-semibold cursor-pointer"
              >
                Show All Notifications
              </button>
            ) : undefined
          }
        >
          <div className="divide-y divide-[#F2E4D6]">
            {items.map((item) => (
              <NotificationCard
                key={`${item.source}-${item.id}`}
                item={item}
                isMarking={markReadMutation.isPending}
                onMarkRead={handleMarkOneRead}
              />
            ))}
          </div>
        </QueryStateBoundary>
      </div>

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-[#7A5644] px-1">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.totalItems} total)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-md border border-[#E6D2C0] bg-white hover:bg-[#FFFBF5] text-[#4A2A1C] font-semibold disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              className="px-3 py-1.5 rounded-md border border-[#E6D2C0] bg-white hover:bg-[#FFFBF5] text-[#4A2A1C] font-semibold disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

