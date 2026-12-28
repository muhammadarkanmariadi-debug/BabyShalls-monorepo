import { LogisticsProvider } from '@/server/generated/prisma/client';
import { prisma } from './prisma';
import { getCache, setCache } from './redis';

export const ORIGIN_CITY = 'Malang';
export const ORIGIN_RAJAONGKIR_ID = (
  process.env.MALANG_ORIGIN_RAJAONGKIR_ID ||
  process.env.ORIGIN_SUBDISTRICT_ID ||
  '46757'
).trim();

export const RAJAONGKIR_V2_BASE_URL = (
  process.env.RAJAONGKIR_V2_BASE_URL || 'https://rajaongkir.komerce.id/api/v1'
).replace(/\/+$/, '');
export const RAJAONGKIR_DAILY_LIMIT = 100;

export const ALLOWED_COURIERS: Record<string, string> = {
  jnt: 'J&T Express',
  jne: 'JNE',
  wahana: 'Wahana',
  lion: 'Lion Parcel',
};

const EXCLUDED_SERVICE_PATTERN =
  /\b(NEXT[\s_-]*DAY|SAME[\s_-]*DAY|INSTANT|ONEPACK|BOSSPACK|YES|CTCYES|SS|SPS|VIPPACK|INTERPACK|OTOPACK|DOCUPACK|MOTOR|MOBIL|TOWING)\b/i;

/**
 * Allows only popular Regular, Economy, and Cargo services for JNE, Lion Parcel, and Wahana,
 * excluding Next Day, Same Day, Instant, and specialty vehicle/document services.
 */
export function isAllowedShippingService(
  courierCode: string,
  service?: string | null,
  description?: string | null
): boolean {
  const code = courierCode.trim().toLowerCase();
  const svc = (service || '').trim().toUpperCase();
  const desc = (description || '').trim();
  const combined = `${svc} ${desc}`.trim();

  if (!svc) return false;
  if (EXCLUDED_SERVICE_PATTERN.test(combined)) return false;

  if (code === 'jnt') {
    return /^(EZ|ECO|REG|J&T\s*CARGO|CARGO)$/i.test(svc);
  }

  if (code === 'jne') {
    if (/JTR\s*[<>]/i.test(svc)) return false;
    return /^(REG|OKE|CTC)(\d+)?$|^JTR$/.test(svc);
  }

  if (code === 'lion') {
    return /^(REGPACK|JAGOPACK|BIGPACK)$/.test(svc);
  }

  if (code === 'wahana') {
    return /^(EKONOMIS|EXPRESS|NORMAL|KARGO|CARGO)(\b|\s|$)/.test(svc);
  }

  return false;
}

export function filterPopularShippingRates(
  rates: NormalizedShippingRate[]
): NormalizedShippingRate[] {
  return rates.filter(
    (r) => r.cost > 0 && isAllowedShippingService(r.courierCode, r.service, r.description)
  );
}

export interface NormalizedShippingRate {
  courierCode: string;
  courierName: string;
  service: string;
  description?: string;
  cost: number;
  etd: string;
}

export interface CalculatedShippingRates {
  origin: string;
  destinationId: string;
  weightInGrams: number;
  providerUsed: 'RAJAONGKIR_V2' | 'BINDERBYTE' | 'ESTIMATED_LOCAL';
  isFromCache: boolean;
  rates: NormalizedShippingRate[];
}

export class ShippingResolutionError extends Error {
  public readonly status = 400;
  public readonly code = 'VALIDATION_ERROR';

  constructor(message: string) {
    super(message);
    this.name = 'ShippingResolutionError';
  }
}

export function getTodayDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getRajaOngkirKeys(): string[] {
  const raw = process.env.RAJAONGKIR_V2_API_KEYS || process.env.RAJAONGKIR_API_KEY || '';
  return raw
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);
}

export function normalizeEtd(etd?: string | null): string {
  if (!etd) return '2-3 days';
  const cleaned = etd.replace(/days?/gi, 'days').replace(/hari/gi, 'days').trim();
  return cleaned.toLowerCase().includes('day') ? cleaned : `${cleaned} days`;
}

export function buildFallbackRates(weightInGrams: number): NormalizedShippingRate[] {
  const baseKg = Math.max(1, Math.ceil(Math.max(1, weightInGrams) / 1000));
  return [
    {
      courierCode: 'jnt',
      courierName: 'J&T Express',
      service: 'EZ',
      description: 'Estimated Regular Delivery',
      cost: 15000 * baseKg,
      etd: '2-3 days',
    },
    {
      courierCode: 'lion',
      courierName: 'Lion Parcel',
      service: 'REGPACK',
      description: 'Estimated Regular Delivery',
      cost: 16000 * baseKg,
      etd: '2-3 days',
    },
    {
      courierCode: 'wahana',
      courierName: 'Wahana',
      service: 'Ekonomis',
      description: 'Estimated Economy Delivery',
      cost: 13000 * baseKg,
      etd: '3-4 days',
    },
    {
      courierCode: 'jne',
      courierName: 'JNE',
      service: 'REG',
      description: 'Estimated Regular Service',
      cost: 18000 * baseKg,
      etd: '2-3 days',
    },
  ];
}

/**
 * Calculates shipping rates locked to Malang origin using Redis, DB cache, RajaOngkir V2, and local fallback.
 */
export async function calculateMalangShippingRates(params: {
  destinationId: string;
  weightInGrams: number;
}): Promise<CalculatedShippingRates> {
  const destId = params.destinationId.trim();
  const roundedKg = Math.max(1, Math.ceil(Math.max(1, params.weightInGrams) / 1000));
  const normalizedWeight = roundedKg * 1000;
  const courierScope = 'jnt:jne:wahana:lion';
  const originLabel = `${ORIGIN_CITY} (Jl. Cempaka No. 12)`;
  const redisKey = `shipping:rates:v6:${ORIGIN_RAJAONGKIR_ID}:${destId}:${normalizedWeight}:${courierScope}`;

  // 1. Check Redis cache first
  const redisCached = await getCache<{
    rates: NormalizedShippingRate[];
    providerUsed: 'RAJAONGKIR_V2' | 'BINDERBYTE' | 'ESTIMATED_LOCAL';
  }>(redisKey);
  if (redisCached?.rates?.length) {
    return {
      origin: originLabel,
      destinationId: destId,
      weightInGrams: normalizedWeight,
      providerUsed: redisCached.providerUsed,
      isFromCache: true,
      rates: redisCached.rates,
    };
  }

  // 2. Check PostgreSQL ShippingRateCache
  const now = new Date();
  const dbCached = await prisma.shippingRateCache.findUnique({
    where: {
      rate_cache_key: {
        originId: ORIGIN_RAJAONGKIR_ID,
        destinationId: destId,
        weightGram: normalizedWeight,
        courier: courierScope,
      },
    },
  });
  if (dbCached && dbCached.expiresAt > now) {
    const cachedRates = filterPopularShippingRates(
      Array.isArray(dbCached.ratesJson)
        ? (dbCached.ratesJson as unknown as NormalizedShippingRate[])
        : []
    );
    if (cachedRates.length > 0) {
      await setCache(redisKey, { rates: cachedRates, providerUsed: 'RAJAONGKIR_V2' }, 3600);
      return {
        origin: originLabel,
        destinationId: destId,
        weightInGrams: normalizedWeight,
        providerUsed: 'RAJAONGKIR_V2',
        isFromCache: true,
        rates: cachedRates,
      };
    }
  }

  // 3. Call RajaOngkir V2 API with key rotation
  const keys = getRajaOngkirKeys();
  const dateKey = getTodayDateKey();
  let rates: NormalizedShippingRate[] = [];
  let providerUsed: 'RAJAONGKIR_V2' | 'ESTIMATED_LOCAL' = 'ESTIMATED_LOCAL';

  if (keys.length > 0) {
    const usageLogs = await prisma.logisticsApiUsageLog.findMany({
      where: { dateKey, provider: LogisticsProvider.RAJAONGKIR_V2 },
    });

    for (let i = 0; i < keys.length; i++) {
      const keyAlias = `KEY_${i + 1}`;
      const log = usageLogs.find((u) => u.keyAlias === keyAlias);
      if (log?.isExhausted) continue;

      try {
        const form = new URLSearchParams({
          origin: ORIGIN_RAJAONGKIR_ID,
          destination: destId,
          weight: String(normalizedWeight),
          courier: courierScope,
          price: 'lowest',
        });

        const res = await fetch(`${RAJAONGKIR_V2_BASE_URL}/calculate/domestic-cost`, {
          method: 'POST',
          headers: {
            key: keys[i],
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: form.toString(),
        });

        const json = (await res.json().catch(() => ({}))) as {
          meta?: { code?: number; message?: string; status?: string };
          data?: Array<{
            name?: string;
            code?: string;
            service?: string;
            description?: string;
            cost?: number;
            etd?: string;
          }>;
        };

        const isRateLimited = res.status === 429 || json?.meta?.code === 429;
        await prisma.logisticsApiUsageLog.upsert({
          where: {
            usage_date_provider_key: {
              dateKey,
              provider: LogisticsProvider.RAJAONGKIR_V2,
              keyAlias,
            },
          },
          update: {
            hitCount: { increment: 1 },
            isExhausted: isRateLimited || (log ? log.hitCount + 1 >= RAJAONGKIR_DAILY_LIMIT : false),
            lastError: !res.ok ? json?.meta?.message || `HTTP ${res.status}` : null,
          },
          create: {
            dateKey,
            provider: LogisticsProvider.RAJAONGKIR_V2,
            keyAlias,
            hitCount: 1,
            isExhausted: isRateLimited,
            lastError: !res.ok ? json?.meta?.message || `HTTP ${res.status}` : null,
          },
        });

        if (!res.ok) {
          console.warn(`⚠️ RajaOngkir V2 (${keyAlias}) HTTP ${res.status}:`, json?.meta?.message);
          continue;
        }

        const rawList = Array.isArray(json?.data) ? json.data : [];
        const normalizedRates = rawList
          .map((item): NormalizedShippingRate | null => {
            const rawCode = (item.code || item.name || '').toLowerCase();
            const matchedKey = Object.keys(ALLOWED_COURIERS).find(
              (k) => rawCode === k || rawCode.includes(k)
            );
            if (!matchedKey) return null;
            return {
              courierCode: matchedKey,
              courierName: ALLOWED_COURIERS[matchedKey],
              service: item.service || 'REG',
              description: item.description || item.name || undefined,
              cost: Number(item.cost || 0),
              etd: normalizeEtd(item.etd),
            };
          })
          .filter((x): x is NormalizedShippingRate => x !== null && x.cost > 0);
        rates = filterPopularShippingRates(normalizedRates);

        if (rates.length > 0) {
          providerUsed = 'RAJAONGKIR_V2';
          break;
        }
      } catch (err) {
        console.warn(`⚠️ RajaOngkir V2 (${keyAlias}) error:`, err);
      }
    }
  }

  if (rates.length === 0) {
    rates = buildFallbackRates(normalizedWeight);
    providerUsed = 'ESTIMATED_LOCAL';
  } else {
    // Persist to PostgreSQL ShippingRateCache (24h) + Redis (1h)
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await prisma.shippingRateCache.upsert({
      where: {
        rate_cache_key: {
          originId: ORIGIN_RAJAONGKIR_ID,
          destinationId: destId,
          weightGram: normalizedWeight,
          courier: courierScope,
        },
      },
      update: {
        provider: LogisticsProvider.RAJAONGKIR_V2,
        ratesJson: rates as unknown as object,
        expiresAt,
      },
      create: {
        originId: ORIGIN_RAJAONGKIR_ID,
        destinationId: destId,
        weightGram: normalizedWeight,
        courier: courierScope,
        provider: LogisticsProvider.RAJAONGKIR_V2,
        ratesJson: rates as unknown as object,
        expiresAt,
      },
    });
    await setCache(redisKey, { rates, providerUsed }, 3600);
  }

  return {
    origin: originLabel,
    destinationId: destId,
    weightInGrams: normalizedWeight,
    providerUsed,
    isFromCache: false,
    rates,
  };
}

/**
 * Resolves authoritative server-side shipping cost for checkout, preventing client-side price tampering.
 */
export async function resolveAuthoritativeShippingCost(
  params: {
    courierCode: string;
    courierService: string;
    destinationId?: string | null;
    totalWeightGrams: number;
  },
  rateCalculator: (args: {
    destinationId: string;
    weightInGrams: number;
  }) => Promise<CalculatedShippingRates> = calculateMalangShippingRates
): Promise<{
  courierCode: string;
  courierService: string;
  shippingCost: number;
}> {
  const normalizedCourier = params.courierCode.trim().toLowerCase();
  const normalizedService = params.courierService.trim();

  if (normalizedCourier === 'pickup') {
    return {
      courierCode: 'pickup',
      courierService: 'SELF_PICKUP',
      shippingCost: 0,
    };
  }

  const destId = (params.destinationId || '').trim();
  if (!destId) {
    throw new ShippingResolutionError(
      'Shipping destination district is required for courier delivery.'
    );
  }

  const calculated = await rateCalculator({
    destinationId: destId,
    weightInGrams: Math.max(1, params.totalWeightGrams),
  });

  const matched = calculated.rates.find(
    (r) =>
      r.courierCode.toLowerCase() === normalizedCourier &&
      r.service.toLowerCase() === normalizedService.toLowerCase()
  );

  if (!matched) {
    throw new ShippingResolutionError(
      `Selected shipping service "${params.courierCode} (${params.courierService})" is unavailable for this destination.`
    );
  }

  return {
    courierCode: matched.courierCode,
    courierService: matched.service,
    shippingCost: matched.cost,
  };
}

