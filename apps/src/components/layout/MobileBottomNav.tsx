'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import { Home, ShoppingBag, Calendar, BookOpen, User } from 'lucide-react';
import { USER_TOKEN_STORAGE_KEY } from '@/lib/axios';

const BAR_HEIGHT = 64;
const HORIZONTAL_PADDING = 12;
const CORNER_RADIUS = 18;
const NOTCH_DEPTH = 33;
const NOTCH_HALF_WIDTH = 42;
const CIRCLE_SIZE = 48;

function buildNotchPath(width: number, cx: number): string {
  const safeWidth = Math.max(240, width);
  const xL = Math.max(CORNER_RADIUS + 1, cx - NOTCH_HALF_WIDTH);
  const xR = Math.min(safeWidth - CORNER_RADIUS - 1, cx + NOTCH_HALF_WIDTH);
  const dL = cx - xL;
  const dR = xR - cx;

  const cL1 = xL + dL * 0.44;
  const cL2 = cx - dL * 0.52;
  const cR1 = cx + dR * 0.52;
  const cR2 = xR - dR * 0.44;

  return [
    `M 0 ${CORNER_RADIUS}`,
    `Q 0 0 ${CORNER_RADIUS} 0`,
    `L ${xL.toFixed(2)} 0`,
    `C ${cL1.toFixed(2)} 0 ${cL2.toFixed(2)} ${NOTCH_DEPTH} ${cx.toFixed(2)} ${NOTCH_DEPTH}`,
    `C ${cR1.toFixed(2)} ${NOTCH_DEPTH} ${cR2.toFixed(2)} 0 ${xR.toFixed(2)} 0`,
    `L ${(safeWidth - CORNER_RADIUS).toFixed(2)} 0`,
    `Q ${safeWidth} 0 ${safeWidth} ${CORNER_RADIUS}`,
    `L ${safeWidth} ${BAR_HEIGHT - CORNER_RADIUS}`,
    `Q ${safeWidth} ${BAR_HEIGHT} ${(safeWidth - CORNER_RADIUS).toFixed(2)} ${BAR_HEIGHT}`,
    `L ${CORNER_RADIUS} ${BAR_HEIGHT}`,
    `Q 0 ${BAR_HEIGHT} 0 ${BAR_HEIGHT - CORNER_RADIUS}`,
    'Z',
  ].join(' ');
}

function computeTabCenterX(barWidth: number, index: number, totalTabs: number): number {
  const usableWidth = Math.max(200, barWidth - HORIZONTAL_PADDING * 2);
  return HORIZONTAL_PADDING + ((index + 0.5) * usableWidth) / totalTabs;
}

export const MobileBottomNav: React.FC = () => {
  const pathname = usePathname() || '/';
  const prefersReducedMotion = useReducedMotion();
  const navRef = useRef<HTMLElement>(null);

  const [mounted, setMounted] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [barWidth, setBarWidth] = useState(360);
  const hasMeasuredRef = useRef(false);

  useEffect(() => {
    setMounted(true);
    const syncAuth = () => {
      try {
        setIsLoggedIn(Boolean(window.localStorage.getItem(USER_TOKEN_STORAGE_KEY)));
      } catch {
        setIsLoggedIn(false);
      }
    };
    syncAuth();

    window.addEventListener('babyshalls-auth-changed', syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener('babyshalls-auth-changed', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  const accountHref = mounted && isLoggedIn ? '/account' : '/login';

  const navItems = useMemo(
    () => [
      {
        key: 'shop',
        label: 'Shop',
        href: '/shop',
        icon: ShoppingBag,
        isActive: pathname.startsWith('/shop') || pathname.startsWith('/product'),
      },
      {
        key: 'events',
        label: 'Events',
        href: '/events',
        icon: Calendar,
        isActive: pathname.startsWith('/events'),
      },
      {
        key: 'home',
        label: 'Home',
        href: '/',
        icon: Home,
        isActive: pathname === '/',
      },
      {
        key: 'request',
        label: 'Request',
        href: '/request-a-book',
        icon: BookOpen,
        isActive:
          pathname.startsWith('/request-a-book') ||
          pathname.startsWith('/request') ||
          pathname.startsWith('/book-request'),
      },
      {
        key: 'me',
        label: 'Me',
        href: accountHref,
        icon: User,
        isActive: pathname.startsWith('/account') || pathname.startsWith('/login'),
      },
    ],
    [pathname, accountHref]
  );

  const foundIndex = navItems.findIndex((item) => item.isActive);
  const activeIndex = foundIndex >= 0 ? foundIndex : 2;
  const activeItem = navItems[activeIndex];
  const ActiveIcon = activeItem.icon;

  const targetCx = computeTabCenterX(barWidth, activeIndex, navItems.length);
  const widthMotion = useMotionValue(barWidth);
  const cxMotion = useMotionValue(targetCx);
  const springCx = useSpring(
    cxMotion,
    prefersReducedMotion
      ? { stiffness: 1000, damping: 100 }
      : { stiffness: 360, damping: 30, mass: 0.75 }
  );

  useEffect(() => {
    const el = navRef.current;
    if (!el) return;

    const updateSize = () => {
      const nextWidth = el.getBoundingClientRect().width;
      if (nextWidth > 0) {
        setBarWidth(nextWidth);
        widthMotion.set(nextWidth);
        if (!hasMeasuredRef.current) {
          hasMeasuredRef.current = true;
          const initialCx = computeTabCenterX(nextWidth, activeIndex, navItems.length);
          cxMotion.jump(initialCx);
          springCx.jump(initialCx);
        }
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [activeIndex, cxMotion, navItems.length, springCx, widthMotion]);

  useEffect(() => {
    widthMotion.set(barWidth);
    cxMotion.set(targetCx);
  }, [barWidth, targetCx, cxMotion, widthMotion]);

  const notchPath = useTransform([springCx, widthMotion], (values: number[]) =>
    buildNotchPath(values[1] ?? barWidth, values[0] ?? targetCx)
  );
  const circleX = useTransform(springCx, (cx) => cx - CIRCLE_SIZE / 2);

  return (
    <div className="lg:hidden fixed bottom-3 inset-x-3 z-50 pointer-events-none flex justify-center">
      <nav
        ref={navRef}
        aria-label="Mobile bottom navigation"
        className="pointer-events-auto relative w-full max-w-[440px] h-[64px]"
      >
        {/* Fluid Concave-Notch SVG Bar */}
        <svg
          width={barWidth}
          height={BAR_HEIGHT}
          viewBox={`0 0 ${barWidth} ${BAR_HEIGHT}`}
          className="absolute inset-0 w-full h-full overflow-visible drop-shadow-[0_6px_22px_rgba(74,42,28,0.13)]"
          aria-hidden="true"
        >
          <motion.path
            d={notchPath}
            fill="#FFFFFF"
            stroke="#E6D2C0"
            strokeWidth="1"
          />
        </svg>

        {/* Elevated Floating Active Circle Gliding Inside the Notch */}
        <motion.div
          style={{ x: circleX }}
          className="pointer-events-none absolute -top-[22px] left-0 z-20 w-12 h-12 rounded-full bg-[#B05A26] text-[#FFFFFF] shadow-[0_6px_16px_rgba(176,90,38,0.35)] flex items-center justify-center"
        >
          <motion.span
            key={activeItem.key}
            initial={prefersReducedMotion ? false : { scale: 0.72, opacity: 0.6 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="flex items-center justify-center"
          >
            <ActiveIcon className="w-[21px] h-[21px]" strokeWidth={2.2} />
          </motion.span>
        </motion.div>

        {/* Interactive 5-Slot Navigation Grid */}
        <div className="relative z-10 grid grid-cols-5 h-full px-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={item.isActive ? 'page' : undefined}
                className="relative flex flex-col items-center justify-end pb-2 h-full select-none"
              >
                {!item.isActive && (
                  <Icon
                    className="w-[19px] h-[19px] text-[#7A5644] mb-1 transition-transform duration-150"
                    strokeWidth={1.85}
                  />
                )}
                <span
                  className={`text-[10px] leading-none tracking-tight transition-colors duration-200 ${
                    item.isActive
                      ? 'font-semibold text-[#B05A26]'
                      : 'font-medium text-[#7A5644]'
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
