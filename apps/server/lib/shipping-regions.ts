import fs from 'node:fs';
import path from 'node:path';
import { LogisticsProvider } from '@/server/generated/prisma/client';
import { getCache, setCache } from './redis';
import { prisma } from './prisma';
import {
  getRajaOngkirKeys,
  getTodayDateKey,
  ORIGIN_RAJAONGKIR_ID,
  RAJAONGKIR_DAILY_LIMIT,
  RAJAONGKIR_V2_BASE_URL,
} from './shipping-calculator';
import defaultBackupData from '../../prisma/data/shipping-regions-backup.json';

export interface ShippingRegionSeedRecord {
  rajaongkirId: string;
  provinceName: string;
  cityName: string;
  districtName: string;
  postalCode: string | null;
  binderbyteCode: string | null;
  searchLabel: string;
  isOrigin: boolean;
}

export interface RajaOngkirDestinationRaw {
  id?: string | number;
  label?: string;
  province_name?: string;
  city_name?: string;
  district_name?: string;
  subdistrict_name?: string;
  zip_code?: string;
}

const UPPERCASE_WORDS = new Set(['DKI', 'DI', 'DIY', 'NTB', 'NTT', 'II', 'III', 'IV']);

export const LIVE_REGION_FETCH_THRESHOLD = 5;
export const LIVE_REGION_FETCH_COOLDOWN_SECONDS = 24 * 60 * 60;

const LIVE_SEARCH_COOLDOWN_MAX_ENTRIES = 2000;
const liveSearchCooldownFallback = new Map<string, number>();

export function normalizeRegionSearchQuery(query: string): string {
  return query.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function shouldTriggerLiveRegionFetch(
  query: string,
  localMatchCount: number,
  threshold = LIVE_REGION_FETCH_THRESHOLD
): boolean {
  return normalizeRegionSearchQuery(query).length >= 3 && localMatchCount < threshold;
}

export function clearLiveRegionFetchCooldownForTests(): void {
  liveSearchCooldownFallback.clear();
}

function buildLiveSearchCooldownKey(normalizedQuery: string): string {
  return `shipping:live-search:${normalizedQuery}`;
}

function pruneLiveSearchCooldownFallback(now: number): void {
  if (liveSearchCooldownFallback.size <= LIVE_SEARCH_COOLDOWN_MAX_ENTRIES) return;
  for (const [key, expiresAt] of liveSearchCooldownFallback.entries()) {
    if (expiresAt <= now) {
      liveSearchCooldownFallback.delete(key);
    }
  }
  while (liveSearchCooldownFallback.size > LIVE_SEARCH_COOLDOWN_MAX_ENTRIES) {
    const oldestKey = liveSearchCooldownFallback.keys().next().value;
    if (!oldestKey) break;
    liveSearchCooldownFallback.delete(oldestKey);
  }
}

async function hasRecentLiveRegionFetch(normalizedQuery: string): Promise<boolean> {
  const now = Date.now();
  const cachedExpiry = liveSearchCooldownFallback.get(normalizedQuery);
  if (cachedExpiry !== undefined) {
    if (cachedExpiry > now) return true;
    liveSearchCooldownFallback.delete(normalizedQuery);
  }

  const cacheKey = buildLiveSearchCooldownKey(normalizedQuery);
  const cachedRedis = await getCache<boolean>(cacheKey);
  if (cachedRedis) {
    liveSearchCooldownFallback.set(
      normalizedQuery,
      now + LIVE_REGION_FETCH_COOLDOWN_SECONDS * 1000
    );
    pruneLiveSearchCooldownFallback(now);
    return true;
  }

  return false;
}

async function markLiveRegionFetch(normalizedQuery: string): Promise<void> {
  const now = Date.now();
  const cacheKey = buildLiveSearchCooldownKey(normalizedQuery);
  liveSearchCooldownFallback.set(
    normalizedQuery,
    now + LIVE_REGION_FETCH_COOLDOWN_SECONDS * 1000
  );
  pruneLiveSearchCooldownFallback(now);
  await setCache(cacheKey, true, LIVE_REGION_FETCH_COOLDOWN_SECONDS);
}

export function resolveShippingBackupPath(): string {
  const cwd = process.cwd();
  const candidates = [
    path.join(cwd, 'prisma', 'data', 'shipping-regions-backup.json'),
    path.join(cwd, 'apps', 'prisma', 'data', 'shipping-regions-backup.json'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(/*turbopackIgnore: true*/ candidate)) {
      return candidate;
    }
  }
  const hasAppsPrisma = fs.existsSync(/*turbopackIgnore: true*/ path.join(cwd, 'apps', 'prisma'));
  return hasAppsPrisma ? candidates[1] : candidates[0];
}

export const SHIPPING_REGIONS_BACKUP_PATH = resolveShippingBackupPath();

export function toTitleCase(raw: string): string {
  return raw
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      const upper = word.toUpperCase();
      if (UPPERCASE_WORDS.has(upper)) return upper;
      return upper.charAt(0) + upper.slice(1).toLowerCase();
    })
    .join(' ');
}

export function normalizeRajaOngkirDestination(
  raw: RajaOngkirDestinationRaw
): ShippingRegionSeedRecord | null {
  const id = String(raw.id ?? '').trim();
  if (!id) return null;

  const provinceName = toTitleCase(String(raw.province_name || ''));
  const cityName = toTitleCase(String(raw.city_name || ''));
  const district = toTitleCase(String(raw.district_name || ''));
  const subdistrict = toTitleCase(String(raw.subdistrict_name || ''));

  const districtName =
    subdistrict && district && subdistrict.toLowerCase() !== district.toLowerCase()
      ? `${subdistrict} (${district})`
      : district || subdistrict || cityName;

  if (!cityName || !districtName) return null;

  const postalCode = raw.zip_code ? String(raw.zip_code).trim() || null : null;
  const searchLabel = `${districtName}, ${cityName}${provinceName ? `, ${provinceName}` : ''}${
    postalCode ? ` - ${postalCode}` : ''
  }`;

  return {
    rajaongkirId: id,
    provinceName: provinceName || 'Indonesia',
    cityName,
    districtName,
    postalCode,
    binderbyteCode: null,
    searchLabel,
    isOrigin: id === ORIGIN_RAJAONGKIR_ID,
  };
}

export function sortAndDedupeRegions(
  records: ShippingRegionSeedRecord[]
): ShippingRegionSeedRecord[] {
  const map = new Map<string, ShippingRegionSeedRecord>();
  for (const rec of records) {
    if (!rec.rajaongkirId) continue;
    map.set(rec.rajaongkirId, {
      ...rec,
      isOrigin: rec.isOrigin || rec.rajaongkirId === ORIGIN_RAJAONGKIR_ID,
    });
  }
  return Array.from(map.values()).sort((a, b) => {
    if (a.isOrigin !== b.isOrigin) return a.isOrigin ? -1 : 1;
    const provCmp = a.provinceName.localeCompare(b.provinceName);
    if (provCmp !== 0) return provCmp;
    const cityCmp = a.cityName.localeCompare(b.cityName);
    if (cityCmp !== 0) return cityCmp;
    const distCmp = a.districtName.localeCompare(b.districtName);
    if (distCmp !== 0) return distCmp;
    return a.rajaongkirId.localeCompare(b.rajaongkirId);
  });
}

function parseBackupRecords(parsed: unknown): ShippingRegionSeedRecord[] {
  if (!Array.isArray(parsed)) return [];
  const normalized: ShippingRegionSeedRecord[] = [];
  for (const item of parsed) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Partial<ShippingRegionSeedRecord>;
    if (!obj.rajaongkirId || !obj.cityName || !obj.districtName || !obj.searchLabel) continue;
    normalized.push({
      rajaongkirId: String(obj.rajaongkirId),
      provinceName: String(obj.provinceName || 'Indonesia'),
      cityName: String(obj.cityName),
      districtName: String(obj.districtName),
      postalCode: obj.postalCode ? String(obj.postalCode) : null,
      binderbyteCode: obj.binderbyteCode ? String(obj.binderbyteCode) : null,
      searchLabel: String(obj.searchLabel),
      isOrigin: Boolean(obj.isOrigin || String(obj.rajaongkirId) === ORIGIN_RAJAONGKIR_ID),
    });
  }
  return sortAndDedupeRegions(normalized);
}

export function loadRegionsBackupJson(backupPath?: string): ShippingRegionSeedRecord[] {
  if (!backupPath) {
    return parseBackupRecords(defaultBackupData);
  }
  if (!fs.existsSync(/*turbopackIgnore: true*/ backupPath)) {
    return [];
  }
  try {
    const raw = fs.readFileSync(/*turbopackIgnore: true*/ backupPath, 'utf8');
    return parseBackupRecords(JSON.parse(raw) as unknown);
  } catch {
    return [];
  }
}

export function writeRegionsBackupJson(
  records: ShippingRegionSeedRecord[],
  backupPath = resolveShippingBackupPath()
): number {
  const sorted = sortAndDedupeRegions(records);
  fs.mkdirSync(path.dirname(backupPath), { recursive: true });
  fs.writeFileSync(backupPath, `${JSON.stringify(sorted, null, 2)}\n`, 'utf8');
  return sorted.length;
}

export async function upsertShippingRegionsToDb(
  records: ShippingRegionSeedRecord[]
): Promise<number> {
  const sorted = sortAndDedupeRegions(records);
  if (sorted.length === 0) return 0;

  let inserted = 0;
  const CHUNK_SIZE = 500;
  for (let i = 0; i < sorted.length; i += CHUNK_SIZE) {
    const chunk = sorted.slice(i, i + CHUNK_SIZE);
    const result = await prisma.shippingRegion.createMany({
      data: chunk,
      skipDuplicates: true,
    });
    inserted += result.count;
  }

  await prisma.shippingRegion.updateMany({
    where: { rajaongkirId: ORIGIN_RAJAONGKIR_ID },
    data: { isOrigin: true },
  });

  return inserted;
}

let seedPromise: Promise<number> | null = null;

/**
 * Ensures PostgreSQL `ShippingRegion` is populated from the local JSON backup
 * when starting against an empty table (0 external API calls).
 */
export async function ensureShippingRegionsSeeded(): Promise<number> {
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    const existingCount = await prisma.shippingRegion.count();
    const backupRecords = loadRegionsBackupJson();
    if (backupRecords.length === 0 || existingCount >= backupRecords.length) {
      return existingCount;
    }

    await upsertShippingRegionsToDb(backupRecords);
    return prisma.shippingRegion.count();
  })();

  try {
    return await seedPromise;
  } catch (err) {
    seedPromise = null;
    throw err;
  }
}

/**
 * Fetches domestic destinations from RajaOngkir V2 ONLY on a cache/DB miss for a specific search term,
 * persists all matched regions permanently into PostgreSQL so subsequent searches never re-hit the API.
 */
export async function fetchAndPersistLiveRegions(
  query: string,
  limit = 50
): Promise<ShippingRegionSeedRecord[]> {
  const normalizedQuery = normalizeRegionSearchQuery(query);
  if (normalizedQuery.length < 3) return [];

  if (await hasRecentLiveRegionFetch(normalizedQuery)) {
    return [];
  }

  const cleanQuery = query.trim();
  const keys = getRajaOngkirKeys();
  if (keys.length === 0) return [];

  const dateKey = getTodayDateKey();
  const usageLogs = await prisma.logisticsApiUsageLog.findMany({
    where: { dateKey, provider: LogisticsProvider.RAJAONGKIR_V2 },
  });

  for (let i = 0; i < keys.length; i++) {
    const keyAlias = `KEY_${i + 1}`;
    const log = usageLogs.find((u) => u.keyAlias === keyAlias);
    if (log?.isExhausted) continue;

    try {
      const url = `${RAJAONGKIR_V2_BASE_URL}/destination/domestic-destination?search=${encodeURIComponent(
        cleanQuery
      )}&limit=${limit}`;
      const res = await fetch(url, { headers: { key: keys[i] } });
      const json = (await res.json().catch(() => ({}))) as {
        meta?: { code?: number; message?: string };
        data?: RajaOngkirDestinationRaw[];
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
          isExhausted:
            isRateLimited || (log ? log.hitCount + 1 >= RAJAONGKIR_DAILY_LIMIT : false),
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

      if (isRateLimited || !res.ok) continue;

      const rawList = Array.isArray(json.data) ? json.data : [];
      const normalized = rawList
        .map(normalizeRajaOngkirDestination)
        .filter((item): item is ShippingRegionSeedRecord => item !== null);

      if (normalized.length > 0) {
        await upsertShippingRegionsToDb(normalized);
        await markLiveRegionFetch(normalizedQuery);
        return sortAndDedupeRegions(normalized);
      }

      await markLiveRegionFetch(normalizedQuery);
      return [];
    } catch {
      continue;
    }
  }

  return [];
}

