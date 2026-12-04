'use client';

import React from 'react';
import Link from 'next/link';

const MOBILE_NAV_LINKS = [
  { href: '/shop', label: 'SHOP' },
  { href: '/shop?category=Preloved', label: 'PRELOVED' },
  { href: '/events', label: 'EVENT & WORKSHOP' },
  { href: '/about', label: 'ABOUT' },
  { href: '/request-a-book', label: 'BOOK REQUEST' },
  { href: '/faq', label: 'FAQ' },
] as const;

interface HeaderMobileMenuProps {
  onClose: () => void;
}

/** Mobile slide-down navigation drawer for storefront routes. */
export const HeaderMobileMenu: React.FC<HeaderMobileMenuProps> = ({ onClose }) => (
  <div className="lg:hidden border-t border-[#F2E4D6] bg-white px-6 py-6 space-y-4 animate-in fade-in">
    {MOBILE_NAV_LINKS.map((item) => (
      <Link
        key={item.href}
        href={item.href}
        onClick={onClose}
        className="block text-[16px] font-medium text-[#4A2A1C] hover:text-[#B05A26] uppercase"
      >
        {item.label}
      </Link>
    ))}
  </div>
);

