import { Hono } from 'hono';
import { z } from 'zod';
import { LogisticsProvider } from '@/server/generated/prisma/client';
import { prisma } from '../lib/prisma';
import {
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
import { fetchOrLoadWaybillTracking } from '../lib/tracking-normalizer';

const shippingRouter = new Hono();

const BINDERBYTE_TOTAL_QUOTA = 100;

const calculateSchema = z
  .object({
    destinationId: z.string().trim().optional(),
    destinationSubdistrictId: z.coerce.number().int().positive().optional(),
    weightInGrams: z.coerce.number().int().optional(),
    weightGram: z.coerce.number().int().optional(),
    courier: z.string().trim().optional().default('jnt:jne:wahana:lion'),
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

shippingRouter.get('/track/:courier/:waybillNumber', async (c) => {
  try {
    const result = await fetchOrLoadWaybillTracking({
      courier: c.req.param('courier'),
      waybillNumber: c.req.param('waybillNumber'),
    });
    if (!result.ok) {
      return c.json({ success: false, error: result.error }, result.status);
    }
    return c.json({ success: true, data: result.data });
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
