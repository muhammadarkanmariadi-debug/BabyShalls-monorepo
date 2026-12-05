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
import { ORIGIN_RAJAONGKIR_ID } from '../shipping-calculator';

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

