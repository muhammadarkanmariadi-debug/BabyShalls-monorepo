import { config } from 'dotenv';
config({ path: '.env.local' });
config();

import type {
  RajaOngkirDestinationRaw,
  ShippingRegionSeedRecord,
} from '../server/lib/shipping-regions';

const CURATED_SYNC_KEYWORDS = [
  // Malang Raya & Boutique Origin (Priority)
  'malang',
  'klojen',
  'lowokwaru',
  'kepanjen',
  'kota batu',
  // East Java Hubs
  'surabaya',
  'sidoarjo',
  'gresik',
  'kediri',
  'jember',
  'banyuwangi',
  'madiun',
  // Jabodetabek
  'jakarta pusat',
  'jakarta selatan',
  'jakarta barat',
  'jakarta timur',
  'jakarta utara',
  'bogor',
  'depok',
  'tangerang',
  'bekasi',
  // Java & Bali
  'bandung',
  'semarang',
  'surakarta',
  'yogyakarta',
  'sleman',
  'denpasar',
  // Sumatra, Kalimantan & Sulawesi Hubs
  'medan',
  'palembang',
  'batam',
  'makassar',
  'balikpapan',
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

async function main() {
  const mode = parseMode();

  // Dynamic imports ensure dotenv (.env.local) is injected before prisma client initialization
  const { prisma } = await import('../server/lib/prisma');
  const { getRajaOngkirKeys, RAJAONGKIR_V2_BASE_URL } = await import(
    '../server/lib/shipping-calculator'
  );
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

    let activeKeyIndex = 0;
    const collected: ShippingRegionSeedRecord[] = [...existingBackup];
    let fetchedRequests = 0;

    for (const keyword of CURATED_SYNC_KEYWORDS) {
      if (activeKeyIndex >= keys.length) {
        console.warn('[regions:sync] All RajaOngkir API keys reached rate limits; stopping sync early.');
        break;
      }

      const apiKey = keys[activeKeyIndex];
      const url = `${RAJAONGKIR_V2_BASE_URL}/destination/domestic-destination?search=${encodeURIComponent(
        keyword
      )}&limit=100`;

      try {
        const res = await fetch(url, { headers: { key: apiKey } });
        fetchedRequests += 1;
        const json = (await res.json().catch(() => ({}))) as {
          meta?: { code?: number; message?: string };
          data?: RajaOngkirDestinationRaw[];
        };

        if (res.status === 429 || json?.meta?.code === 429) {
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
      `[regions:sync] Requests=${fetchedRequests}, Unique=${deduped.length}, NewlyInserted=${inserted}, TotalInDB=${totalInDb}, BackupSaved=${Math.max(backupSaved, exported)}`
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('[regions] Command failed:', err);
  process.exit(1);
});
