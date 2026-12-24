"use client";

import React, {
  useState,
  useRef,
  useEffect,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { useCms } from "@/context/CmsContext";
import { MegaMenu } from "@/components/common/MegaMenu";
import { HeaderSearchPanel } from "@/components/layout/HeaderSearchPanel";
import { HeaderActions } from "@/components/layout/HeaderActions";
import { HeaderMobileMenu } from "@/components/layout/HeaderMobileMenu";
import { hasCustomerToken } from "@/lib/auth-storage";
import { ChevronDown, Menu, X } from "lucide-react";
import { AnimatePresence } from "framer-motion";

interface HeaderProps {
  onCategorySelect?: (category: string) => void;
}

const DESKTOP_NAV_LINKS = [
  { href: "/events", label: "EVENT & WORKSHOP" },
  { href: "/about", label: "ABOUT" },
  { href: "/request-a-book", label: "BOOK REQUEST" },
  { href: "/faq", label: "FAQ" },
] as const;

const emptySubscribe = () => () => {};

function subscribeAuth(onStoreChange: () => void) {
  window.addEventListener("babyshalls-auth-changed", onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener("babyshalls-auth-changed", onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

export const Header: React.FC<HeaderProps> = ({ onCategorySelect }) => {
  const router = useRouter();
  const { totalItemsCount, searchQuery, setSearchQuery } = useCart();
  const { cms } = useCms();
  const announcementBar = cms.home.announcementBar?.trim();
  const [isMegaMenuOpen, setIsMegaMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const isLoggedIn = useSyncExternalStore(
    subscribeAuth,
    hasCustomerToken,
    () => false,
  );
  const [isScrolled, setIsScrolled] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const megaMenuTimerRef = useRef<NodeJS.Timeout | null>(null);

  const handleMouseEnterShop = () => {
    if (megaMenuTimerRef.current) {
      clearTimeout(megaMenuTimerRef.current);
      megaMenuTimerRef.current = null;
    }
    setIsMegaMenuOpen(true);
  };

  const handleMouseLeaveShop = () => {
    if (megaMenuTimerRef.current) {
      clearTimeout(megaMenuTimerRef.current);
    }
    megaMenuTimerRef.current = setTimeout(() => {
      setIsMegaMenuOpen(false);
    }, 280);
  };

  const handleCloseMegaMenuImmediate = () => {
    if (megaMenuTimerRef.current) {
      clearTimeout(megaMenuTimerRef.current);
      megaMenuTimerRef.current = null;
    }
    setIsMegaMenuOpen(false);
  };

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 12);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (isSearchOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isSearchOpen]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setIsSearchOpen(false);
    router.push(trimmed ? `/shop?q=${encodeURIComponent(trimmed)}` : "/shop");
  };

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-200 border-b ${
        isScrolled
          ? "bg-white/95 backdrop-blur-md shadow-[0_4px_20px_rgba(74,42,28,0.06)] border-[#E6D2C0]"
          : "bg-white border-[#F2E4D6]"
      }`}
    >
      {announcementBar && (
        <div className="w-full bg-[#B05A26] text-white text-xs font-medium text-center py-1.5 px-4">
          {announcementBar}
        </div>
      )}
      <div className="w-full">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="flex items-center justify-between h-[64px] sm:h-[70px]">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="lg:hidden text-[#4A2A1C] p-1.5 hover:bg-[#FFF6EA] rounded transition-colors"
                aria-label="Toggle menu"
              >
                {isMobileMenuOpen ? (
                  <X size={24} strokeWidth={2.5} />
                ) : (
                  <Menu size={24} strokeWidth={2.5} />
                )}
              </button>

              <Link
                href="/"
                className="inline-block relative py-0.5"
                aria-label="BabyShalls Home"
              >
                <div className="relative w-[105px] sm:w-[125px] h-[40px] sm:h-[46px]">
                  <Image
                    src="/images/brand/babyshalls-logo.webp"
                    alt="Baby Shall's"
                    fill
                    sizes="(max-width: 640px) 105px, 125px"
                    priority
                    className="object-contain object-left"
                  />
                </div>
              </Link>
            </div>

            <nav className="hidden lg:flex items-center gap-6">
              <div
                className="relative py-2"
                onMouseEnter={handleMouseEnterShop}
                onMouseLeave={handleMouseLeaveShop}
              >
                <div className="flex items-center gap-1">
                  <Link
                    href="/shop"
                    className={`text-[14px] font-medium transition-colors py-1 uppercase tracking-wide cursor-pointer border-b-2 ${
                      isMegaMenuOpen
                        ? 'text-[#B05A26] border-[#B05A26]'
                        : 'text-[#4A2A1C] hover:text-[#B05A26] border-transparent'
                    }`}
                  >
                    SHOP
                  </Link>
                  <button
                    type="button"
                    onClick={() => setIsMegaMenuOpen((prev) => !prev)}
                    aria-expanded={isMegaMenuOpen}
                    className="p-0.5 text-[#4A2A1C] hover:text-[#B05A26] transition-colors cursor-pointer"
                    aria-label="Toggle menu shop"
                  >
                    <ChevronDown
                      size={16}
                      className={`transition-transform duration-200 ${
                        isMegaMenuOpen ? "rotate-180 text-[#B05A26]" : ""
                      }`}
                    />
                  </button>
                </div>
              </div>

              {DESKTOP_NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="text-[14px] font-medium text-[#4A2A1C] hover:text-[#B05A26] transition-colors py-1 uppercase tracking-wide"
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <HeaderActions
              mounted={mounted}
              isLoggedIn={isLoggedIn}
              totalItemsCount={totalItemsCount}
              onToggleSearch={() => setIsSearchOpen((prev) => !prev)}
            />
          </div>
        </div>

        <MegaMenu
          isOpen={isMegaMenuOpen}
          onClose={handleCloseMegaMenuImmediate}
          onMouseEnter={handleMouseEnterShop}
          onMouseLeave={handleMouseLeaveShop}
          onSelectCategory={onCategorySelect}
        />

        <AnimatePresence>
          {isSearchOpen && (
            <HeaderSearchPanel
              key="header-search-panel"
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              onSubmit={handleSearchSubmit}
              onClose={() => setIsSearchOpen(false)}
              inputRef={searchInputRef}
            />
          )}
        </AnimatePresence>

        {isMobileMenuOpen && (
          <HeaderMobileMenu onClose={() => setIsMobileMenuOpen(false)} />
        )}
      </div>
    </header>
  );
};
