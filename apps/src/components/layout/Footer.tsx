'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { MapPin, Clock, Navigation } from 'lucide-react';
import { useCms } from '@/context/CmsContext';

export const OPENING_HOURS = 'Daily 10:00 AM – 5:00 PM WIB';

const MAIN_NAV_LINKS = [
  { href: '/shop', label: 'Shop' },
  { href: '/events', label: 'Event & Workshop' },
  { href: '/about', label: 'About' },
  { href: '/request-a-book', label: 'Book Request' },
  { href: '/faq', label: 'FAQ' },
] as const;

export const Footer: React.FC = () => {
  const { cms } = useCms();
  const store = cms.store;
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const [shouldLoadMap, setShouldLoadMap] = useState(false);

  useEffect(() => {
    const el = mapContainerRef.current;
    if (!el || shouldLoadMap) return;
    if (typeof IntersectionObserver === 'undefined') {
      setShouldLoadMap(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoadMap(true);
          observer.disconnect();
        }
      },
      { rootMargin: '250px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldLoadMap]);

  const waNumber =
    store.whatsappNumber || process.env.NEXT_PUBLIC_WA_NUMBER || '6281234567890';
  const mapsUrl =
    store.googleMapsUrl ||
    'https://www.google.com/maps/search/?api=1&query=Baby+Shall%27s+Books+%26+Gifts+Malang';

  return (
    <footer
      id="about"
      className="bg-[#FFF6EA] text-[#4A2A1C] border-t border-[#E6D2C0] py-8 sm:py-10 w-full font-sans"
    >
      <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10">
        {/* SECTION 1 · ENLARGED BRAND LOGO + MAIN NAVBAR MENU */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 pb-6">
          <Link
            href="/"
            className="inline-block relative shrink-0"
            aria-label="BabyShalls Home"
          >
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

        {/* SECTION 2 · COMPACT BOUTIQUE MAP (MALANG) */}
        <div
          id="lokasi"
          className="mb-6 bg-[#FFFFFF] border border-[#E6D2C0] rounded-md overflow-hidden shadow-2xs"
        >
          <div className="bg-[#FFFBF5] px-3.5 sm:px-4 py-2.5 border-b border-[#F2E4D6] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1.5 text-[11px] sm:text-xs">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#4A2A1C]">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <MapPin size={13} className="text-[#B05A26] shrink-0" />
                <span>
                  {store.address}, {store.city}
                </span>
              </span>
              <span className="inline-flex items-center gap-1 text-[#7A5644]">
                <Clock size={12} className="text-[#B05A26] shrink-0" />
                <span>{store.operatingHours || OPENING_HOURS}</span>
              </span>
            </div>

            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] sm:text-xs text-[#B05A26] hover:text-[#8E431A] font-medium hover:underline shrink-0"
            >
              <Navigation size={12} />
              <span>Open in Google Maps ↗</span>
            </a>
          </div>

          <div
            ref={mapContainerRef}
            className="w-full h-[150px] sm:h-[170px] bg-[#F0F0F0] relative"
          >
            {shouldLoadMap ? (
              <iframe
                title="Baby Shall’s Books & Gifts Malang Map"
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3951.365762088961!2d112.5870094!3d-7.9611005!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e78838281b46057%3A0x8140782a667853fe!2sBaby%20Shall%E2%80%99s%20Books%20%26%20Gifts!5e0!3m2!1sen!2sid!4v1796292602544!5m2!1sen!2sid"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
                className="w-full h-full"
              />
            ) : (
              <div className="w-full h-full bg-[#FFFBF5] flex flex-col items-center justify-center gap-2 px-4 text-center">
                <p className="text-xs text-[#7A5644]">
                  {store.address}, {store.city}
                </p>
                <button
                  type="button"
                  onClick={() => setShouldLoadMap(true)}
                  className="px-3 py-1.5 text-[11px] font-semibold bg-white border border-[#E6D2C0] text-[#4A2A1C] hover:border-[#B05A26] hover:text-[#B05A26] rounded-[2px] transition-colors cursor-pointer"
                >
                  Load Interactive Map
                </button>
              </div>
            )}
          </div>
        </div>

        {/* SECTION 3 · UNBOXED OFFICIAL SOCIAL & PARTNER LOGOS + COPYRIGHT */}
        <div className="pt-5 border-t border-[#E6D2C0] flex flex-col md:flex-row items-center justify-between gap-5 text-xs text-[#7A5644]">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-5 sm:gap-7">
            {/* Social Icons (Clean, Balanced, Zero Boxes) */}
            <div className="flex items-center gap-3">
              <a
                href={`https://wa.me/${waNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1 hover:scale-110 transition-transform"
                aria-label="WhatsApp BabyShalls"
                title="WhatsApp BabyShalls"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-5 h-5 fill-[#25D366]"
                  aria-hidden="true"
                >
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
                <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
                  <defs>
                    <linearGradient
                      id="ig-grad"
                      x1="0%"
                      y1="100%"
                      x2="100%"
                      y2="0%"
                    >
                      <stop offset="0%" stopColor="#FD5949" />
                      <stop offset="50%" stopColor="#D6249F" />
                      <stop offset="100%" stopColor="#285AEB" />
                    </linearGradient>
                  </defs>
                  <path
                    fill="url(#ig-grad)"
                    d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2zm-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6zm9.65 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"
                  />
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
                <svg
                  viewBox="0 0 24 24"
                  className="w-5 h-5 fill-[#111111]"
                  aria-hidden="true"
                >
                  <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07z" />
                </svg>
              </a>
            </div>

            <span
              aria-hidden="true"
              className="hidden sm:block h-4 w-px bg-[#E6D2C0]"
            />

            {/* Official Partner Logos (Balanced Proportions, Unboxed SVGs) */}
            <div className="flex items-center gap-5 flex-wrap justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/partners/midtrans.svg"
                alt="Midtrans Payment"
                className="h-4 sm:h-[18px] w-auto object-contain"
              />

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/partners/rajaongkir.svg"
                alt="RajaOngkir by Komerce"
                className="h-5 sm:h-[22px] w-auto object-contain"
              />

              <span className="inline-flex items-center gap-1.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/partners/binderbyte.svg"
                  alt="BinderByte"
                  className="h-5 sm:h-[22px] w-auto object-contain"
                />
                <span className="font-heading text-xs sm:text-[13px] font-bold tracking-tight text-[#4A2A1C]">
                  BinderByte
                </span>
              </span>
            </div>
          </div>

          <div className="text-center md:text-right text-[11px] text-[#7A5644]">
            <p>&copy; 2026 BabyShalls &bull; Citraland Malang. All rights reserved.</p>
          </div>
        </div>
      </div>
    </footer>
  );
};
