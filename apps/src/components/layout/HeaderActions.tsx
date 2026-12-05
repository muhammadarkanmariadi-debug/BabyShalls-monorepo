'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { NotificationBellDropdown } from './NotificationBellDropdown';

interface HeaderActionsProps {
  mounted: boolean;
  isLoggedIn: boolean;
  totalItemsCount: number;
  onToggleSearch: () => void;
}

/** Right-side header utility buttons: Search toggle, Account link, and Shopping Bag. */
export const HeaderActions: React.FC<HeaderActionsProps> = ({
  mounted,
  isLoggedIn,
  totalItemsCount,
  onToggleSearch,
}) => (
  <div className="flex items-center gap-2 sm:gap-5">
    <button
      type="button"
      onClick={onToggleSearch}
      className="flex flex-col items-center justify-center p-1.5 sm:p-0 text-[#4A2A1C] hover:text-[#B05A26] transition-colors cursor-pointer group"
      aria-label="Search"
    >
      <div className="w-[24px] h-[24px] sm:w-[20px] sm:h-[20px] flex items-center justify-center">
        <Image
          src="/images/icons/icon-search.svg"
          alt="Search"
          width={22}
          height={22}
          className="object-contain transition-transform group-hover:scale-105"
        />
      </div>
      <span className="hidden sm:inline text-[11px] font-semibold tracking-wider text-[#4A2A1C] group-hover:text-[#B05A26] mt-0.5">
        Search
      </span>
    </button>

    <NotificationBellDropdown mounted={mounted} isLoggedIn={isLoggedIn} />

    <Link
      href={mounted && isLoggedIn ? '/account' : '/login'}
      className="hidden lg:flex flex-col items-center justify-center p-1.5 sm:p-0 text-[#4A2A1C] hover:text-[#B05A26] transition-colors group"
      aria-label={mounted && isLoggedIn ? 'My account' : 'Sign in'}
    >
      <div className="w-[24px] h-[24px] sm:w-[20px] sm:h-[20px] flex items-center justify-center">
        <Image
          src="/images/icons/icon-user.svg"
          alt={mounted && isLoggedIn ? 'Account' : 'Sign In'}
          width={22}
          height={22}
          className="object-contain transition-transform group-hover:scale-105"
        />
      </div>
      <span className="hidden sm:inline text-[11px] font-semibold tracking-wider text-[#4A2A1C] group-hover:text-[#B05A26] mt-0.5">
        {mounted && isLoggedIn ? 'Account' : 'Sign In'}
      </span>
    </Link>

    <Link
      href="/cart"
      className="relative flex flex-col items-center justify-center p-1.5 sm:p-0 text-[#4A2A1C] hover:text-[#B05A26] transition-colors cursor-pointer group"
      aria-label="Shopping bag"
    >
      <div className="relative w-[24px] h-[24px] sm:w-[20px] sm:h-[20px] flex items-center justify-center">
        <Image
          src="/images/icons/icon-cart.svg"
          alt="Cart"
          width={22}
          height={22}
          className="object-contain transition-transform group-hover:scale-105"
        />
        {mounted && totalItemsCount > 0 && (
          <span
            suppressHydrationWarning
            className="absolute -top-1.5 -right-2 bg-[#B05A26] text-white text-[10px] font-bold w-[17px] h-[17px] rounded-full flex items-center justify-center shadow-xs"
          >
            {totalItemsCount}
          </span>
        )}
      </div>
      <span className="hidden sm:inline text-[11px] font-semibold tracking-wider text-[#4A2A1C] group-hover:text-[#B05A26] mt-0.5">
        Cart
      </span>
    </Link>
  </div>
);

