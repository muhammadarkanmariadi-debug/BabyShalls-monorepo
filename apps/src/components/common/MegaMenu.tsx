'use client';

import React, { useEffect, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowUpRight, Blocks, BookMarked, BookOpen,
  ChevronRight, Gift, MessageCircle, ShieldCheck,
} from 'lucide-react';
import { useCms } from '@/context/CmsContext';
import { useStorefrontProducts } from '@/hooks/useProducts';
import {
  buildMegaMenuSubGroups,
  MEGA_MENU_AGE_GROUPS,
  MEGA_MENU_SPOTLIGHTS,
  MEGA_MENU_UTILITY_LINKS,
  type MegaMenuSpotlightItem,
} from '@/components/common/mega-menu-data';

interface MegaMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCategory?: (category: string) => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

const SPOTLIGHT_ICONS: Record<MegaMenuSpotlightItem['id'], React.ReactNode> = {
  Books: <BookOpen className="w-4 h-4" />,
  Toys: <Blocks className="w-4 h-4" />,
  Preloved: <ShieldCheck className="w-4 h-4" />,
  Hampers: <Gift className="w-4 h-4" />,
};

export const MegaMenu: React.FC<MegaMenuProps> = ({
  isOpen,
  onClose,
  onSelectCategory,
  onMouseEnter,
  onMouseLeave,
}) => {
  const { products } = useStorefrontProducts();
  const { cms } = useCms();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const { bookSubs, playAndGiftSubs } = useMemo(
    () => buildMegaMenuSubGroups(products),
    [products]
  );

  if (!isOpen) return null;

  const waNumber = cms.store.whatsappNumber || '6281234567890';
  const waCommunityUrl =
    cms.store.whatsappCommunityUrl ||
    `https://wa.me/${waNumber}?text=${encodeURIComponent(
      'Hello BabyShalls, I would like to join the community group for new arrivals and events.'
    )}`;

  const handleLinkClick = (categoryName?: string) => {
    if (categoryName && onSelectCategory) {
      onSelectCategory(categoryName);
    }
    onClose();
  };

  const directoryColumns = [
    { title: 'Shop by Age', items: MEGA_MENU_AGE_GROUPS, footerLabel: 'All ages', footerHref: '/shop', footerCategory: 'All' },
    { title: 'Books & Reading', items: bookSubs, footerLabel: 'All books', footerHref: '/shop?category=Books', footerCategory: 'Books' },
    { title: 'Toys, Gifts & More', items: playAndGiftSubs, footerLabel: 'All collections', footerHref: '/shop', footerCategory: 'All' },
  ];

  return (
    <div
      className="absolute top-full left-0 w-full bg-[#FFFFFF] border-b border-[#E6D2C0] shadow-[0_20px_48px_rgba(74,42,28,0.10)] z-50 before:content-[''] before:absolute before:-top-4 before:left-0 before:w-full before:h-4 before:bg-transparent"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave || onClose}
    >
      <div className="max-w-[1280px] mx-auto px-6 lg:px-10">
        {/* Top Header Strip */}
        <div className="py-4 border-b border-[#F2E4D6] flex items-center justify-between gap-6">
          <div>
            <p className="font-heading text-[15px] font-bold text-[#4A2A1C]">
              The BabyShalls Curated Collection
            </p>
            <p className="text-[12px] text-[#7A5644] mt-0.5">
              Handpicked children&rsquo;s books, Montessori wooden toys, gift hampers, and UV-C sanitized preloved finds.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/shop"
              onClick={() => handleLinkClick('All')}
              className="px-3.5 py-2 rounded-md border border-[#E6D2C0] bg-[#FFFFFF] hover:bg-[#FFFBF5] hover:border-[#B05A26] text-[12px] font-semibold text-[#4A2A1C] inline-flex items-center gap-1.5 transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#B05A26]" /><span>Browse All Products</span>
            </Link>
            <Link
              href="/request-a-book"
              onClick={() => handleLinkClick()}
              className="px-3.5 py-2 rounded-md border border-[#E6D2C0] bg-[#FFFFFF] hover:bg-[#FFFBF5] hover:border-[#B05A26] text-[12px] font-semibold text-[#4A2A1C] inline-flex items-center gap-1.5 transition-colors"
            >
              <BookMarked className="w-3.5 h-3.5 text-[#B05A26]" /><span>Request a Book</span>
            </Link>
          </div>
        </div>

        {/* Main 12-Column Editorial Grid */}
        <div className="grid grid-cols-12 py-6">
          {/* Left Spotlight Rail */}
          <div className="col-span-3 pr-6 border-r border-[#F2E4D6] space-y-1">
            {MEGA_MENU_SPOTLIGHTS.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => handleLinkClick(item.id)}
                className="group flex items-start gap-3 px-2.5 py-2.5 -mx-2.5 rounded-md hover:bg-[#FFFBF5] transition-colors"
              >
                <span className="w-9 h-9 rounded-md bg-[#FBE6D8] text-[#B05A26] flex items-center justify-center shrink-0 mt-0.5">{SPOTLIGHT_ICONS[item.id]}</span>
                <span className="min-w-0">
                  <span className="font-heading text-[13.5px] font-bold text-[#4A2A1C] group-hover:text-[#B05A26] inline-flex items-center gap-1">
                    <span>{item.title}</span><ChevronRight className="w-3.5 h-3.5 text-[#B05A26] transition-transform group-hover:translate-x-0.5" />
                  </span>
                  <span className="block text-[11.5px] text-[#7A5644] leading-snug mt-0.5">{item.description}</span>
                </span>
              </Link>
            ))}
          </div>

          {/* Center 3-Column Directory */}
          <div className="col-span-6 px-7 grid grid-cols-3 gap-6">
            {directoryColumns.map((col) => (
              <div key={col.title}>
                <h4 className="font-heading text-[13px] font-bold text-[#4A2A1C] mb-3">{col.title}</h4>
                <ul className="space-y-2.5">
                  {col.items.map((item) => (
                    <li key={item.label}>
                      <Link
                        href={item.href}
                        onClick={() => handleLinkClick(item.categoryKey)}
                        className="text-[13px] text-[#7A5644] hover:text-[#B05A26] transition-colors"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                  <li className="pt-1">
                    <Link
                      href={col.footerHref}
                      onClick={() => handleLinkClick(col.footerCategory)}
                      className="inline-flex items-center gap-0.5 text-[12.5px] font-semibold text-[#B05A26] hover:text-[#8E431A] transition-colors"
                    >
                      <span>{col.footerLabel}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </li>
                </ul>
              </div>
            ))}
          </div>

          {/* Right Editorial Feature Card */}
          <div className="col-span-3 pl-6 border-l border-[#F2E4D6]">
            <Link
              href="/about"
              onClick={() => handleLinkClick()}
              className="group rounded-md overflow-hidden bg-[#4A2A1C] text-[#FFFFFF] flex flex-col justify-between h-full"
            >
              <div className="p-5 space-y-2">
                <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#EFA27A]">
                  CITRALAND MALANG
                </span>
                <p className="font-heading text-[18px] font-bold leading-snug text-[#FFFFFF]">
                  Stories &amp; play, curated with care.
                </p>
                <span className="inline-flex items-center gap-1 pt-1 text-[12px] font-semibold text-[#FFF6EA] group-hover:text-[#EFA27A] underline underline-offset-4 transition-colors">
                  <span>Visit our boutique</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="relative w-full h-[136px] overflow-hidden mt-3">
                <Image
                  src="/images/store-boutique.jpg"
                  alt="BabyShalls Bookstore Citraland Malang"
                  fill
                  sizes="280px"
                  className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                />
              </div>
            </Link>
          </div>
        </div>

        {/* Clean Bottom Utility Bar */}
        <div className="py-3 border-t border-[#F2E4D6] flex items-center justify-between gap-4 text-[12px]">
          <div className="flex items-center gap-6">
            {MEGA_MENU_UTILITY_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => handleLinkClick()}
                className="text-[#7A5644] hover:text-[#B05A26] font-medium transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <a
            href={waCommunityUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => handleLinkClick()}
            className="inline-flex items-center gap-1.5 text-[#2A6E37] hover:underline font-medium"
          >
            <MessageCircle className="w-3.5 h-3.5" /><span>Join Parents Community</span>
          </a>
        </div>
      </div>
    </div>
  );
};
