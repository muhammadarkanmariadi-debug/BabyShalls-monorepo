'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Settings,
  ShoppingCart,
  ChevronRight,
  Package,
  CreditCard,
  PackageCheck,
  Truck,
  Star,
  Calendar,
  BookOpen,
  Heart,
  MapPin,
  User,
  Lock,
  HelpCircle,
  Info,
  LogOut,
  ShieldCheck,
  Pencil,
} from 'lucide-react';
import type { AccountProfile } from '@/hooks/useAccount';
import { useCart } from '@/context/CartContext';
import type { AccountTabKey } from './types';
import type { OrderFilterKey } from './OrdersTab';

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
  const { totalItemsCount } = useCart();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const displayName = profile?.name?.trim() || 'BabyShalls Member';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

  const memberSince = profile?.createdAt
    ? new Date(profile.createdAt).getFullYear()
    : null;

  const showProfilePrompt =
    !isLoading && Boolean(profile) && (!profile?.phone || !profile?.childName);

  const orderStatusShortcuts: Array<{
    key: OrderFilterKey;
    label: string;
    count: number;
    icon: React.ReactNode;
  }> = [
    {
      key: 'to_pay',
      label: 'To Pay',
      count: orderCounts.toPay,
      icon: <CreditCard className="w-5 h-5" />,
    },
    {
      key: 'to_ship',
      label: 'To Ship',
      count: orderCounts.toShip,
      icon: <PackageCheck className="w-5 h-5" />,
    },
    {
      key: 'shipping',
      label: 'Shipping',
      count: orderCounts.shipping,
      icon: <Truck className="w-5 h-5" />,
    },
    {
      key: 'completed',
      label: 'Completed',
      count: orderCounts.completed,
      icon: <Star className="w-5 h-5" />,
    },
  ];

  const activityRows: Array<{
    tab: AccountTabKey;
    label: string;
    rightText: string;
    icon: React.ReactNode;
    iconBgClass: string;
  }> = [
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
      {/* 1. Shopee Mobile Terracotta Profile Header */}
      <section className="bg-[#B05A26] text-[#FFFFFF] px-4 pt-4 pb-6">
        <div className="flex items-center justify-between gap-3 mb-5">
          <span className="text-xs font-semibold tracking-wide text-[#FBE6D8] uppercase">
            BabyShalls Account
          </span>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onSelectTab('profile')}
              aria-label="Account settings"
              className="p-2 rounded-full hover:bg-white/15 transition-colors cursor-pointer"
            >
              <Settings className="w-5 h-5" />
            </button>

            <Link
              href="/cart"
              aria-label="Shopping bag"
              className="relative p-2 rounded-full hover:bg-white/15 transition-colors"
            >
              <ShoppingCart className="w-5 h-5" />
              {mounted && totalItemsCount > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#FFFFFF] text-[#B05A26] text-[10px] font-bold flex items-center justify-center">
                  {totalItemsCount}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* User Identity Strip */}
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-full bg-[#FFF6EA] text-[#B05A26] border-2 border-[#FBE6D8] font-heading font-bold text-lg flex items-center justify-center shrink-0 overflow-hidden">
            {profile?.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.avatarUrl}
                alt={displayName}
                className="w-full h-full object-cover"
              />
            ) : (
              initials || 'B'
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="font-heading font-bold text-lg text-[#FFFFFF] truncate">
              {displayName}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 text-[#FFFFFF] font-medium">
                <ShieldCheck className="w-3 h-3" />
                <span>Verified Member</span>
              </span>
              {memberSince && (
                <span className="text-[#FBE6D8]">Since {memberSince}</span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Conditional Profile Completion Strip */}
      {showProfilePrompt && (
        <div className="bg-[#FFFFFF] border-b border-[#F2E4D6] px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0 text-xs text-[#7A5644]">
            <Pencil className="w-4 h-4 text-[#B05A26] shrink-0" />
            <span className="truncate">
              Add WhatsApp &amp; your little one&apos;s age for tailored picks
            </span>
          </div>
          <button
            type="button"
            onClick={() => onSelectTab('profile')}
            className="text-xs font-semibold text-[#B05A26] hover:text-[#8E431A] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Complete Now
          </button>
        </div>
      )}

      {/* 3. Shopee-Style "My Orders" 4-Icon Quick Status Card */}
      <section className="bg-[#FFFFFF] border-y border-[#F2E4D6] mt-2.5">
        <div className="px-4 py-3.5 border-b border-[#F2E4D6] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-[#B05A26]" />
            <h2 className="font-heading font-bold text-sm text-[#4A2A1C]">
              My Orders
            </h2>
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

      {/* 4. My Activities & Account Menu List */}
      <section className="bg-[#FFFFFF] border-y border-[#F2E4D6] mt-2.5 divide-y divide-[#F2E4D6]">
        {activityRows.map((row) => (
          <button
            key={row.tab}
            type="button"
            onClick={() => onSelectTab(row.tab)}
            className="w-full px-4 py-3.5 min-h-[48px] flex items-center justify-between gap-3 text-left hover:bg-[#FFFBF5] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${row.iconBgClass}`}
              >
                {row.icon}
              </span>
              <span className="text-xs font-semibold text-[#4A2A1C] truncate">
                {row.label}
              </span>
            </span>

            <span className="flex items-center gap-1 text-xs text-[#7A5644] shrink-0">
              <span>{row.rightText}</span>
              <ChevronRight className="w-4 h-4 text-[#C9B3A5]" />
            </span>
          </button>
        ))}
      </section>

      {/* 5. Boutique Info & Sign Out */}
      <section className="bg-[#FFFFFF] border-y border-[#F2E4D6] mt-2.5 divide-y divide-[#F2E4D6]">
        <Link
          href="/about"
          className="w-full px-4 py-3.5 min-h-[48px] flex items-center justify-between gap-3 hover:bg-[#FFFBF5] transition-colors"
        >
          <span className="flex items-center gap-3">
            <span className="w-7 h-7 rounded-full bg-[#FFF6EA] text-[#B05A26] flex items-center justify-center shrink-0">
              <Info className="w-4 h-4" />
            </span>
            <span className="text-xs font-semibold text-[#4A2A1C]">
              About BabyShalls
            </span>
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
            <span className="text-xs font-semibold text-[#4A2A1C]">
              Help Center (FAQ)
            </span>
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
            <span className="text-xs font-semibold text-[#C0392B]">
              Sign Out
            </span>
          </span>
          <ChevronRight className="w-4 h-4 text-[#C9B3A5]" />
        </button>
      </section>
    </div>
  );
};

