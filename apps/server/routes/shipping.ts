import { Hono } from 'hono';
import { z } from 'zod';
import {
  LogisticsProvider,
  WaybillDeliveryStatus,
} from '@/server/generated/prisma/client';
import { prisma } from '../lib/prisma';
import { getCache, setCache } from '../lib/redis';

const shippingRouter = new Hono();

const ORIGIN_CITY = 'Malang';
const ORIGIN_RAJAONGKIR_ID = (
  process.env.MALANG_ORIGIN_RAJAONGKIR_ID ||
  process.env.ORIGIN_SUBDISTRICT_ID ||
  '46757'
).trim();
const RAJAONGKIR_V2_BASE_URL = (
  process.env.RAJAONGKIR_V2_BASE_URL || 'https://rajaongkir.komerce.id/api/v1'
).replace(/\/+$/, '');
const RAJAONGKIR_DAILY_LIMIT = 100;

const BINDERBYTE_BASE_URL = (
  process.env.BINDERBYTE_BASE_URL || 'https://api.binderbyte.com'
).replace(/\/+$/, '');
const BINDERBYTE_API_KEY = (process.env.BINDERBYTE_API_KEY || '').trim();
const BINDERBYTE_TOTAL_QUOTA = 100;

const ALLOWED_COURIERS: Record<string, string> = {
  lion: 'Lion Parcel',
  wahana: 'Wahana',
  jne: 'JNE',
};

export interface NormalizedShippingRate {
  courierCode: string;
  courierName: string;
  service: string;
  description?: string;
  cost: number;
  etd: string;
}

function getTodayDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function getRajaOngkirKeys(): string[] {
  const raw = process.env.RAJAONGKIR_V2_API_KEYS || process.env.RAJAONGKIR_API_KEY || '';
  return raw
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);
}

function normalizeEtd(etd?: string | null): string {
  if (!etd) return '2-3 Hari';
  const cleaned = etd.replace(/days?/gi, 'Hari').replace(/hari/gi, 'Hari').trim();
  return cleaned.toLowerCase().includes('hari') ? cleaned : `${cleaned} Hari`;
}

function buildFallbackRates(weightInGrams: number): NormalizedShippingRate[] {
  const baseKg = Math.max(1, Math.ceil(weightInGrams / 1000));
  return [
    {
      courierCode: 'lion',
      courierName: 'Lion Parcel',
      service: 'REGPACK',
      description: 'Estimasi Pengiriman Reguler',
      cost: 16000 * baseKg,
      etd: '2-3 Hari',
    },
    {
      courierCode: 'wahana',
      courierName: 'Wahana',
      service: 'Ekonomis',
      description: 'Estimasi Pengiriman Hemat',
      cost: 13000 * baseKg,
      etd: '3-4 Hari',
    },
    {
      courierCode: 'jne',
      courierName: 'JNE',
      service: 'REG',
      description: 'Estimasi Layanan Reguler',
      cost: 18000 * baseKg,
      etd: '2-3 Hari',
    },
  ];
}

const calculateSchema = z.object({
  destinationId: z.string().trim().min(1).optional(),
  destinationSubdistrictId: z.coerce.number().int().positive().optional(),
  weightInGrams: z.coerce.number().int().min(1).max(50000),
  courier: z.string().trim().optional().default('lion:wahana:jne'),
});

shippingRouter.get('/regions', async (c) => {
  try {
    const q = (c.req.query('q') || '').trim();
    const regions = await prisma.shippingRegion.findMany({
      where: q
        ? {
            OR: [
              { searchLabel: { contains: q, mode: 'insensitive' } },
              { cityName: { contains: q, mode: 'insensitive' } },
              { districtName: { contains: q, mode: 'insensitive' } },
            ],
          }
        : undefined,
      take: 25,
      orderBy: { searchLabel: 'asc' },
    });

    return c.json(
      { success: true, data: regions },
      200,
      { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal memuat daftar wilayah pengiriman.';
    return c.json({ success: false, error: message }, 500);
  }
});

shippingRouter.post('/calculate', async (c) => {
  try {
    const body = await c.req.json();
    const parsed = calculateSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Data perhitungan ongkir tidak valid.',
          code: 'VALIDATION_ERROR',
        },
        400
      );
    }

    const destId =
      parsed.data.destinationId ||
      (parsed.data.destinationSubdistrictId ? String(parsed.data.destinationSubdistrictId) : '');
    if (!destId) {
      return c.json(
        { success: false, error: 'Wilayah tujuan wajib dipilih.', code: 'VALIDATION_ERROR' },
        400
      );
    }

    const roundedKg = Math.max(1, Math.ceil(parsed.data.weightInGrams / 1000));
    const normalizedWeight = roundedKg * 1000;
    const courierScope = 'lion:wahana:jne';
    const redisKey = `shipping:rates:v4:${ORIGIN_RAJAONGKIR_ID}:${destId}:${normalizedWeight}:${courierScope}`;

    // 1. Check Redis cache first
    const redisCached = await getCache<{
      rates: NormalizedShippingRate[];
      providerUsed: 'RAJAONGKIR_V2' | 'BINDERBYTE' | 'ESTIMATED_LOCAL';
    }>(redisKey);
    if (redisCached?.rates?.length) {
      return c.json({
        success: true,
        origin: `${ORIGIN_CITY} (Jl. Cempaka No. 12)`,
        destinationId: destId,
        weightInGrams: normalizedWeight,
        providerUsed: redisCached.providerUsed,
        isFromCache: true,
        rates: redisCached.rates,
      });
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
      const cachedRates = dbCached.ratesJson as unknown as NormalizedShippingRate[];
      if (Array.isArray(cachedRates) && cachedRates.length > 0) {
        await setCache(
          redisKey,
          { rates: cachedRates, providerUsed: 'RAJAONGKIR_V2' },
          3600
        );
        return c.json({
          success: true,
          origin: `${ORIGIN_CITY} (Jl. Cempaka No. 12)`,
          destinationId: destId,
          weightInGrams: normalizedWeight,
          providerUsed: 'RAJAONGKIR_V2' as const,
          isFromCache: true,
          rates: cachedRates,
        });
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

          const res = await fetch(`${RAJAONGKIR_V2_BASE_URL}/calculate/district/domestic-cost`, {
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
          rates = rawList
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

    return c.json({
      success: true,
      origin: `${ORIGIN_CITY} (Jl. Cempaka No. 12)`,
      destinationId: destId,
      weightInGrams: normalizedWeight,
      providerUsed,
      isFromCache: false,
      rates,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal menghitung ongkos kirim.';
    return c.json({ success: false, error: message }, 500);
  }
});

function mapBinderbyteStatus(rawStatus?: string): WaybillDeliveryStatus {
  const s = (rawStatus || '').toUpperCase();
  if (s.includes('DELIVERED') || s.includes('TERKIRIM') || s.includes('SELESAI')) {
    return WaybillDeliveryStatus.DELIVERED;
  }
  if (s.includes('WITH COURIER') || s.includes('ANTAR') || s.includes('OUT FOR DELIVERY')) {
    return WaybillDeliveryStatus.OUT_FOR_DELIVERY;
  }
  if (s.includes('RETURN') || s.includes('RETUR')) {
    return WaybillDeliveryStatus.RETURNED;
  }
  if (s.includes('ON PROCESS') || s.includes('TRANSIT') || s.includes('MANIFEST') || s.includes('PICKUP')) {
    return WaybillDeliveryStatus.IN_TRANSIT;
  }
  return WaybillDeliveryStatus.UNKNOWN;
}

shippingRouter.get('/track/:courier/:waybillNumber', async (c) => {
  try {
    const courier = c.req.param('courier').trim().toLowerCase();
    const waybillNumber = c.req.param('waybillNumber').trim();

    if (!courier || !waybillNumber) {
      return c.json({ success: false, error: 'Kurir dan nomor resi wajib diisi.' }, 400);
    }

    const now = new Date();
    const cached = await prisma.waybillTrackingCache.findUnique({
      where: {
        waybill_courier_key: { courier, waybillNumber },
      },
    });

    if (cached && (cached.isDelivered || cached.nextCheckAfter > now)) {
      return c.json({
        success: true,
        data: {
          courier: cached.courier,
          courierName: ALLOWED_COURIERS[courier] || courier.toUpperCase(),
          waybillNumber: cached.waybillNumber,
          status: cached.status,
          isDelivered: cached.isDelivered,
          fromCache: true,
          lastCheckedAt: cached.lastCheckedAt.toISOString(),
          nextCheckAfter: cached.nextCheckAfter.toISOString(),
          summary: (cached.summaryJson as Record<string, unknown>) || undefined,
          history: (cached.historyJson as unknown[]) || [],
        },
      });
    }

    if (!BINDERBYTE_API_KEY) {
      return c.json(
        {
          success: false,
          error: 'API Key Binderbyte belum dikonfigurasi untuk pelacakan resi otomatis.',
        },
        503
      );
    }

    const url = `${BINDERBYTE_BASE_URL}/v1/track?api_key=${encodeURIComponent(
      BINDERBYTE_API_KEY
    )}&courier=${encodeURIComponent(courier)}&awb=${encodeURIComponent(waybillNumber)}`;

    const res = await fetch(url);
    const json = (await res.json().catch(() => ({}))) as {
      status?: number;
      message?: string;
      data?: {
        summary?: { status?: string; date?: string; desc?: string };
        detail?: { receiver?: string; shipped_at?: string };
        history?: Array<{ date?: string; desc?: string; location?: string }>;
      };
    };

    const dateKey = getTodayDateKey();
    await prisma.logisticsApiUsageLog.upsert({
      where: {
        usage_date_provider_key: {
          dateKey,
          provider: LogisticsProvider.BINDERBYTE,
          keyAlias: 'DEFAULT',
        },
      },
      update: {
        hitCount: { increment: 1 },
        lastError: res.ok && json.status === 200 ? null : json.message || `HTTP ${res.status}`,
      },
      create: {
        dateKey,
        provider: LogisticsProvider.BINDERBYTE,
        keyAlias: 'DEFAULT',
        hitCount: 1,
        lastError: res.ok && json.status === 200 ? null : json.message || `HTTP ${res.status}`,
      },
    });

    if (!res.ok || json.status !== 200 || !json.data) {
      return c.json(
        { success: false, error: json.message || 'Resi tidak ditemukan atau belum diproses kurir.' },
        404
      );
    }

    const mappedStatus = mapBinderbyteStatus(json.data.summary?.status);
    const isDelivered = mappedStatus === WaybillDeliveryStatus.DELIVERED;
    const history = (json.data.history || []).map((h) => ({
      date: h.date || '',
      description: h.desc || '',
      location: h.location || '',
    }));
    const summary = {
      receiver: json.data.detail?.receiver || undefined,
      shippedAt: json.data.summary?.date || undefined,
      currentLocation: history[0]?.location || undefined,
    };
    const nextCheckAfter = new Date(Date.now() + 2 * 60 * 60 * 1000);

    await prisma.waybillTrackingCache.upsert({
      where: {
        waybill_courier_key: { courier, waybillNumber },
      },
      update: {
        status: mappedStatus,
        isDelivered,
        summaryJson: summary,
        historyJson: history,
        lastCheckedAt: now,
        nextCheckAfter,
      },
      create: {
        courier,
        waybillNumber,
        status: mappedStatus,
        isDelivered,
        summaryJson: summary,
        historyJson: history,
        lastCheckedAt: now,
        nextCheckAfter,
      },
    });

    return c.json({
      success: true,
      data: {
        courier,
        courierName: ALLOWED_COURIERS[courier] || courier.toUpperCase(),
        waybillNumber,
        status: mappedStatus,
        isDelivered,
        fromCache: false,
        lastCheckedAt: now.toISOString(),
        nextCheckAfter: nextCheckAfter.toISOString(),
        summary,
        history,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal melacak resi pengiriman.';
    return c.json({ success: false, error: message }, 500);
  }
});

shippingRouter.get('/quota', async (c) => {
  try {
    const dateKey = getTodayDateKey();
    const keys = getRajaOngkirKeys();
    const logs = await prisma.logisticsApiUsageLog.findMany({
      where: { dateKey },
    });

    const rajaOngkirKeys = keys.map((_, idx) => {
      const alias = `KEY_${idx + 1}`;
      const found = logs.find(
        (l) => l.provider === LogisticsProvider.RAJAONGKIR_V2 && l.keyAlias === alias
      );
      return {
        keyAlias: alias,
        hitCount: found?.hitCount || 0,
        isExhausted: found?.isExhausted || false,
      };
    });

    const binderLog = logs.find(
      (l) => l.provider === LogisticsProvider.BINDERBYTE && l.keyAlias === 'DEFAULT'
    );
    const binderUsed = binderLog?.hitCount || 0;

    return c.json({
      success: true,
      data: {
        dateKey,
        rajaOngkirDailyLimitPerKey: RAJAONGKIR_DAILY_LIMIT,
        rajaOngkirKeys,
        binderByte: {
          totalQuota: BINDERBYTE_TOTAL_QUOTA,
          used: binderUsed,
          remaining: Math.max(0, BINDERBYTE_TOTAL_QUOTA - binderUsed),
        },
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal memuat statistik kuota logistik.';
    return c.json({ success: false, error: message }, 500);
  }
});

export default shippingRouter;
