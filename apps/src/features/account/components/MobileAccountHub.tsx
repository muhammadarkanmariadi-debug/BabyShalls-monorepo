'use client';

import React from 'react';
import Link from 'next/link';
import {
  Bell,
  BookOpen,
  Calendar,
  ChevronRight,
  CreditCard,
  Heart,
  HelpCircle,
  Info,
  Lock,
  LogOut,
  MapPin,
  Package,
  PackageCheck,
  Star,
  Truck,
  User,
} from 'lucide-react';
import type { AccountProfile } from '@/hooks/useAccount';
import type { AccountTabKey } from './types';
import type { OrderFilterKey } from './OrdersTab';
import { MobileAccountHeader } from './MobileAccountHeader';

interface MobileAccountHubProps {
  profile: AccountProfile | undefined;
  isLoading: boolean;
  orderCounts: {
    toPay: number;
    toShip: number;
    shipping: number;
    completed: number;
    total: number;
  };
  counts: {
    unreadNotifications: number;
    tickets: number;
    requests: number;
    wishlist: number;
    addresses: number;
  };
  onSelectTab: (tab: AccountTabKey) => void;
  onSelectOrderStatus: (status: OrderFilterKey) => void;
  onLogoutClick: () => void;
}

export const MobileAccountHub: React.FC<MobileAccountHubProps> = ({
  profile,
  isLoading,
  orderCounts,
  counts,
  onSelectTab,
  onSelectOrderStatus,
  onLogoutClick,
}) => {
  const orderStatusShortcuts: Array<{
    key: OrderFilterKey;
    label: string;
    count: number;
    icon: React.ReactNode;
  }> = [
    { key: 'to_pay', label: 'To Pay', count: orderCounts.toPay, icon: <CreditCard className="w-5 h-5" /> },
    { key: 'to_ship', label: 'To Ship', count: orderCounts.toShip, icon: <PackageCheck className="w-5 h-5" /> },
    { key: 'shipping', label: 'Shipping', count: orderCounts.shipping, icon: <Truck className="w-5 h-5" /> },
    { key: 'completed', label: 'Completed', count: orderCounts.completed, icon: <Star className="w-5 h-5" /> },
  ];

  const activityRows: Array<{
    tab: AccountTabKey;
    label: string;
    rightText: string;
    icon: React.ReactNode;
    iconBgClass: string;
  }> = [
    {
      tab: 'notifications',
      label: 'Notifications',
      rightText: counts.unreadNotifications > 0 ? `${counts.unreadNotifications} Unread` : 'Up to date',
      icon: <Bell className="w-4 h-4" />,
      iconBgClass: 'bg-[#FFF1C7] text-[#8A5A00]',
    },
    {
      tab: 'tickets',
      label: 'Workshop Tickets',
      rightText: `${counts.tickets} Active`,
      icon: <Calendar className="w-4 h-4" />,
      iconBgClass: 'bg-[#DDF1E5] text-[#2A6E37]',
    },
    {
      tab: 'requests',
      label: 'Book Requests',
      rightText: `${counts.requests} Requests`,
      icon: <BookOpen className="w-4 h-4" />,
      iconBgClass: 'bg-[#FFF1C7] text-[#8A5A00]',
    },
    {
      tab: 'wishlist',
      label: 'My Wishlist',
      rightText: `${counts.wishlist} Saved`,
      icon: <Heart className="w-4 h-4" />,
      iconBgClass: 'bg-[#FDE3E8] text-[#B83246]',
    },
    {
      tab: 'addresses',
      label: 'Saved Addresses',
      rightText: `${counts.addresses} Saved`,
      icon: <MapPin className="w-4 h-4" />,
      iconBgClass: 'bg-[#FBE6D8] text-[#B05A26]',
    },
    {
      tab: 'profile',
      label: 'Personal Profile',
      rightText: 'Edit',
      icon: <User className="w-4 h-4" />,
      iconBgClass: 'bg-[#FBE6D8] text-[#B05A26]',
    },
    {
      tab: 'password',
      label: 'Change Password',
      rightText: 'Security',
      icon: <Lock className="w-4 h-4" />,
      iconBgClass: 'bg-[#E4ECFB] text-[#3F5FA0]',
    },
  ];

  return (
    <div className="lg:hidden pb-6">
      <MobileAccountHeader profile={profile} isLoading={isLoading} onSelectTab={onSelectTab} />

      <section className="bg-[#FFFFFF] border-y border-[#F2E4D6] mt-2.5">
        <div className="px-4 py-3.5 border-b border-[#F2E4D6] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-[#B05A26]" />
            <h2 className="font-heading font-bold text-sm text-[#4A2A1C]">My Orders</h2>
          </div>

          <button
            type="button"
            onClick={() => onSelectOrderStatus('all')}
            className="inline-flex items-center gap-1 text-xs text-[#7A5644] hover:text-[#B05A26] font-medium cursor-pointer"
          >
            <span>View History ({orderCounts.total})</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-4 px-2 py-4">
          {orderStatusShortcuts.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelectOrderStatus(item.key)}
              className="relative flex flex-col items-center justify-center gap-1.5 py-1.5 text-[#4A2A1C] hover:text-[#B05A26] transition-colors cursor-pointer"
            >
              <div className="relative">
                {item.icon}
                {item.count > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#B05A26] text-[#FFFFFF] text-[10px] font-bold flex items-center justify-center leading-none">
                    {item.count}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-medium text-[#7A5644] leading-tight">
                {item.label}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="bg-[#FFFFFF] border-y border-[#F2E4D6] mt-2.5 divide-y divide-[#F2E4D6]">
        {activityRows.map((row) => (
          <button
            key={row.tab}
            type="button"
            onClick={() => onSelectTab(row.tab)}
            className="w-full px-4 py-3.5 min-h-[48px] flex items-center justify-between gap-3 text-left hover:bg-[#FFFBF5] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${row.iconBgClass}`}>
                {row.icon}
              </span>
              <span className="text-xs font-semibold text-[#4A2A1C] truncate">{row.label}</span>
            </span>

            <span className="flex items-center gap-1 text-xs text-[#7A5644] shrink-0">
              <span>{row.rightText}</span>
              <ChevronRight className="w-4 h-4 text-[#C9B3A5]" />
            </span>
          </button>
        ))}
      </section>

      <section className="bg-[#FFFFFF] border-y border-[#F2E4D6] mt-2.5 divide-y divide-[#F2E4D6]">
        <Link
          href="/about"
          className="w-full px-4 py-3.5 min-h-[48px] flex items-center justify-between gap-3 hover:bg-[#FFFBF5] transition-colors"
        >
          <span className="flex items-center gap-3">
            <span className="w-7 h-7 rounded-full bg-[#FFF6EA] text-[#B05A26] flex items-center justify-center shrink-0">
              <Info className="w-4 h-4" />
            </span>
            <span className="text-xs font-semibold text-[#4A2A1C]">About BabyShalls</span>
          </span>
          <ChevronRight className="w-4 h-4 text-[#C9B3A5]" />
        </Link>

        <Link
          href="/faq"
          className="w-full px-4 py-3.5 min-h-[48px] flex items-center justify-between gap-3 hover:bg-[#FFFBF5] transition-colors"
        >
          <span className="flex items-center gap-3">
            <span className="w-7 h-7 rounded-full bg-[#FFF6EA] text-[#B05A26] flex items-center justify-center shrink-0">
              <HelpCircle className="w-4 h-4" />
            </span>
            <span className="text-xs font-semibold text-[#4A2A1C]">Help Center (FAQ)</span>
          </span>
          <ChevronRight className="w-4 h-4 text-[#C9B3A5]" />
        </Link>

        <button
          type="button"
          onClick={onLogoutClick}
          className="w-full px-4 py-3.5 min-h-[48px] flex items-center justify-between gap-3 text-left hover:bg-[#FDF0ED] transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-3">
            <span className="w-7 h-7 rounded-full bg-[#FDF0ED] text-[#C0392B] flex items-center justify-center shrink-0">
              <LogOut className="w-4 h-4" />
            </span>
            <span className="text-xs font-semibold text-[#C0392B]">Sign Out</span>
          </span>
          <ChevronRight className="w-4 h-4 text-[#C9B3A5]" />
        </button>
      </section>
    </div>
  );
};
