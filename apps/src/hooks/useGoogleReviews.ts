'use client';

import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../lib/query-keys';
import {
  type GoogleReviewItem,
  type GoogleReviewsPayload,
  fetchGoogleReviews,
} from '../services/reviews.service';

export type { GoogleReviewItem, GoogleReviewsPayload };

export function useGoogleReviews() {
  return useQuery<GoogleReviewsPayload>({
    queryKey: queryKeys.reviews.google,
    staleTime: 10 * 60_000,
    retry: 1,
    queryFn: fetchGoogleReviews,
  });
}
