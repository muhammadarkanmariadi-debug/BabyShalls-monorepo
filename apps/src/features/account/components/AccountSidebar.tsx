'use client';

import React from 'react';
import {
  User,
  Package,
  Calendar,
  BookOpen,
  Heart,
  LogOut,
  Pencil,
} from 'lucide-react';
import type { AccountProfile } from '@/hooks/useAccount';
import type { AccountTabKey } from './types';

export interface AccountSidebarCounts {
  pendingOrders: number;
  totalOrders: number;
  tickets: number;
  requests: number;
  wishlist: number;
}

interface AccountSidebarProps {
  activeTab: AccountTabKey;
  onSelectTab: (tab: AccountTabKey) => void;
  profile: AccountProfile | undefined;
  counts: AccountSidebarCounts;
  onLogoutClick: () => void;
}

export const AccountSidebar: React.FC<AccountSidebarProps> = ({
  activeTab,
  onSelectTab,
  profile,
  counts,
  onLogoutClick,
}) => {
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

  const isAccountGroupActive =
    activeTab === 'profile' || activeTab === 'addresses' || activeTab === 'password';

  return (
    <aside className="hidden lg:block w-[250px] shrink-0 sticky top-24">
        <div className="bg-white border border-[#F2E4D6] rounded-md shadow-xs overflow-hidden">
          {/* Top User Strip */}
          <div className="p-5 border-b border-[#F2E4D6] bg-[#FFFBF5]">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-full bg-[#FBE6D8] border border-[#E6D2C0] text-[#B05A26] font-heading font-bold text-base flex items-center justify-center shrink-0 overflow-hidden">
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
                <h2 className="font-heading font-bold text-sm text-[#4A2A1C] truncate">
                  {displayName}
                </h2>
                <button
                  type="button"
                  onClick={() => onSelectTab('profile')}
                  className="mt-0.5 inline-flex items-center gap-1 text-xs text-[#7A5644] hover:text-[#B05A26] transition-colors cursor-pointer"
                >
                  <Pencil className="w-3 h-3" />
                  <span>Edit Profile</span>
                </button>
              </div>
            </div>
            {memberSince && (
              <div className="mt-3 pt-2.5 border-t border-[#F2E4D6] flex items-center justify-between text-[11px] text-[#7A5644]">
                <span>Boutique Member</span>
                <span className="font-semibold text-[#4A2A1C]">Since {memberSince}</span>
              </div>
            )}
          </div>

          {/* Grouped Tree Navigation */}
          <nav aria-label="Account navigation" className="p-3 space-y-3 text-[13px]">
            {/* Group 1: My Account */}
            <div>
              <div
                className={`flex items-center gap-2.5 px-2.5 py-1.5 font-semibold ${
                  isAccountGroupActive ? 'text-[#4A2A1C]' : 'text-[#4A2A1C]'
                }`}
              >
                <span className="w-6 h-6 rounded-full bg-[#FBE6D8] text-[#B05A26] flex items-center justify-center shrink-0">
                  <User className="w-3.5 h-3.5" />
                </span>
                <span className="font-heading font-bold text-[13px]">My Account</span>
              </div>

              <div className="mt-1 ml-5 pl-3 border-l border-[#F2E4D6] space-y-0.5">
                {(
                  [
                    { key: 'profile', label: 'Profile' },
                    { key: 'addresses', label: 'Addresses' },
                    { key: 'password', label: 'Change Password' },
                  ] as const
                ).map((sub) => {
                  const isActive = activeTab === sub.key;
                  return (
                    <button
                      key={sub.key}
                      type="button"
                      onClick={() => onSelectTab(sub.key)}
                      className={`w-full text-left px-3 py-2 rounded-md text-xs transition-colors cursor-pointer flex items-center justify-between ${
                        isActive
                          ? 'bg-[#FBE6D8]/70 text-[#B05A26] font-semibold border-l-2 border-[#B05A26] -ml-[13px] pl-[23px]'
                          : 'text-[#7A5644] hover:text-[#B05A26] hover:bg-[#FFFBF5]'
                      }`}
                    >
                      <span>{sub.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Group 2: My Purchases */}
            <div>
              <button
                type="button"
                onClick={() => onSelectTab('orders')}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md transition-colors cursor-pointer ${
                  activeTab === 'orders'
                    ? 'bg-[#FBE6D8]/70 text-[#B05A26] font-semibold border-l-2 border-[#B05A26]'
                    : 'text-[#4A2A1C] hover:bg-[#FFFBF5] hover:text-[#B05A26]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#E4ECFB] text-[#3F5FA0] flex items-center justify-center shrink-0">
                    <Package className="w-3.5 h-3.5" />
                  </span>
                  <span className="font-heading font-bold text-[13px]">My Orders</span>
                </span>
                {counts.pendingOrders > 0 ? (
                  <span className="bg-[#B05A26] text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                    {counts.pendingOrders}
                  </span>
                ) : counts.totalOrders > 0 ? (
                  <span className="bg-[#F2E4D6] text-[#7A5644] text-[10px] font-semibold px-2 py-0.5 rounded-full">
                    {counts.totalOrders}
                  </span>
                ) : null}
              </button>
            </div>

            {/* Group 3: My Activities */}
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => onSelectTab('tickets')}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md transition-colors cursor-pointer ${
                  activeTab === 'tickets'
                    ? 'bg-[#FBE6D8]/70 text-[#B05A26] font-semibold border-l-2 border-[#B05A26]'
                    : 'text-[#4A2A1C] hover:bg-[#FFFBF5] hover:text-[#B05A26]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#DDF1E5] text-[#2A6E37] flex items-center justify-center shrink-0">
                    <Calendar className="w-3.5 h-3.5" />
                  </span>
                  <span className="font-heading font-bold text-[13px]">Workshop Tickets</span>
                </span>
                {counts.tickets > 0 && (
                  <span className="bg-[#DDF1E5] text-[#2A6E37] text-[10px] font-bold px-2 py-0.5 rounded-full">
                    {counts.tickets}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => onSelectTab('requests')}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md transition-colors cursor-pointer ${
                  activeTab === 'requests'
                    ? 'bg-[#FBE6D8]/70 text-[#B05A26] font-semibold border-l-2 border-[#B05A26]'
                    : 'text-[#4A2A1C] hover:bg-[#FFFBF5] hover:text-[#B05A26]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#FFF1C7] text-[#8A5A00] flex items-center justify-center shrink-0">
                    <BookOpen className="w-3.5 h-3.5" />
                  </span>
                  <span className="font-heading font-bold text-[13px]">Book Requests</span>
                </span>
                {counts.requests > 0 && (
                  <span className="bg-[#FFF1C7] text-[#8A5A00] text-[10px] font-bold px-2 py-0.5 rounded-full">
                    {counts.requests}
                  </span>
                )}
              </button>
            </div>

            {/* Group 4: My Favorites */}
            <div>
              <button
                type="button"
                onClick={() => onSelectTab('wishlist')}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md transition-colors cursor-pointer ${
                  activeTab === 'wishlist'
                    ? 'bg-[#FBE6D8]/70 text-[#B05A26] font-semibold border-l-2 border-[#B05A26]'
                    : 'text-[#4A2A1C] hover:bg-[#FFFBF5] hover:text-[#B05A26]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#FDE3E8] text-[#B83246] flex items-center justify-center shrink-0">
                    <Heart className="w-3.5 h-3.5" />
                  </span>
                  <span className="font-heading font-bold text-[13px]">My Wishlist</span>
                </span>
                {counts.wishlist > 0 && (
                  <span className="bg-[#FDE3E8] text-[#B83246] text-[10px] font-bold px-2 py-0.5 rounded-full">
                    {counts.wishlist}
                  </span>
                )}
              </button>
            </div>

            {/* Sign Out */}
            <div className="pt-3 border-t border-[#F2E4D6]">
              <button
                type="button"
                onClick={onLogoutClick}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[#C0392B] hover:bg-[#FDF0ED] transition-colors cursor-pointer font-medium text-xs"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>Sign Out</span>
              </button>
            </div>
          </nav>
        </div>
      </aside>
  );
};
