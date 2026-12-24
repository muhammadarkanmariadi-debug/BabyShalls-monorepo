import { Hono } from 'hono';
import { z } from 'zod';
import {
  LogisticsProvider,
  WaybillDeliveryStatus,
} from '@/server/generated/prisma/client';
import { prisma } from '../lib/prisma';
import {
  ALLOWED_COURIERS,
  RAJAONGKIR_DAILY_LIMIT,
  calculateMalangShippingRates,
  getRajaOngkirKeys,
  getTodayDateKey,
} from '../lib/shipping-calculator';
import {
  ensureShippingRegionsSeeded,
  fetchAndPersistLiveRegions,
  shouldTriggerLiveRegionFetch,
} from '../lib/shipping-regions';

const shippingRouter = new Hono();

const BINDERBYTE_BASE_URL = (
  process.env.BINDERBYTE_BASE_URL || 'https://api.binderbyte.com'
).replace(/\/+$/, '');
const BINDERBYTE_API_KEY = (process.env.BINDERBYTE_API_KEY || '').trim();
const BINDERBYTE_TOTAL_QUOTA = 100;

const calculateSchema = z
  .object({
    destinationId: z.string().trim().optional(),
    destinationSubdistrictId: z.coerce.number().int().positive().optional(),
    weightInGrams: z.coerce.number().int().optional(),
    weightGram: z.coerce.number().int().optional(),
    courier: z.string().trim().optional().default('lion:wahana:jne'),
  })
  .superRefine((val, ctx) => {
    const rawWeight = val.weightInGrams ?? val.weightGram;
    if (rawWeight === undefined || !Number.isFinite(rawWeight) || rawWeight < 1 || rawWeight > 50000) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Weight in grams must be an integer between 1 and 50000.',
        path: ['weightInGrams'],
      });
    }
    const destId =
      val.destinationId || (val.destinationSubdistrictId ? String(val.destinationSubdistrictId) : '');
    if (!destId || !/^\d+$/.test(destId)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Valid numeric shipping destinationId is required.',
        path: ['destinationId'],
      });
    }
  });

shippingRouter.get('/regions', async (c) => {
  try {
    await ensureShippingRegionsSeeded();

    const q = (c.req.query('q') || '').trim();
    const whereClause = q
      ? {
          OR: [
            { searchLabel: { contains: q, mode: 'insensitive' as const } },
            { cityName: { contains: q, mode: 'insensitive' as const } },
            { districtName: { contains: q, mode: 'insensitive' as const } },
            { provinceName: { contains: q, mode: 'insensitive' as const } },
            { postalCode: { contains: q, mode: 'insensitive' as const } },
          ],
        }
      : undefined;

    let regions = await prisma.shippingRegion.findMany({
      where: whereClause,
      take: 25,
      orderBy: [{ isOrigin: 'desc' }, { searchLabel: 'asc' }],
    });

    if (shouldTriggerLiveRegionFetch(q, regions.length)) {
      await fetchAndPersistLiveRegions(q, 50);
      regions = await prisma.shippingRegion.findMany({
        where: whereClause,
        take: 25,
        orderBy: [{ isOrigin: 'desc' }, { searchLabel: 'asc' }],
      });
    }

    return c.json(
      { success: true, data: regions },
      200,
      { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load shipping regions.';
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
          error: parsed.error.issues[0]?.message || 'Invalid shipping calculation payload.',
          code: 'VALIDATION_ERROR',
        },
        400
      );
    }

    const destId =
      parsed.data.destinationId ||
      (parsed.data.destinationSubdistrictId ? String(parsed.data.destinationSubdistrictId) : '');
    const weightInGrams = parsed.data.weightInGrams ?? parsed.data.weightGram ?? 0;

    const result = await calculateMalangShippingRates({
      destinationId: destId,
      weightInGrams,
    });

    return c.json({
      success: true,
      ...result,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to calculate shipping rates.';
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
      return c.json({ success: false, error: 'Courier and waybill number are required.' }, 400);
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
          error: 'Binderbyte API key is not configured for automated waybill tracking.',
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
        { success: false, error: json.message || 'Waybill not found or not yet processed by the courier.' },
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
    const message = err instanceof Error ? err.message : 'Failed to track shipment waybill.';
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
    const message = err instanceof Error ? err.message : 'Failed to load logistics quota statistics.';
    return c.json({ success: false, error: message }, 500);
  }
});

export default shippingRouter;
