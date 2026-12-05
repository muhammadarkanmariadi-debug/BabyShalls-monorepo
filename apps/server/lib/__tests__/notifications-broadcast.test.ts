import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BroadcastAudience,
  BroadcastStatus,
  NotificationCategory,
} from '../../generated/prisma/client';
import {
  computeBroadcastReadState,
  isBroadcastEligibleForUser,
  normalizeBroadcastCategory,
  stripHtmlToSummary,
} from '../broadcast';
import { adminBroadcastSchema } from '../admin-validation';

test('stripHtmlToSummary removes tags, decodes common entities, and truncates safely', () => {
  const html = '<p>Hello <strong>Parents</strong> &amp; Kids! &nbsp; Welcome to <em>BabyShalls</em>.</p>';
  assert.equal(stripHtmlToSummary(html, 100), 'Hello Parents & Kids! Welcome to BabyShalls.');
  assert.equal(stripHtmlToSummary(html, 20), 'Hello Parents & K...');
});

test('normalizeBroadcastCategory maps CUSTOM to INFO and preserves valid categories', () => {
  assert.equal(normalizeBroadcastCategory('PROMO'), NotificationCategory.PROMO);
  assert.equal(normalizeBroadcastCategory('EVENT'), NotificationCategory.EVENT);
  assert.equal(normalizeBroadcastCategory('SYSTEM'), NotificationCategory.SYSTEM);
  assert.equal(normalizeBroadcastCategory('CUSTOM'), NotificationCategory.INFO);
  assert.equal(normalizeBroadcastCategory('unknown'), NotificationCategory.INFO);
});

test('computeBroadcastReadState handles per-user receipt and O(1) notificationsReadBefore watermark', () => {
  const t1 = new Date('2026-12-01T10:00:00.000Z');
  const t2 = new Date('2026-12-03T10:00:00.000Z');
  const watermark = new Date('2026-12-02T10:00:00.000Z');

  assert.equal(
    computeBroadcastReadState({ broadcastPublishedAt: t1, userReadBefore: watermark }),
    true
  );
  assert.equal(
    computeBroadcastReadState({ broadcastPublishedAt: t2, userReadBefore: watermark }),
    false
  );
  assert.equal(
    computeBroadcastReadState({
      broadcastPublishedAt: t2,
      userReadBefore: watermark,
      receiptReadAt: new Date('2026-12-03T12:00:00.000Z'),
    }),
    true
  );
});

test('isBroadcastEligibleForUser enforces createdAt cutoff, audience, schedule, expiry, and dismissal', () => {
  const userCreated = new Date('2026-12-02T00:00:00.000Z');
  const now = new Date('2026-12-05T12:00:00.000Z');

  const baseBroadcast = {
    status: BroadcastStatus.PUBLISHED,
    publishedAt: new Date('2026-12-03T10:00:00.000Z'),
    expiresAt: null,
    audience: BroadcastAudience.ALL_USERS,
  };

  const baseUser = {
    createdAt: userCreated,
    emailOptIn: false,
    hasOrders: false,
  };

  assert.equal(
    isBroadcastEligibleForUser({ broadcast: baseBroadcast, user: baseUser, now }),
    true
  );

  // Published before user joined
  assert.equal(
    isBroadcastEligibleForUser({
      broadcast: { ...baseBroadcast, publishedAt: new Date('2026-12-01T00:00:00.000Z') },
      user: baseUser,
      now,
    }),
    false
  );

  // Scheduled in future
  assert.equal(
    isBroadcastEligibleForUser({
      broadcast: {
        ...baseBroadcast,
        status: BroadcastStatus.SCHEDULED,
        publishedAt: new Date('2026-12-06T00:00:00.000Z'),
      },
      user: baseUser,
      now,
    }),
    false
  );

  // Audience checks
  assert.equal(
    isBroadcastEligibleForUser({
      broadcast: { ...baseBroadcast, audience: BroadcastAudience.OPTED_IN_USERS },
      user: baseUser,
      now,
    }),
    false
  );
  assert.equal(
    isBroadcastEligibleForUser({
      broadcast: { ...baseBroadcast, audience: BroadcastAudience.CUSTOMERS_WITH_ORDERS },
      user: { ...baseUser, hasOrders: true },
      now,
    }),
    true
  );

  // Expired or dismissed
  assert.equal(
    isBroadcastEligibleForUser({
      broadcast: { ...baseBroadcast, expiresAt: new Date('2026-12-04T00:00:00.000Z') },
      user: baseUser,
      now,
    }),
    false
  );
  assert.equal(
    isBroadcastEligibleForUser({
      broadcast: baseBroadcast,
      user: baseUser,
      now,
      dismissedAt: new Date('2026-12-04T00:00:00.000Z'),
    }),
    false
  );
});

test('adminBroadcastSchema accepts new and legacy payloads and blocks unsafe CTA URLs', () => {
  const validNew = adminBroadcastSchema.safeParse({
    category: 'PROMO',
    audience: 'ALL_USERS',
    title: 'Weekend Storybooks Sale',
    body: 'Enjoy 15% off curated board books all weekend.',
    ctaLabel: 'Shop Now',
    ctaUrl: '/shop',
  });
  assert.equal(validNew.success, true);

  const validLegacy = adminBroadcastSchema.safeParse({
    type: 'EVENT',
    subject: 'Playdate in Malang',
    headline: 'Join Sunday Playdate',
    messageBody: '<p>Reserve your child seat now!</p>',
  });
  assert.equal(validLegacy.success, true);

  const unsafeCta = adminBroadcastSchema.safeParse({
    category: 'INFO',
    title: 'Bad Link',
    body: 'Attempting javascript protocol injection',
    ctaUrl: 'javascript:alert(1)',
  });
  assert.equal(unsafeCta.success, false);
});
