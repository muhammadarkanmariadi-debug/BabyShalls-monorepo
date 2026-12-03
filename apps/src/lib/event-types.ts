export interface PublicEventDto {
  id: string;
  slug: string;
  shortCode?: string | null;
  title: string;
  category: string;
  speaker?: string | null;
  ageRecommendation?: string | null;
  description: string;
  bannerImage: string;
  eventDate: string;
  timeString: string;
  location: string;
  price: number;
  quota: number;
}

