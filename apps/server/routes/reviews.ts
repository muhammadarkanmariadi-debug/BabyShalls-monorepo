import { Hono } from 'hono';
import { prisma } from '../lib/prisma';

export interface GoogleReviewItem {
  id: string;
  authorName: string;
  authorAvatar?: string | null;
  rating: number;
  text: string;
  relativeTime: string;
  authorUri?: string | null;
}

export interface GoogleReviewsResponse {
  source: 'google_places_api' | 'curated';
  placeName: string;
  rating: number;
  userRatingCount: number;
  googleMapsUri: string;
  reviews: GoogleReviewItem[];
}

interface PlacesApiReview {
  name?: string;
  relativePublishTimeDescription?: string;
  rating?: number;
  text?: { text?: string };
  originalText?: { text?: string };
  authorAttribution?: {
    displayName?: string;
    uri?: string;
    photoUri?: string;
  };
}

interface PlacesApiPlacePayload {
  displayName?: { text?: string };
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
  reviews?: PlacesApiReview[];
}

const DEFAULT_GOOGLE_MAPS_URL =
  'https://www.google.com/maps/search/?api=1&query=Baby+Shall%27s+Books+%26+Gifts+Malang';

const FALLBACK_CURATED_REVIEWS: GoogleReviewItem[] = [
  {
    id: 'curated-1',
    authorName: 'Nadia Kusuma',
    rating: 5,
    relativeTime: 'Recent boutique visit',
    text: 'Such a warm, thoughtfully curated children’s bookstore in Citraland Malang. Our toddler loved exploring the sturdy board books on the reading rug while we picked out Montessori wooden toys and birthday gifts.',
  },
  {
    id: 'curated-2',
    authorName: 'Raka & Maya Pratama',
    rating: 5,
    relativeTime: 'Recent boutique visit',
    text: 'The imported picture books and UV-C sanitized preloved collection are in spotless condition. The staff gave age-matched book recommendations and wrapped our hamper beautifully with a handwritten card.',
  },
  {
    id: 'curated-3',
    authorName: 'Clarissa Wijaya',
    rating: 5,
    relativeTime: 'Recent workshop parent',
    text: 'Our favorite family spot on weekends in Malang! Beyond the wonderful books and non-toxic wooden toys, the weekend storytime and nature craft workshops are always joyful and well-organized.',
  },
];

function parseCuratedReviews(rawJson: string): GoogleReviewItem[] | null {
  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (!Array.isArray(parsed)) return null;
    const valid: GoogleReviewItem[] = [];
    for (let i = 0; i < parsed.length; i += 1) {
      const item = parsed[i] as Record<string, unknown>;
      if (
        item &&
        typeof item.authorName === 'string' &&
        typeof item.text === 'string'
      ) {
        valid.push({
          id: typeof item.id === 'string' ? item.id : `cms-review-${i}`,
          authorName: item.authorName,
          authorAvatar:
            typeof item.authorAvatar === 'string' ? item.authorAvatar : null,
          rating:
            typeof item.rating === 'number'
              ? Math.min(5, Math.max(1, item.rating))
              : 5,
          text: item.text,
          relativeTime:
            typeof item.relativeTime === 'string'
              ? item.relativeTime
              : 'Verified Visitor',
          authorUri: typeof item.authorUri === 'string' ? item.authorUri : null,
        });
      }
    }
    return valid.length > 0 ? valid : null;
  } catch {
    return null;
  }
}

const reviewsRouter = new Hono();

reviewsRouter.get('/google', async (c) => {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY?.trim();
  const placeId = process.env.GOOGLE_PLACE_ID?.trim();

  if (apiKey && placeId) {
    try {
      const url = `https://places.googleapis.com/v1/places/${encodeURIComponent(
        placeId
      )}?languageCode=en`;

      const res = await fetch(url, {
        headers: {
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask':
            'displayName,rating,userRatingCount,googleMapsUri,reviews',
        },
        cache: 'no-store',
      });

      if (res.ok) {
        const place = (await res.json()) as PlacesApiPlacePayload;
        const mappedReviews: GoogleReviewItem[] = Array.isArray(place.reviews)
          ? place.reviews
            .map((rev, idx): GoogleReviewItem | null => {
              const reviewText =
                rev.text?.text || rev.originalText?.text || '';
              if (!reviewText.trim()) return null;
              return {
                id: rev.name || `gplace-${idx}`,
                authorName:
                  rev.authorAttribution?.displayName || 'Google Maps User',
                authorAvatar: rev.authorAttribution?.photoUri || null,
                authorUri: rev.authorAttribution?.uri || null,
                rating:
                  typeof rev.rating === 'number'
                    ? Math.min(5, Math.max(1, rev.rating))
                    : 5,
                text: reviewText.trim(),
                relativeTime:
                  rev.relativePublishTimeDescription || 'Google Maps Review',
              };
            })
            .filter((r): r is GoogleReviewItem => r !== null)
          : [];

        if (mappedReviews.length > 0) {
          c.header(
            'Cache-Control',
            'public, s-maxage=3600, stale-while-revalidate=86400'
          );
          const payload: GoogleReviewsResponse = {
            source: 'google_places_api',
            placeName: place.displayName?.text || "Baby Shall's Books & Gifts",
            rating: typeof place.rating === 'number' ? place.rating : 5.0,
            userRatingCount:
              typeof place.userRatingCount === 'number'
                ? place.userRatingCount
                : mappedReviews.length,
            googleMapsUri: place.googleMapsUri || DEFAULT_GOOGLE_MAPS_URL,
            reviews: mappedReviews,
          };
          return c.json({ success: true, data: payload });
        }
      }
    } catch {
      // Fall back gracefully to curated reviews below
    }
  }

  let curatedReviews = FALLBACK_CURATED_REVIEWS;
  let mapsUri = DEFAULT_GOOGLE_MAPS_URL;

  try {
    const rows = await prisma.siteContent.findMany({
      where: {
        key: { in: ['google_reviews_json', 'store_google_maps_url'] },
      },
    });
    const map = new Map(rows.map((r) => [r.key, r.value]));
    const customJson = map.get('google_reviews_json');
    if (customJson) {
      const parsed = parseCuratedReviews(customJson);
      if (parsed) {
        curatedReviews = parsed;
      }
    }
    const storedMaps = map.get('store_google_maps_url')?.trim();
    if (storedMaps) {
      mapsUri = storedMaps;
    }
  } catch {
    // Graceful fallback if DB is unreachable
  }

  const fallbackPayload: GoogleReviewsResponse = {
    source: 'curated',
    placeName: "Baby Shall's Books & Gifts",
    rating: 5.0,
    userRatingCount: 0,
    googleMapsUri: mapsUri,
    reviews: curatedReviews,
  };

  return c.json({ success: true, data: fallbackPayload });
});

export default reviewsRouter;

