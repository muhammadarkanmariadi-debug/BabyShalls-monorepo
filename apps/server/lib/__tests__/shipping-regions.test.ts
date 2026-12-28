import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  clearLiveRegionFetchCooldownForTests,
  loadRegionsBackupJson,
  normalizeRajaOngkirDestination,
  normalizeRegionSearchQuery,
  shouldTriggerLiveRegionFetch,
  sortAndDedupeRegions,
  toTitleCase,
  writeRegionsBackupJson,
} from '../shipping-regions';
import {
  ORIGIN_RAJAONGKIR_ID,
  buildFallbackRates,
  filterPopularShippingRates,
  isAllowedShippingService,
} from '../shipping-calculator';

test('toTitleCase preserves Indonesian uppercase acronyms', () => {
  assert.equal(toTitleCase('DKI JAKARTA'), 'DKI Jakarta');
  assert.equal(toTitleCase('DI YOGYAKARTA'), 'DI Yogyakarta');
  assert.equal(toTitleCase('JAWA TIMUR'), 'Jawa Timur');
});

test('normalizeRajaOngkirDestination formats district, subdistrict, postal code, and origin flag', () => {
  const origin = normalizeRajaOngkirDestination({
    id: Number(ORIGIN_RAJAONGKIR_ID),
    province_name: 'JAWA TIMUR',
    city_name: 'MALANG',
    district_name: 'SUKUN',
    subdistrict_name: 'KARANGBESUKI',
    zip_code: '65149',
  });
  assert.ok(origin);
  assert.equal(origin.rajaongkirId, ORIGIN_RAJAONGKIR_ID);
  assert.equal(origin.isOrigin, true);
  assert.equal(origin.districtName, 'Karangbesuki (Sukun)');
  assert.equal(origin.searchLabel, 'Karangbesuki (Sukun), Malang, Jawa Timur - 65149');

  const klojen = normalizeRajaOngkirDestination({
    id: 46748,
    province_name: 'JAWA TIMUR',
    city_name: 'MALANG',
    district_name: 'KLOJEN',
    subdistrict_name: 'KLOJEN',
    zip_code: '65111',
  });
  assert.ok(klojen);
  assert.equal(klojen.isOrigin, false);
  assert.equal(klojen.districtName, 'Klojen');

  assert.equal(normalizeRajaOngkirDestination({ city_name: 'MALANG' }), null);
});

test('sortAndDedupeRegions keeps unique IDs and sorts Malang origin first', () => {
  const recA = normalizeRajaOngkirDestination({
    id: 100,
    province_name: 'DKI JAKARTA',
    city_name: 'JAKARTA SELATAN',
    district_name: 'TEBET',
    subdistrict_name: 'TEBET',
    zip_code: '12810',
  });
  const recOrigin = normalizeRajaOngkirDestination({
    id: Number(ORIGIN_RAJAONGKIR_ID),
    province_name: 'JAWA TIMUR',
    city_name: 'MALANG',
    district_name: 'SUKUN',
    subdistrict_name: 'KARANGBESUKI',
    zip_code: '65149',
  });
  assert.ok(recA && recOrigin);

  const sorted = sortAndDedupeRegions([recA, recOrigin, recA]);
  assert.equal(sorted.length, 2);
  assert.equal(sorted[0].rajaongkirId, ORIGIN_RAJAONGKIR_ID);
  assert.equal(sorted[0].isOrigin, true);
});

test('writeRegionsBackupJson and loadRegionsBackupJson round-trip cleanly', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'babyshalls-regions-'));
  const tmpFile = path.join(tmpDir, 'backup.json');
  try {
    const sample = normalizeRajaOngkirDestination({
      id: 46748,
      province_name: 'JAWA TIMUR',
      city_name: 'MALANG',
      district_name: 'KLOJEN',
      subdistrict_name: 'BARENG',
      zip_code: '65116',
    });
    assert.ok(sample);

    const count = writeRegionsBackupJson([sample], tmpFile);
    assert.equal(count, 1);

    const loaded = loadRegionsBackupJson(tmpFile);
    assert.equal(loaded.length, 1);
    assert.equal(loaded[0].rajaongkirId, '46748');
    assert.equal(loaded[0].districtName, 'Bareng (Klojen)');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('normalizeRegionSearchQuery and shouldTriggerLiveRegionFetch enforce length and threshold', () => {
  clearLiveRegionFetchCooldownForTests();
  assert.equal(normalizeRegionSearchQuery('  Palangka   Raya  '), 'palangka raya');
  assert.equal(shouldTriggerLiveRegionFetch('ma', 0), false);
  assert.equal(shouldTriggerLiveRegionFetch('  ab  ', 0), false);
  assert.equal(shouldTriggerLiveRegionFetch('palu', 0), true);
  assert.equal(shouldTriggerLiveRegionFetch('palu', 1), true);
  assert.equal(shouldTriggerLiveRegionFetch('palu', 4), true);
  assert.equal(shouldTriggerLiveRegionFetch('palu', 5), false);
  assert.equal(shouldTriggerLiveRegionFetch('palu', 12), false);
});

test('checked-in JSON backup exists, preserves Malang origin, and covers Indonesia broadly', () => {
  const loaded = loadRegionsBackupJson();
  assert.ok(loaded.length > 2500, `Expected >2500 backed-up regions, got ${loaded.length}`);
  const provinces = new Set(loaded.map((r) => r.provinceName));
  assert.ok(
    provinces.size >= 30,
    `Expected >=30 distinct provinces in backup, got ${provinces.size}`
  );
  const origin = loaded.find((r) => r.rajaongkirId === ORIGIN_RAJAONGKIR_ID);
  assert.ok(origin, 'Expected Malang origin ID to be present in backup');
  assert.equal(origin.isOrigin, true);
  const hasMalang = loaded.some(
    (r) =>
      r.cityName.toLowerCase().includes('malang') &&
      r.districtName.toLowerCase().includes('klojen')
  );
  assert.equal(hasMalang, true);
});

test('isAllowedShippingService keeps popular Regular/Economy/Cargo services and excludes NextDay/SameDay', () => {
  // J&T Express
  assert.equal(isAllowedShippingService('jnt', 'EZ', 'Regular Service'), true);
  assert.equal(isAllowedShippingService('jnt', 'ECO', 'Economy Service'), true);
  assert.equal(isAllowedShippingService('jnt', 'J&T Cargo', 'Cargo Service'), true);
  assert.equal(isAllowedShippingService('jnt', 'NextDay', 'Next Day Delivery'), false);
  assert.equal(isAllowedShippingService('jnt', 'SameDay', 'Same Day Delivery'), false);

  // JNE
  assert.equal(isAllowedShippingService('jne', 'REG', 'Layanan Reguler'), true);
  assert.equal(isAllowedShippingService('jne', 'OKE', 'Ongkos Kirim Ekonomis'), true);
  assert.equal(isAllowedShippingService('jne', 'CTC', 'JNE City Courier'), true);
  assert.equal(isAllowedShippingService('jne', 'JTR', 'JNE Trucking'), true);
  assert.equal(isAllowedShippingService('jne', 'YES', 'Yakin Esok Sampai'), false);
  assert.equal(isAllowedShippingService('jne', 'CTCYES', 'City Courier Next Day'), false);
  assert.equal(isAllowedShippingService('jne', 'SS', 'Super Speed Same Day'), false);
  assert.equal(isAllowedShippingService('jne', 'SPS', 'Super Speed'), false);
  assert.equal(isAllowedShippingService('jne', 'JTR<130', 'JNE Trucking Motor'), false);

  // Lion Parcel
  assert.equal(isAllowedShippingService('lion', 'REGPACK', 'Regular Service'), true);
  assert.equal(isAllowedShippingService('lion', 'JAGOPACK', 'Economy Service'), true);
  assert.equal(isAllowedShippingService('lion', 'BIGPACK', 'Cargo Service'), true);
  assert.equal(isAllowedShippingService('lion', 'ONEPACK', 'Next Day Delivery'), false);
  assert.equal(isAllowedShippingService('lion', 'BOSSPACK', 'Priority Next Day'), false);
  assert.equal(isAllowedShippingService('lion', 'INTERPACK', 'International'), false);

  // Wahana
  assert.equal(isAllowedShippingService('wahana', 'Ekonomis', 'Layanan Ekonomis'), true);
  assert.equal(isAllowedShippingService('wahana', 'Express', 'Wahana Express'), true);
  assert.equal(isAllowedShippingService('wahana', 'Normal', 'Layanan Normal'), true);
  assert.equal(isAllowedShippingService('wahana', 'Kargo', 'Wahana Kargo'), true);
  assert.equal(isAllowedShippingService('wahana', 'NextDay', 'Layanan NextDay'), false);
  assert.equal(isAllowedShippingService('wahana', 'Express', 'Next Day Service'), false);
  assert.equal(isAllowedShippingService('wahana', 'SameDay', 'Same Day Delivery'), false);
});

test('filterPopularShippingRates preserves all fallback rates and strips excluded services', () => {
  const fallback = buildFallbackRates(1200);
  assert.equal(filterPopularShippingRates(fallback).length, fallback.length);
  assert.deepEqual(
    fallback.map((r) => r.courierCode).sort(),
    ['jne', 'jnt', 'lion', 'wahana']
  );

  const mixed = [
    { courierCode: 'jnt', courierName: 'J&T Express', service: 'EZ', cost: 15000, etd: '2-3 days' },
    { courierCode: 'jnt', courierName: 'J&T Express', service: 'NextDay', cost: 28000, etd: '1 day' },
    { courierCode: 'jne', courierName: 'JNE', service: 'REG', cost: 18000, etd: '2-3 days' },
    { courierCode: 'jne', courierName: 'JNE', service: 'YES', cost: 32000, etd: '1 day' },
    { courierCode: 'lion', courierName: 'Lion Parcel', service: 'ONEPACK', cost: 29000, etd: '1 day' },
    { courierCode: 'lion', courierName: 'Lion Parcel', service: 'JAGOPACK', cost: 14000, etd: '3-5 days' },
    { courierCode: 'wahana', courierName: 'Wahana', service: 'NextDay', cost: 25000, etd: '1 day' },
    { courierCode: 'wahana', courierName: 'Wahana', service: 'Ekonomis', cost: 13000, etd: '3-4 days' },
  ];
  const filtered = filterPopularShippingRates(mixed);
  assert.deepEqual(
    filtered.map((r) => `${r.courierCode}:${r.service}`),
    ['jnt:EZ', 'jne:REG', 'lion:JAGOPACK', 'wahana:Ekonomis']
  );
});

