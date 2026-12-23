'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useCms } from '@/context/CmsContext';
import { FooterLocationMap } from '@/components/layout/FooterLocationMap';

export const OPENING_HOURS = 'Daily 10:00 AM – 5:00 PM WIB';

const MAIN_NAV_LINKS = [
  { href: '/shop', label: 'Shop' },
  { href: '/events', label: 'Event & Workshop' },
  { href: '/about', label: 'About' },
  { href: '/request-a-book', label: 'Book Request' },
  { href: '/faq', label: 'FAQ' },
] as const;

const LEGAL_NAV_LINKS = [
  { href: '/contact', label: 'Contact' },
  { href: '/terms-and-policy', label: 'Terms & Policy' },
  { href: '/refund-policy', label: 'Refund Policy' },
] as const;

export const Footer: React.FC = () => {
  const { cms } = useCms();
  const store = cms.store;
  const activeGateway = (process.env.NEXT_PUBLIC_PAYMENT_GATEWAY || 'midtrans')
    .trim()
    .toLowerCase();

  const waNumber =
    store.whatsappNumber || process.env.NEXT_PUBLIC_WA_NUMBER || '6281384086083';
  const mapsUrl =
    store.googleMapsUrl ||
    'https://www.google.com/maps/search/?api=1&query=Baby+Shall%27s+Books+%26+Gifts+Malang';

  return (
    <footer
      id="about"
      className="bg-[#FFF6EA] text-[#4A2A1C] border-t border-[#E6D2C0] py-8 sm:py-10 w-full font-sans"
    >
      <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 pb-6">
          <Link href="/" className="inline-block relative shrink-0" aria-label="BabyShalls Home">
            <div className="relative w-32 h-11 sm:w-36 sm:h-12">
              <Image
                src="/images/brand/babyshalls-logo.webp"
                alt="Baby Shall's"
                fill
                sizes="(max-width: 640px) 128px, 144px"
                className="object-contain object-left"
              />
            </div>
          </Link>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2"
          >
            {MAIN_NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-xs sm:text-[13px] font-medium uppercase tracking-wide text-[#4A2A1C] hover:text-[#B05A26] transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <FooterLocationMap
          address={store.address}
          city={store.city}
          operatingHours={store.operatingHours || OPENING_HOURS}
          mapsUrl={mapsUrl}
        />

        <div className="pt-5 border-t border-[#E6D2C0] flex flex-col md:flex-row items-center justify-between gap-5 text-xs text-[#7A5644]">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-5 sm:gap-7">
            <div className="flex items-center gap-3">
              <a
                href={`https://wa.me/${waNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1 hover:scale-110 transition-transform"
                aria-label="WhatsApp BabyShalls"
                title="WhatsApp BabyShalls"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5 fill-[#2A6E37]" aria-hidden="true">
                  <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.8 14.12c-.24.68-1.41 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.17-4.94-4.36-.14-.19-1.18-1.57-1.18-3 0-1.43.75-2.13 1.01-2.42.27-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.15.07.15.12.32.02.51-.1.19-.15.32-.29.49-.15.17-.3.38-.43.51-.14.15-.29.31-.12.6.17.29.75 1.24 1.61 2 1.11.99 2.04 1.3 2.33 1.45.29.14.46.12.63-.07.17-.19.73-.85.92-1.14.19-.29.39-.24.66-.14.27.1 1.7.8 1.99.95.29.14.48.22.55.34.07.12.07.7-.17 1.38z" />
                </svg>
              </a>

              <a
                href={store.instagramUrl || 'https://instagram.com/babyshalls'}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1 hover:scale-110 transition-transform"
                aria-label="Instagram BabyShalls"
                title="Instagram BabyShalls"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5 fill-[#B05A26]" aria-hidden="true">
                  <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2zm-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6zm9.65 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" />
                </svg>
              </a>

              <a
                href="https://www.tiktok.com/@babyshalls"
                target="_blank"
                rel="noopener noreferrer"
                className="p-1 hover:scale-110 transition-transform"
                aria-label="TikTok BabyShalls"
                title="TikTok BabyShalls"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5 fill-[#4A2A1C]" aria-hidden="true">
                  <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07z" />
                </svg>
              </a>
            </div>

            <span aria-hidden="true" className="hidden sm:block h-4 w-px bg-[#E6D2C0]" />

            <div className="flex items-center gap-5 flex-wrap justify-center">
              {activeGateway === 'ipaymu' ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#E4ECFB] border border-[#92B2F3] rounded-sm text-[11px] font-heading font-bold tracking-tight text-[#3F5FA0]">
                  iPaymu Payment
                </span>
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src="/images/partners/midtrans.svg" alt="Midtrans Payment" className="h-4 sm:h-[18px] w-auto object-contain" />
              )}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/partners/rajaongkir.svg" alt="RajaOngkir by Komerce" className="h-5 sm:h-[22px] w-auto object-contain" />
              <span className="inline-flex items-center gap-1.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/partners/binderbyte.svg" alt="BinderByte" className="h-5 sm:h-[22px] w-auto object-contain" />
                <span className="font-heading text-xs sm:text-[13px] font-bold tracking-tight text-[#4A2A1C]">
                  BinderByte
                </span>
              </span>
            </div>
          </div>

          <div className="flex flex-col items-center md:items-end gap-1.5 text-[11px] text-[#7A5644]">
            <nav
              aria-label="Legal policies"
              className="flex flex-wrap items-center justify-center md:justify-end gap-x-4 gap-y-1"
            >
              {LEGAL_NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="text-xs font-medium text-[#4A2A1C] hover:text-[#B05A26] underline-offset-4 hover:underline transition-colors"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <p>&copy; 2026 BabyShalls &bull; Citraland Malang. All rights reserved.</p>
          </div>
        </div>
      </div>
    </footer>
  );
};
