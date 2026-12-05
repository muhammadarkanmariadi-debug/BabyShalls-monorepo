import test from 'node:test';
import assert from 'node:assert/strict';
import { Hono } from 'hono';
import { isEventEnded } from '../../../src/lib/event-status';
import eventsRouter from '../../routes/events';
import { prisma } from '../prisma';

test('isEventEnded respects Asia/Jakarta (WIB) end-of-day cutoff', () => {
  const jan1Event = '2026-01-01T03:00:00.000Z'; // 10:00 WIB on Jan 1
  const jan1LateWib = new Date('2026-01-01T23:59:59+07:00').getTime();
  const jan2MidnightWib = new Date('2026-01-02T00:00:00+07:00').getTime();

  assert.equal(isEventEnded(jan1Event, jan1LateWib), false, 'Event must still be active on Jan 1 23:59:59 WIB');
  assert.equal(isEventEnded(jan1Event, jan2MidnightWib), true, 'Event must automatically end at Jan 2 00:00:00 WIB');
});

test('Public GET /events hides ended events and POST /events/register blocks them', async () => {
  const app = new Hono();
  app.route('/events', eventsRouter);

  const pastSlug = `past-workshop-${Date.now()}`;
  const pastEvent = await prisma.event.create({
    data: {
      title: 'Past Workshop Auto-Completed',
      slug: pastSlug,
      category: 'Workshop',
      description: 'Past workshop for auto-end test.',
      eventDate: new Date('2025-01-01T03:00:00.000Z'),
      timeString: '10:00 - 12:00 WIB',
      location: 'BabyShalls Boutique Malang',
      bannerImage: '/images/events/event-workshop-alam.png',
      price: 0,
      quota: 10,
      isActive: true,
      isDraft: false,
    },
  });

  try {
    const listRes = await app.request('/events');
    assert.equal(listRes.status, 200);
    const listJson = (await listRes.json()) as { data: Array<{ id: string }> };
    const found = listJson.data.find((e) => e.id === pastEvent.id);
    assert.equal(found, undefined, 'Ended event must be hidden from public GET /events');

    const regRes = await app.request('/events/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eventId: pastEvent.id,
        participantName: 'Parent Test',
        childName: 'Child Test',
        childAge: '5 years',
        whatsappNumber: '081234567890',
        ticketQuantity: 1,
      }),
    });
    assert.equal(regRes.status, 400);
    const regJson = (await regRes.json()) as { code?: string };
    assert.equal(regJson.code, 'EVENT_ENDED');
  } finally {
    await prisma.event.delete({ where: { id: pastEvent.id } }).catch(() => null);
  }
});
