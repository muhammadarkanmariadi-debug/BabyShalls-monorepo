import type { NotificationCategory } from '@/services/notifications.service';

export interface NotificationCategoryMeta {
  label: string;
  badgeClass: string;
}

export function getNotificationCategoryMeta(
  category: NotificationCategory | string
): NotificationCategoryMeta {
  switch (category) {
    case 'ORDER':
      return {
        label: 'Order Update',
        badgeClass: 'bg-[#E4ECFB] text-[#3F5FA0] border border-[#92B2F3]',
      };
    case 'PROMO':
      return {
        label: 'Promo',
        badgeClass: 'bg-[#FFF1C7] text-[#8A5A00] border border-[#F7C94B]',
      };
    case 'EVENT':
      return {
        label: 'Workshop',
        badgeClass: 'bg-[#F3E6F2] text-[#7E4A84] border border-[#BA7EB8]',
      };
    case 'SYSTEM':
      return {
        label: 'System',
        badgeClass: 'bg-[#DDF6F9] text-[#1F6B76] border border-[#8DDBE6]',
      };
    default:
      return {
        label: 'Store Info',
        badgeClass: 'bg-[#DDF6F9] text-[#1F6B76] border border-[#8DDBE6]',
      };
  }
}

export function formatNotificationRelativeTime(iso: string): string {
  const date = new Date(iso);
  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return 'Just now';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

