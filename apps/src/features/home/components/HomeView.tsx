'use client';

import React, { useState } from 'react';
import { HeroSection } from '@/components/home/HeroSection';
import { NewArrivalsSection } from '@/components/home/NewArrivalsSection';
import { CampaignBanner } from '@/components/home/CampaignBanner';
import { BannerHampers } from '@/components/home/BannerHampers';
import { UpcomingEventsSection } from '@/components/home/UpcomingEventsSection';
import { GoogleReviewsSection } from '@/components/common/GoogleReviewsSection';
import { RequestAndVisitSection } from '@/components/home/RequestAndVisitSection';
import { Product } from '@/types';
import { PublicEventDto } from '@/lib/event-types';

interface HomeViewProps {
  initialProducts?: Product[];
  initialEvents?: PublicEventDto[];
}

export function HomeView({ initialProducts, initialEvents }: HomeViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const handleCategorySelect = (category: string) => {
    setSelectedCategory(category);
    const catalogEl = document.getElementById('catalog');
    if (catalogEl) {
      catalogEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#4A2A1C] flex flex-col justify-between selection:bg-[#B05A26]/15 selection:text-[#B05A26] w-full font-sans">
      <div className="w-full flex-grow overflow-x-clip">
        <HeroSection />
        <NewArrivalsSection initialCategory={selectedCategory} initialProducts={initialProducts} />
        <CampaignBanner onShopAllClick={() => handleCategorySelect('All')} />
        <BannerHampers />
        <UpcomingEventsSection initialEvents={initialEvents} />
        <GoogleReviewsSection variant="home" />
        <RequestAndVisitSection />
      </div>
    </div>
  );
}
