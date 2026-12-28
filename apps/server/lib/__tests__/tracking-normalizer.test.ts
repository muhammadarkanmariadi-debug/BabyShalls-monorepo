import test from 'node:test';
import assert from 'node:assert/strict';

import {
  inferCheckpointStatus,
  normalizeTrackingHistory,
  parseCourierDateToIso,
} from '../tracking-normalizer';
import {
  formatTrackingDate,
  getTrackingMessage,
  getTrackingStatus,
} from '../../../src/lib/domain/tracking-format';

test('parseCourierDateToIso parses BinderByte WIB, DD-MM-YYYY, ISO, and rejects invalid strings', () => {
  assert.equal(parseCourierDateToIso('2026-12-05 14:22:00'), '2026-12-05T07:22:00.000Z');
  assert.equal(parseCourierDateToIso('2026-12-05 14:22'), '2026-12-05T07:22:00.000Z');
  assert.equal(parseCourierDateToIso('05-12-2026 09:30:15'), '2026-12-05T02:30:15.000Z');
  assert.equal(parseCourierDateToIso('2026-12-05T07:22:00.000Z'), '2026-12-05T07:22:00.000Z');
  assert.equal(parseCourierDateToIso(''), null);
  assert.equal(parseCourierDateToIso('not-a-real-date'), null);
  assert.equal(parseCourierDateToIso(undefined), null);
});

test('inferCheckpointStatus extracts clean English labels from Indonesian/English messages', () => {
  assert.equal(inferCheckpointStatus('Paket telah diterima oleh YBS'), 'DELIVERED');
  assert.equal(inferCheckpointStatus('Delivered to Bunda Rania'), 'DELIVERED');
  assert.equal(inferCheckpointStatus('Paket sedang diantar kurir'), 'OUT FOR DELIVERY');
  assert.equal(inferCheckpointStatus('Manifested at Malang Hub'), 'PICKED UP');
  assert.equal(inferCheckpointStatus('In transit to Surabaya'), 'IN TRANSIT');
  assert.equal(inferCheckpointStatus('Anything', 'PICKUP_REQUESTED'), 'PICKUP REQUESTED');
});

test('normalizeTrackingHistory handles both BinderByte and legacy shapes seamlessly', () => {
  const normalized = normalizeTrackingHistory([
    {
      date: '2026-12-05 14:22:00',
      description: 'Paket telah diterima oleh Rania',
      location: 'MALANG',
    },
    {
      timestamp: '2026-12-04T10:00:00.000Z',
      status: 'IN_TRANSIT',
      message: 'Departed from sorting center',
      location: 'SURABAYA',
    },
    {
      date: 'custom-date-label',
      desc: 'Processed at local hub',
      location: 'MALANG',
    },
  ]);

  assert.equal(normalized.length, 3);
  assert.equal(normalized[0].timestamp, '2026-12-05T07:22:00.000Z');
  assert.equal(normalized[0].status, 'DELIVERED');
  assert.equal(normalized[0].message, 'Paket telah diterima oleh Rania');
  assert.equal(normalized[0].description, 'Paket telah diterima oleh Rania');
  assert.equal(normalized[0].location, 'MALANG');

  assert.equal(normalized[1].status, 'IN TRANSIT');
  assert.equal(normalized[1].message, 'Departed from sorting center');

  assert.equal(normalized[2].timestamp, 'custom-date-label');
  assert.equal(normalized[2].message, 'Processed at local hub');
});

test('formatTrackingDate never returns Invalid Date and supports raw BinderByte fields', () => {
  const formatted = formatTrackingDate({ date: '2026-12-05 14:22:00' });
  assert.ok(formatted.length > 0);
  assert.equal(formatted.includes('Invalid Date'), false);

  assert.equal(formatTrackingDate({ rawDate: 'Unparseable Date' }), 'Unparseable Date');
  assert.equal(formatTrackingDate({}), '');
  assert.equal(getTrackingMessage({ description: 'Arrived at hub' }), 'Arrived at hub');
  assert.equal(getTrackingStatus({ description: 'Delivered to recipient' }), 'DELIVERED');
});

