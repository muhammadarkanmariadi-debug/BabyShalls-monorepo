import { Hono } from 'hono';
import { DiscountType } from '@/server/generated/prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { verifyJwt } from '../lib/jwt';
import { createGatewayPayment, getPublicSiteUrl } from '../lib/payment-gateway';
import { runWithIdempotency } from '../middleware/idempotency';
import { ALL_EVENTS } from '@/src/data/eventsData';
import { isEventEnded } from '@/src/lib/event-status';

const eventsRouter = new Hono();

const registerEventSchema = z.object({
  eventId: z.string().trim().min(1),
  participantName: z.string().trim().min(2).max(100),
  childName: z.string().trim().max(100).optional().nullable(),
  childAge: z.string().trim().max(50).optional().nullable(),
  whatsappNumber: z
    .string()
    .trim()
    .transform((val) => val.replace(/[\s()-]/g, ''))
    .refine(
      (val) => /^(?:\+62|62|0)8[0-9]{7,13}$/.test(val),
      'Invalid WhatsApp number format. Please enter a valid number (e.g. 081234567890).'
    ),
  ticketQuantity: z.coerce.number().int().min(1).max(10).default(1),
  couponCode: z.string().trim().max(50).optional().nullable(),
  unitPrice: z.coerce.number().min(0).optional(),
});

eventsRouter.get('/', async (c) => {
  try {
    const events = await prisma.event.findMany({
      where: { isActive: true, isDraft: false, deletedAt: null },
      orderBy: { eventDate: 'asc' },
    });

    const enriched = events
      .filter((ev) => !isEventEnded(ev.eventDate))
      .map((ev) => ({
        ...ev,
        price: Number(ev.price),
      }));

    return c.json(
      { success: true, data: enriched },
      200,
      { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load events.';
    return c.json({ success: false, error: message }, 500);
  }
});

eventsRouter.get('/:idOrSlug', async (c) => {
  const idOrSlug = (c.req.param('idOrSlug') || '').trim();
  try {
    let event = await prisma.event.findFirst({
      where: {
        deletedAt: null,
        isDraft: false,
        isActive: true,
        OR: [
          { id: idOrSlug },
          { slug: { equals: idOrSlug, mode: 'insensitive' } },
        ],
      },
    });

    if (!event) {
      const staticEvent = ALL_EVENTS.find((e) => e.id === idOrSlug || e.id === idOrSlug.toLowerCase());
      if (staticEvent) {
        event = await prisma.event.create({
          data: {
            title: staticEvent.title,
            slug: staticEvent.id,
            category: staticEvent.category || 'Workshop',
            description: staticEvent.description || 'Curated children workshop at BabyShalls Malang.',
            eventDate: new Date('2026-12-06T03:00:00.000Z'),
            timeString: staticEvent.time || '10:00 - 12:00 WIB',
            location: staticEvent.location || 'BabyShalls Malang',
            bannerImage: staticEvent.image || '/images/events/event-workshop-alam.png',
            price: staticEvent.price || 0,
            quota: staticEvent.quotaTotal || 20,
            isActive: true,
          },
        });
      }
    }

    if (!event) {
      return c.json(
        { success: false, error: 'Workshop event not found.', code: 'NOT_FOUND' },
        404
      );
    }

    return c.json(
      {
        success: true,
        data: {
          ...event,
          price: Number(event.price),
          isEnded: isEventEnded(event.eventDate),
        },
      },
      200,
      { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load workshop details.';
    return c.json({ success: false, error: message }, 500);
  }
});

eventsRouter.post('/register', async (c) => {
  const rawBody = await c.req.text();
  return runWithIdempotency(c, rawBody, async () => {
    let body: unknown;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return { status: 400, body: { success: false, error: 'Invalid JSON payload.' } };
    }

    const parsed = registerEventSchema.safeParse(body);
    if (!parsed.success) {
      return {
        status: 400,
        body: {
          success: false,
          error: parsed.error.issues[0]?.message || 'Invalid event registration data.',
          code: 'VALIDATION_ERROR',
        },
      };
    }

    const authHeader = c.req.header('authorization');
    const authUser =
      authHeader && authHeader.startsWith('Bearer ')
        ? await verifyJwt(authHeader.slice(7).trim())
        : null;

    const { eventId, participantName, childName, childAge, whatsappNumber, ticketQuantity, couponCode } = parsed.data;
    const randomSuffix = (crypto.getRandomValues(new Uint32Array(1))[0] % 900) + 100;
    const ticketCode = `BS-EVT-${Date.now().toString().slice(-6)}-${randomSuffix}`;
    const midtransOrderId = `BS-EVT-PAY-${Date.now()}`;

    let event = await prisma.event.findFirst({
      where: { deletedAt: null, OR: [{ id: eventId }, { slug: eventId }] },
    });

    if (!event) {
      const staticEvent = ALL_EVENTS.find((e) => e.id === eventId || e.id === eventId.toLowerCase());
      if (staticEvent) {
        event = await prisma.event.create({
          data: {
            title: staticEvent.title,
            slug: staticEvent.id,
            category: staticEvent.category || 'Workshop',
            description: staticEvent.description || 'Workshop edukatif anak BabyShalls Malang.',
            eventDate: new Date('2026-12-06T03:00:00.000Z'),
            timeString: staticEvent.time || '10.00 - 12.00 WIB',
            location: staticEvent.location || 'BabyShalls Malang',
            bannerImage: staticEvent.image || '/images/events/event-workshop-alam.png',
            price: staticEvent.price || 0,
            quota: staticEvent.quotaTotal || 20,
            isActive: true,
          },
        });
      }
    }

    if (!event) {
      return { status: 404, body: { success: false, error: 'Workshop event not found.', code: 'NOT_FOUND' } };
    }

    if (isEventEnded(event.eventDate)) {
      return {
        status: 400,
        body: { success: false, error: 'This workshop has already ended.', code: 'EVENT_ENDED' },
      };
    }

    if (event.quota < ticketQuantity) {
      return {
        status: 400,
        body: { success: false, error: 'Participant quota for this workshop is full.', code: 'QUOTA_FULL' },
      };
    }

    const subtotal = Number(event.price) * ticketQuantity;
    let discountAmount = 0;

    if (couponCode) {
      const coupon = await prisma.coupon.findUnique({ where: { code: couponCode.toUpperCase() } });
      if (coupon && coupon.isActive && !coupon.deletedAt && subtotal >= Number(coupon.minOrder)) {
        const val = Number(coupon.discountValue);
        if (coupon.discountType === DiscountType.PERCENTAGE) {
          const raw = Math.round((subtotal * val) / 100);
          discountAmount = coupon.maxDiscount ? Math.min(raw, Number(coupon.maxDiscount)) : raw;
        } else {
          discountAmount = Math.min(val, subtotal);
        }
      }
    }

    const grandTotal = Math.max(0, subtotal - discountAmount);
    const isPaidEvent = grandTotal > 0;

    let paymentGateway: string | null = null;
    let snapToken: string | null = null;
    let redirectUrl: string | null = null;
    if (isPaidEvent) {
      const siteUrl = getPublicSiteUrl();
      const eventSlugOrId = encodeURIComponent(event.slug || event.id);
      try {
        const payRes = await createGatewayPayment({
          referenceId: midtransOrderId,
          grandTotal,
          items: [
            {
              id: event.id,
              name: event.title,
              price: grandTotal / ticketQuantity,
              quantity: ticketQuantity,
            },
          ],
          customer: {
            name: participantName,
            phone: whatsappNumber,
          },
          returnUrl: `${siteUrl}/events/${eventSlugOrId}/register?payment=paid&ticket=${encodeURIComponent(ticketCode)}`,
          cancelUrl: `${siteUrl}/events/${eventSlugOrId}/register?payment=pending&ticket=${encodeURIComponent(ticketCode)}`,
          devTokenPrefix: 'evt-dev',
        });
        paymentGateway = payRes.gateway;
        snapToken = payRes.token;
        redirectUrl = payRes.redirectUrl;
      } catch (err) {
        console.warn('⚠️ Payment creation for event registration failed:', err);
      }
    }

    const registration = await prisma.$transaction(async (tx) => {
      await tx.event.update({
        where: { id: event.id },
        data: { quota: { decrement: ticketQuantity } },
      });

      return tx.eventRegistration.create({
        data: {
          eventId: event.id,
          userId: authUser?.id ?? null,
          participantName,
          childName: childName ?? '',
          childAge: childAge ?? '',
          whatsappNumber,
          ticketQuantity,
          ticketCode,
          paymentStatus: isPaidEvent ? 'PENDING' : 'FREE',
          status: isPaidEvent ? 'PENDING_PAYMENT' : 'CONFIRMED',
          paymentGateway: isPaidEvent ? paymentGateway : null,
          paymentUrl: isPaidEvent ? redirectUrl : null,
          midtransOrderId: isPaidEvent ? midtransOrderId : null,
        },
      });
    });

    return {
      status: 201,
      body: {
        success: true,
        data: {
          ...registration,
          totalPaid: grandTotal,
          paymentGateway,
          snapToken,
          redirectUrl,
        },
      },
    };
  });
});

export default eventsRouter;

