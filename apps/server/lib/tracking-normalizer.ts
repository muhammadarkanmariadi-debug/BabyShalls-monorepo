import {
  LogisticsProvider,
  WaybillDeliveryStatus,
} from '@/server/generated/prisma/client';
import { prisma } from './prisma';
import { ALLOWED_COURIERS, getTodayDateKey } from './shipping-calculator';

const BINDERBYTE_BASE_URL = (
  process.env.BINDERBYTE_BASE_URL || 'https://api.binderbyte.com'
).replace(/\/+$/, '');
const BINDERBYTE_API_KEY = (process.env.BINDERBYTE_API_KEY || '').trim();

export interface NormalizedTrackingCheckpoint {
  timestamp: string;
  rawDate: string;
  date: string;
  status: string;
  message: string;
  description: string;
  location: string;
}

export function parseCourierDateToIso(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Match YYYY-MM-DD HH:mm(:ss)? (BinderByte WIB default format)
  const ymdMatch = trimmed.match(
    /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/
  );
  if (ymdMatch) {
    const [, y, m, d, hh, mm, ss = '00'] = ymdMatch;
    const candidate = new Date(`${y}-${m}-${d}T${hh}:${mm}:${ss}+07:00`);
    return Number.isNaN(candidate.getTime()) ? null : candidate.toISOString();
  }

  // Match DD-MM-YYYY or DD/MM/YYYY with optional HH:mm(:ss)
  const dmyMatch = trimmed.match(
    /^(\d{2})[-/](\d{2})[-/](\d{4})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/
  );
  if (dmyMatch) {
    const [, d, m, y, hh = '00', mm = '00', ss = '00'] = dmyMatch;
    const candidate = new Date(`${y}-${m}-${d}T${hh}:${mm}:${ss}+07:00`);
    return Number.isNaN(candidate.getTime()) ? null : candidate.toISOString();
  }

  // Fallback to native Date parsing (handles ISO 8601 & RFC 2822)
  const parsedMs = Date.parse(trimmed);
  if (!Number.isNaN(parsedMs)) {
    return new Date(parsedMs).toISOString();
  }
  return null;
}

export function inferCheckpointStatus(
  description: string,
  explicitStatus?: string | null
): string {
  const cleanExplicit = typeof explicitStatus === 'string' ? explicitStatus.trim() : '';
  if (cleanExplicit) return cleanExplicit.toUpperCase().replace(/_/g, ' ');

  const text = (description || '').toLowerCase();
  if (
    text.includes('delivered') ||
    text.includes('terkirim') ||
    text.includes('telah diterima') ||
    text.includes('diterima oleh') ||
    /\bpod\b/.test(text) ||
    text.includes('selesai')
  ) {
    return 'DELIVERED';
  }
  if (
    text.includes('with courier') ||
    text.includes('out for delivery') ||
    text.includes('sedang diantar') ||
    text.includes('sedang dikirim ke penerima') ||
    text.includes('proses antar') ||
    text.includes('on delivery')
  ) {
    return 'OUT FOR DELIVERY';
  }
  if (text.includes('return') || text.includes('retur')) {
    return 'RETURNED';
  }
  if (
    text.includes('manifest') ||
    text.includes('pickup') ||
    text.includes('pick up') ||
    text.includes('picked up') ||
    text.includes('drop off') ||
    text.includes('diterima agen') ||
    text.includes('telah dipickup')
  ) {
    return 'PICKED UP';
  }
  return 'IN TRANSIT';
}

export function normalizeTrackingHistory(rawHistory: unknown): NormalizedTrackingCheckpoint[] {
  if (!Array.isArray(rawHistory)) return [];

  return rawHistory
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map((item) => {
      const rawDate = String(item.rawDate ?? item.timestamp ?? item.date ?? '').trim();
      const iso = parseCourierDateToIso(rawDate);
      const message = String(item.message ?? item.description ?? item.desc ?? '').trim();
      const location = String(item.location ?? '').trim();
      const explicitStatus = typeof item.status === 'string' ? item.status : null;
      const status = inferCheckpointStatus(message, explicitStatus);

      return {
        timestamp: iso ?? rawDate,
        rawDate,
        date: rawDate || (iso ?? ''),
        status,
        message: message || status,
        description: message || status,
        location,
      };
    });
}

export function mapBinderbyteStatus(rawStatus?: string): WaybillDeliveryStatus {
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
  if (
    s.includes('ON PROCESS') ||
    s.includes('TRANSIT') ||
    s.includes('MANIFEST') ||
    s.includes('PICKUP')
  ) {
    return WaybillDeliveryStatus.IN_TRANSIT;
  }
  return WaybillDeliveryStatus.UNKNOWN;
}

export type FetchWaybillResult =
  | {
      ok: true;
      data: {
        courier: string;
        courierName: string;
        waybillNumber: string;
        status: WaybillDeliveryStatus;
        isDelivered: boolean;
        fromCache: boolean;
        lastCheckedAt: string;
        nextCheckAfter: string;
        summary?: Record<string, unknown>;
        history: NormalizedTrackingCheckpoint[];
      };
    }
  | { ok: false; status: 400 | 404 | 503; error: string };

/**
 * Shared cache-first + live BinderByte waybill tracker used by both
 * admin (`/shipping/track`) and customer (`/account/orders/:orderNumber/track`).
 */
export async function fetchOrLoadWaybillTracking(params: {
  courier: string;
  waybillNumber: string;
}): Promise<FetchWaybillResult> {
  const courier = params.courier.trim().toLowerCase();
  const waybillNumber = params.waybillNumber.trim();

  if (!courier || !waybillNumber) {
    return { ok: false, status: 400, error: 'Courier and waybill number are required.' };
  }

  const now = new Date();
  const cached = await prisma.waybillTrackingCache.findUnique({
    where: {
      waybill_courier_key: { courier, waybillNumber },
    },
  });

  if (cached && (cached.isDelivered || cached.nextCheckAfter > now)) {
    return {
      ok: true,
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
        history: normalizeTrackingHistory(cached.historyJson),
      },
    };
  }

  if (!BINDERBYTE_API_KEY) {
    return {
      ok: false,
      status: 503,
      error: 'Binderbyte API key is not configured for automated waybill tracking.',
    };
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
    return {
      ok: false,
      status: 404,
      error: json.message || 'Waybill not found or not yet processed by the courier.',
    };
  }

  const mappedStatus = mapBinderbyteStatus(json.data.summary?.status);
  const isDelivered = mappedStatus === WaybillDeliveryStatus.DELIVERED;
  const normalizedHistory = normalizeTrackingHistory(json.data.history || []);
  const summary = {
    receiver: json.data.detail?.receiver || undefined,
    shippedAt: json.data.summary?.date || undefined,
    currentLocation: normalizedHistory[0]?.location || undefined,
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
      historyJson: normalizedHistory as unknown as object,
      lastCheckedAt: now,
      nextCheckAfter,
    },
    create: {
      courier,
      waybillNumber,
      status: mappedStatus,
      isDelivered,
      summaryJson: summary,
      historyJson: normalizedHistory as unknown as object,
      lastCheckedAt: now,
      nextCheckAfter,
    },
  });

  return {
    ok: true,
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
      history: normalizedHistory,
    },
  };
}

