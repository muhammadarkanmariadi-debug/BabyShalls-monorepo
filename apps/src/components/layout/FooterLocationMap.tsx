'use client';

import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Clock, Navigation } from 'lucide-react';

interface FooterLocationMapProps {
  address: string;
  city: string;
  operatingHours: string;
  mapsUrl: string;
}

/** Lazy-loaded Kota Malang boutique location card & Google Maps embed. */
export const FooterLocationMap: React.FC<FooterLocationMapProps> = ({
  address,
  city,
  operatingHours,
  mapsUrl,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const [shouldLoadMap, setShouldLoadMap] = useState(false);

  useEffect(() => {
    const el = mapContainerRef.current;
    if (!el || shouldLoadMap) return;
    if (typeof IntersectionObserver === 'undefined') {
      const id = window.setTimeout(() => setShouldLoadMap(true), 0);
      return () => window.clearTimeout(id);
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

  return (
    <div id="lokasi" className="mb-6 bg-[#FFFFFF] border border-[#E6D2C0] rounded-md overflow-hidden shadow-2xs">
      <div className="bg-white px-3.5 sm:px-4 py-2.5 border-b border-[#F2E4D6] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1.5 text-[11px] sm:text-xs">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#4A2A1C]">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <MapPin size={13} className="text-[#B05A26] shrink-0" />
            <span>
              {address}, {city}
            </span>
          </span>
          <span className="inline-flex items-center gap-1 text-[#7A5644]">
            <Clock size={12} className="text-[#B05A26] shrink-0" />
            <span>{operatingHours}</span>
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

      <div ref={mapContainerRef} className="w-full h-[150px] sm:h-[170px] bg-[#FFFBF5] relative">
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
              {address}, {city}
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
  );
};

