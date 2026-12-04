'use client';

import React, { useSyncExternalStore } from 'react';
import Link from 'next/link';
import { Pencil, Settings, ShieldCheck, ShoppingCart } from 'lucide-react';
import type { AccountProfile } from '@/hooks/useAccount';
import { useCart } from '@/context/CartContext';
import type { AccountTabKey } from './types';

interface MobileAccountHeaderProps {
  profile: AccountProfile | undefined;
  isLoading: boolean;
  onSelectTab: (tab: AccountTabKey) => void;
}

const emptySubscribe = () => () => {};

export function MobileAccountHeader({
  profile,
  isLoading,
  onSelectTab,
}: MobileAccountHeaderProps) {
  const { totalItemsCount } = useCart();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const displayName = profile?.name?.trim() || 'BabyShalls Member';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

  const memberSince = profile?.createdAt ? new Date(profile.createdAt).getFullYear() : null;
  const showProfilePrompt =
    !isLoading && Boolean(profile) && (!profile?.phone || !profile?.childName);

  return (
    <>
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

        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-full bg-[#FFF6EA] text-[#B05A26] border-2 border-[#FBE6D8] font-heading font-bold text-lg flex items-center justify-center shrink-0 overflow-hidden">
            {profile?.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.avatarUrl} alt={displayName} className="w-full h-full object-cover" />
            ) : (
              initials || 'B'
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="font-heading font-bold text-lg text-[#FFFFFF] truncate">{displayName}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 text-[#FFFFFF] font-medium">
                <ShieldCheck className="w-3 h-3" />
                <span>Verified Member</span>
              </span>
              {memberSince && <span className="text-[#FBE6D8]">Since {memberSince}</span>}
            </div>
          </div>
        </div>
      </section>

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
    </>
  );
}

