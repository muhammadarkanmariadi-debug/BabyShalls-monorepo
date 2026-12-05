'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { FloatingWhatsApp } from '@/components/common/FloatingWhatsApp';

const SHELL_EXCLUDED_PREFIXES = ['/admin', '/login', '/checkout'];

export function StorefrontShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/';
  const isExcluded = SHELL_EXCLUDED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (isExcluded) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-white flex flex-col relative pb-24 lg:pb-0">
      <Header />
      <main className="flex-1 flex flex-col">{children}</main>
      <Footer />
      <MobileBottomNav />
      <FloatingWhatsApp />
    </div>
  );
}
