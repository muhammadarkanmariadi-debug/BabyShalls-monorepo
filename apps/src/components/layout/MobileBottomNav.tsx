"use client";

import React, { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { Home, ShoppingBag, Calendar, BookOpen, User } from "lucide-react";
import { hasCustomerToken } from "@/lib/auth-storage";

const emptySubscribe = () => () => {};

function subscribeAuth(onStoreChange: () => void) {
  window.addEventListener("babyshalls-auth-changed", onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener("babyshalls-auth-changed", onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

export const MobileBottomNav: React.FC = () => {
  const pathname = usePathname() || "/";
  const prefersReducedMotion = useReducedMotion();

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

  const accountHref = mounted && isLoggedIn ? "/account" : "/login";

  const navItems = useMemo(
    () => [
      {
        key: "shop",
        label: "Shop",
        href: "/shop",
        icon: ShoppingBag,
        isActive:
          pathname.startsWith("/shop") || pathname.startsWith("/product"),
      },
      {
        key: "events",
        label: "Events",
        href: "/events",
        icon: Calendar,
        isActive: pathname.startsWith("/events"),
      },
      {
        key: "home",
        label: "Home",
        href: "/",
        icon: Home,
        isActive: pathname === "/",
      },
      {
        key: "request",
        label: "Request",
        href: "/request-a-book",
        icon: BookOpen,
        isActive:
          pathname.startsWith("/request-a-book") ||
          pathname.startsWith("/request") ||
          pathname.startsWith("/book-request"),
      },
      {
        key: "me",
        label: "Me",
        href: accountHref,
        icon: User,
        isActive:
          pathname.startsWith("/account") || pathname.startsWith("/login"),
      },
    ],
    [pathname, accountHref],
  );

  const foundIndex = navItems.findIndex((item) => item.isActive);
  const activeIndex = foundIndex >= 0 ? foundIndex : 2;

  return (
    <div className="lg:hidden fixed bottom-3 inset-x-3 z-50 pointer-events-none flex justify-center">
      <nav
        aria-label="Mobile bottom navigation"
        className="pointer-events-auto relative w-full max-w-[440px] h-[62px] rounded-full bg-[#FFFFFF] border border-[#E6D2C0] shadow-[0_6px_22px_rgba(74,42,28,0.12)] p-1.5"
      >
        {/* Interactive 5-Slot Navigation Grid with Inner Sliding Active Pill */}
        <div className="relative grid grid-cols-5 h-full w-full">
          <motion.div
            aria-hidden="true"
            initial={false}
            animate={{ x: `${activeIndex * 100}%` }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { type: "spring", stiffness: 420, damping: 34 }
            }
            className="pointer-events-none absolute inset-y-0 left-0 w-1/5 rounded-full bg-[#B05A26]"
          />

          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={item.isActive ? "page" : undefined}
                className="relative z-10 flex flex-col items-center justify-center gap-1 h-full rounded-full select-none"
              >
                <Icon
                  className={`w-[18px] h-[18px] transition-colors duration-200 ${
                    item.isActive ? "text-[#FFFFFF]" : "text-[#7A5644]"
                  }`}
                  strokeWidth={item.isActive ? 2.15 : 1.85}
                />
                <span
                  className={`text-[10px] leading-none tracking-tight transition-colors duration-200 ${
                    item.isActive
                      ? "font-semibold text-[#FFFFFF]"
                      : "font-medium text-[#7A5644]"
                  }`}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
