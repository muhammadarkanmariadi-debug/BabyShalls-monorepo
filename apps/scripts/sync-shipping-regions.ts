import { config } from 'dotenv';
config({ path: '.env.local' });
config();

import type {
  RajaOngkirDestinationRaw,
  ShippingRegionSeedRecord,
} from '../server/lib/shipping-regions';

const COVERAGE_SKIP_THRESHOLD = 25;

const CURATED_SYNC_KEYWORDS = [
  // Priority 1: Missing & Under-Covered Provinces (Sumatra, Kalimantan, Sulawesi, Bali/NTB/NTT, Maluku, Papua)
  'jambi',
  'pangkal pinang',
  'mamuju',
  'ambon',
  'ternate',
  'jayapura',
  'sorong',
  'manokwari',
  'merauke',
  'timika',
  'gorontalo',
  'tarakan',
  'palu',
  'kendari',
  'manado',
  'bitung',
  'kupang',
  'ende',
  'palangka raya',
  'banjarmasin',
  'banjarbaru',
  'padang',
  'bukittinggi',
  'banda aceh',
  'lhokseumawe',
  'pontianak',
  'singkawang',
  'pekanbaru',
  'dumai',
  'bengkulu',
  'mataram',
  'lombok',
  'sumbawa',
  'bandar lampung',
  'samarinda',
  'bontang',
  'tanjung pinang',
  'bintan',
  'karimun',
  'badung',
  'gianyar',
  'tabanan',
  'buleleng',
  // Priority 2: Major Java & Banten Regencies/Cities Missing From Initial Sync
  'serang',
  'cilegon',
  'tangerang selatan',
  'cirebon',
  'tasikmalaya',
  'sukabumi',
  'karawang',
  'cimahi',
  'garut',
  'purwakarta',
  'subang',
  'indramayu',
  'purwokerto',
  'tegal',
  'pekalongan',
  'magelang',
  'salatiga',
  'klaten',
  'kudus',
  'cilacap',
  'kebumen',
  'pati',
  'jepara',
  'bantul',
  'kulon progo',
  'gunung kidul',
  'mojokerto',
  'pasuruan',
  'probolinggo',
  'blitar',
  'tulungagung',
  'jombang',
  'nganjuk',
  'ponorogo',
  'tuban',
  'lamongan',
  'bojonegoro',
  'lumajang',
  'sumenep',
  'bangkalan',
  // Priority 3: Core Hubs (Malang Origin & Top Cities)
  'malang',
  'klojen',
  'lowokwaru',
  'kepanjen',
  'kota batu',
  'surabaya',
  'sidoarjo',
  'gresik',
  'kediri',
  'jember',
  'banyuwangi',
  'madiun',
  'jakarta pusat',
  'jakarta selatan',
  'jakarta barat',
  'jakarta timur',
  'jakarta utara',
  'bogor',
  'depok',
  'tangerang',
  'bekasi',
  'bandung',
  'semarang',
  'surakarta',
  'yogyakarta',
  'sleman',
  'denpasar',
  'medan',
  'palembang',
  'batam',
  'makassar',
  'balikpapan',
  'binjai',
  'pematangsiantar',
  'parepare',
  'gowa',
];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseMode(): 'sync' | 'seed' | 'backup' {
  const modeArg = process.argv.find((arg) => arg.startsWith('--mode='));
  const raw = modeArg ? modeArg.split('=')[1] : 'seed';
  if (raw === 'sync' || raw === 'seed' || raw === 'backup') return raw;
  return 'seed';
}

function parseSyncFlags(keyCount: number): { force: boolean; maxRequests: number } {
  const force = process.argv.includes('--force');
  const maxArg = process.argv.find((arg) => arg.startsWith('--max-requests='));
  const parsedMax = maxArg ? Number.parseInt(maxArg.split('=')[1] || '', 10) : NaN;
  const defaultMax = Math.max(1, keyCount * 85);
  const maxRequests = Number.isFinite(parsedMax) && parsedMax > 0 ? parsedMax : defaultMax;
  return { force, maxRequests };
}

function countKeywordMatches(
  records: ShippingRegionSeedRecord[],
  keyword: string
): number {
  const normalizedKeyword = keyword.trim().toLowerCase();
  if (!normalizedKeyword) return 0;
  let count = 0;
  for (const rec of records) {
    if (
      rec.searchLabel.toLowerCase().includes(normalizedKeyword) ||
      rec.cityName.toLowerCase().includes(normalizedKeyword)
    ) {
      count += 1;
    }
  }
  return count;
}

async function main() {
  const mode = parseMode();

  // Dynamic imports ensure dotenv (.env.local) is injected before prisma client initialization
  const { LogisticsProvider } = await import('../server/generated/prisma/client');
  const { disconnectPrisma, prisma } = await import('../server/lib/prisma');
  const { closeRedis } = await import('../server/lib/redis');
  const {
    getRajaOngkirKeys,
    getTodayDateKey,
    RAJAONGKIR_DAILY_LIMIT,
    RAJAONGKIR_V2_BASE_URL,
  } = await import('../server/lib/shipping-calculator');
  const {
    loadRegionsBackupJson,
    normalizeRajaOngkirDestination,
    resolveShippingBackupPath,
    sortAndDedupeRegions,
    upsertShippingRegionsToDb,
    writeRegionsBackupJson,
  } = await import('../server/lib/shipping-regions');

  const exportDbToBackup = async (): Promise<number> => {
    const rows = await prisma.shippingRegion.findMany({
      select: {
        rajaongkirId: true,
        provinceName: true,
        cityName: true,
        districtName: true,
        postalCode: true,
        binderbyteCode: true,
        searchLabel: true,
        isOrigin: true,
      },
    });
    return writeRegionsBackupJson(rows);
  };

  const runSeedMode = async () => {
    const backupPath = resolveShippingBackupPath();
    const backupRecords = loadRegionsBackupJson(backupPath);
    if (backupRecords.length === 0) {
      console.warn(`No backup records found at ${backupPath}. Run regions:sync first.`);
      return;
    }
    const inserted = await upsertShippingRegionsToDb(backupRecords);
    const totalInDb = await prisma.shippingRegion.count();
    console.log(
      `[regions:seed] Loaded ${backupRecords.length} backup regions (${inserted} new inserted, ${totalInDb} total in DB).`
    );
  };

  try {
    if (mode === 'seed') {
      await runSeedMode();
      return;
    }

    if (mode === 'backup') {
      const backupPath = resolveShippingBackupPath();
      const count = await exportDbToBackup();
      console.log(`[regions:backup] Exported ${count} regions to ${backupPath}.`);
      return;
    }

    const keys = getRajaOngkirKeys();
    const existingBackup = loadRegionsBackupJson();

    if (keys.length === 0) {
      console.warn('[regions:sync] No RajaOngkir API keys configured; falling back to JSON backup seed.');
      await runSeedMode();
      return;
    }

    const { force, maxRequests } = parseSyncFlags(keys.length);
    const dateKey = getTodayDateKey();
    const usageLogs = await prisma.logisticsApiUsageLog.findMany({
      where: { dateKey, provider: LogisticsProvider.RAJAONGKIR_V2 },
    });
    const keyHits = new Map<string, number>();
    for (const log of usageLogs) {
      keyHits.set(log.keyAlias, log.hitCount);
    }

    let activeKeyIndex = 0;
    const collected: ShippingRegionSeedRecord[] = [...existingBackup];
    let fetchedRequests = 0;
    let skippedCovered = 0;

    for (const keyword of CURATED_SYNC_KEYWORDS) {
      if (fetchedRequests >= maxRequests) {
        console.warn(
          `[regions:sync] Reached maxRequests cap (${maxRequests}); stopping sync to reserve live checkout quota.`
        );
        break;
      }

      if (!force) {
        const existingMatches = countKeywordMatches(existingBackup, keyword);
        if (existingMatches >= COVERAGE_SKIP_THRESHOLD) {
          skippedCovered += 1;
          continue;
        }
      }

      while (activeKeyIndex < keys.length) {
        const candidateAlias = `KEY_${activeKeyIndex + 1}`;
        const existingLog = usageLogs.find((u) => u.keyAlias === candidateAlias);
        if (existingLog?.isExhausted) {
          activeKeyIndex += 1;
          continue;
        }
        break;
      }

      if (activeKeyIndex >= keys.length) {
        console.warn('[regions:sync] All RajaOngkir API keys reached rate limits; stopping sync early.');
        break;
      }

      const apiKey = keys[activeKeyIndex];
      const keyAlias = `KEY_${activeKeyIndex + 1}`;
      const url = `${RAJAONGKIR_V2_BASE_URL}/destination/domestic-destination?search=${encodeURIComponent(
        keyword
      )}&limit=100`;

      try {
        const res = await fetch(url, { headers: { key: apiKey } });
        fetchedRequests += 1;
        const nextHitCount = (keyHits.get(keyAlias) ?? 0) + 1;
        keyHits.set(keyAlias, nextHitCount);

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
            isExhausted: isRateLimited || nextHitCount >= RAJAONGKIR_DAILY_LIMIT,
            lastError: !res.ok ? json?.meta?.message || `HTTP ${res.status}` : null,
          },
          create: {
            dateKey,
            provider: LogisticsProvider.RAJAONGKIR_V2,
            keyAlias,
            hitCount: 1,
            isExhausted: isRateLimited || nextHitCount >= RAJAONGKIR_DAILY_LIMIT,
            lastError: !res.ok ? json?.meta?.message || `HTTP ${res.status}` : null,
          },
        });

        if (isRateLimited) {
          console.warn(
            `[regions:sync] Key #${activeKeyIndex + 1} hit daily rate limit on "${keyword}".`
          );
          activeKeyIndex += 1;
          continue;
        }

        if (!res.ok) {
          console.warn(
            `[regions:sync] HTTP ${res.status} on "${keyword}": ${json?.meta?.message || 'Unknown error'}`
          );
          continue;
        }

        const items = Array.isArray(json.data) ? json.data : [];
        for (const rawItem of items) {
          const normalized = normalizeRajaOngkirDestination(rawItem);
          if (normalized) collected.push(normalized);
        }
      } catch (err) {
        console.warn(`[regions:sync] Network error on "${keyword}":`, (err as Error).message);
      }

      await sleep(120);
    }

    const deduped = sortAndDedupeRegions(collected);
    const backupSaved = writeRegionsBackupJson(deduped);
    const inserted = await upsertShippingRegionsToDb(deduped);
    const exported = await exportDbToBackup();
    const totalInDb = await prisma.shippingRegion.count();

    console.log(
      `[regions:sync] Requests=${fetchedRequests}, SkippedCovered=${skippedCovered}, Unique=${deduped.length}, NewlyInserted=${inserted}, TotalInDB=${totalInDb}, BackupSaved=${Math.max(backupSaved, exported)}`
    );
  } finally {
    await Promise.allSettled([disconnectPrisma(), closeRedis()]);
  }
}

main()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error('[regions] Command failed:', err);
    process.exit(1);
  });
