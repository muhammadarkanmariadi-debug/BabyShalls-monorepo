'use client';

import React from 'react';
import { Calendar, ChevronRight, MapPin, Package, ShieldCheck } from 'lucide-react';
import type { AccountTabKey } from './types';

interface ProfileSnapshotCardProps {
  displayName: string;
  initials: string;
  avatarUrl?: string | null;
  joinedLabel: string | null;
  stats: {
    ordersCount: number;
    addressesCount: number;
    ticketsCount: number;
  };
  onNavigateTab: (tab: AccountTabKey) => void;
}

export function ProfileSnapshotCard({
  displayName,
  initials,
  avatarUrl,
  joinedLabel,
  stats,
  onNavigateTab,
}: ProfileSnapshotCardProps) {
  return (
    <div className="lg:col-span-4 lg:border-l lg:border-[#F2E4D6] lg:pl-7 flex flex-col items-center text-center">
      <div className="w-24 h-24 rounded-full bg-[#FBE6D8] border-2 border-[#E6D2C0] text-[#B05A26] font-heading font-bold text-2xl flex items-center justify-center overflow-hidden shadow-xs">
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatarUrl} alt={displayName} className="w-full h-full object-cover" />
        ) : (
          initials || 'B'
        )}
      </div>

      <h3 className="mt-3 font-heading font-bold text-sm text-[#4A2A1C]">{displayName}</h3>
      <div className="mt-1 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#DDF1E5] text-[#2A6E37] text-[11px] font-semibold">
        <ShieldCheck className="w-3 h-3" />
        <span>Verified Account</span>
      </div>
      {joinedLabel && <p className="mt-1.5 text-[11px] text-[#7A5644]">Member since {joinedLabel}</p>}

      <div className="w-full mt-6 space-y-2 text-left">
        <button
          type="button"
          onClick={() => onNavigateTab('orders')}
          className="w-full p-3 rounded-md bg-[#FFFBF5] border border-[#F2E4D6] hover:border-[#B05A26] transition-colors flex items-center justify-between cursor-pointer group"
        >
          <span className="flex items-center gap-2.5 text-xs text-[#4A2A1C] font-medium">
            <Package className="w-4 h-4 text-[#B05A26]" />
            <span>Total Orders</span>
          </span>
          <span className="flex items-center gap-1 text-xs font-bold text-[#B05A26]">
            <span>{stats.ordersCount}</span>
            <ChevronRight className="w-3.5 h-3.5 text-[#C9B3A5] group-hover:text-[#B05A26]" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('addresses')}
          className="w-full p-3 rounded-md bg-[#FFFBF5] border border-[#F2E4D6] hover:border-[#B05A26] transition-colors flex items-center justify-between cursor-pointer group"
        >
          <span className="flex items-center gap-2.5 text-xs text-[#4A2A1C] font-medium">
            <MapPin className="w-4 h-4 text-[#B05A26]" />
            <span>Saved Addresses</span>
          </span>
          <span className="flex items-center gap-1 text-xs font-bold text-[#B05A26]">
            <span>{stats.addressesCount}</span>
            <ChevronRight className="w-3.5 h-3.5 text-[#C9B3A5] group-hover:text-[#B05A26]" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('tickets')}
          className="w-full p-3 rounded-md bg-[#FFFBF5] border border-[#F2E4D6] hover:border-[#B05A26] transition-colors flex items-center justify-between cursor-pointer group"
        >
          <span className="flex items-center gap-2.5 text-xs text-[#4A2A1C] font-medium">
            <Calendar className="w-4 h-4 text-[#2A6E37]" />
            <span>Workshop Tickets</span>
          </span>
          <span className="flex items-center gap-1 text-xs font-bold text-[#2A6E37]">
            <span>{stats.ticketsCount}</span>
            <ChevronRight className="w-3.5 h-3.5 text-[#C9B3A5] group-hover:text-[#2A6E37]" />
          </span>
        </button>
      </div>
    </div>
  );
}

