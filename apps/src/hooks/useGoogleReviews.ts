'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../lib/axios';

export interface GoogleReviewItem {
  id: string;
  authorName: string;
  authorAvatar?: string | null;
  rating: number;
  text: string;
  relativeTime: string;
  authorUri?: string | null;
}

export interface GoogleReviewsPayload {
  source: 'google_places_api' | 'curated';
  placeName: string;
  rating: number;
  userRatingCount: number;
  googleMapsUri: string;
  reviews: GoogleReviewItem[];
}

export function useGoogleReviews() {
  return useQuery<GoogleReviewsPayload>({
    queryKey: ['google-reviews'],
    staleTime: 10 * 60_000,
    retry: 1,
    queryFn: async () => {
      const res = await apiClient.get<{
        success: boolean;
        data: GoogleReviewsPayload;
      }>('/reviews/google');
      return res.data.data;
    },
  });
}

