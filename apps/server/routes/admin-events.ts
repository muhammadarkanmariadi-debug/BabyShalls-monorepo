import { Hono } from 'hono';
import { Prisma } from '@/server/generated/prisma/client';
import { prisma } from '../lib/prisma';
import { buildDeletedUniqueValue } from '../lib/soft-delete';
import { publishBroadcastNotification } from '../lib/broadcast';
import { requireAdmin, requireAuth, type AuthVariables } from '../middleware/auth';
import {
  adminEventCreateSchema,
  adminEventRegUpdateSchema,
  adminEventUpdateSchema,
  formatZodFieldErrors,
  sanitizeBroadcastHtml,
} from '../lib/admin-validation';

const adminEventsRouter = new Hono<{ Variables: AuthVariables }>();
adminEventsRouter.use('*', requireAuth, requireAdmin);

function toNullableJson(
  value: unknown
): Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput | undefined {
  if (value === undefined) return undefined;
  if (value === null) return Prisma.JsonNull;
  return value as Prisma.InputJsonValue;
}

function getPrismaErrorCode(err: unknown): string | undefined {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    const code = (err as { code?: unknown }).code;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

adminEventsRouter.get('/', async (c) => {
  try {
    const events = await prisma.event.findMany({
      where: { deletedAt: null },
      orderBy: { eventDate: 'desc' },
      include: { _count: { select: { registrations: true } } },
    });
    return c.json({
      success: true,
      data: events.map((ev) => ({
        ...ev,
        price: Number(ev.price),
        registrationsCount: ev._count.registrations,
      })),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load workshops.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminEventsRouter.post('/', async (c) => {
  try {
    const body = await c.req.json();
    const parsed = adminEventCreateSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Invalid event payload.',
          code: 'VALIDATION_ERROR',
          fieldErrors: formatZodFieldErrors(parsed.error),
        },
        400
      );
    }

    const { agenda, broadcastEmail, broadcastNotification, description, ...rest } = parsed.data;
    const baseSlug =
      rest.slug ||
      rest.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') ||
      'workshop';
    const slug = rest.slug ? baseSlug : `${baseSlug}-${Date.now().toString().slice(-4)}`;
    const shortCode = rest.shortCode?.trim() || slug;

    const sanitizedDescription = sanitizeBroadcastHtml(description);

    const created = await prisma.event.create({
      data: {
        ...rest,
        description: sanitizedDescription,
        slug,
        shortCode,
        eventDate: new Date(rest.eventDate),
        agenda: toNullableJson(agenda),
      },
    });

    if ((broadcastNotification ?? broadcastEmail) && !rest.isDraft) {
      const eventPath = `/events/${encodeURIComponent(created.slug || created.id)}`;
      const dateStr = created.eventDate.toLocaleDateString('en-US', { dateStyle: 'medium' });
      await publishBroadcastNotification({
        category: 'EVENT',
        referenceId: created.id,
        title: `New Workshop: ${created.title}`,
        badgeText: 'UPCOMING WORKSHOP',
        bodyHtml: created.description,
        body: `Join us on ${dateStr} (${created.timeString}) at ${created.location}.`,
        ctaLabel: 'Reserve Workshop Seat',
        ctaUrl: eventPath,
        audience: 'ALL_USERS',
      }).catch(() => null);
    }

    return c.json(
      {
        success: true,
        data: {
          ...created,
          price: Number(created.price),
          registrationsCount: 0,
        },
      },
      201
    );
  } catch (err: unknown) {
    if (getPrismaErrorCode(err) === 'P2002') {
      return c.json(
        { success: false, error: 'An event with this slug already exists.' },
        409
      );
    }
    const message = err instanceof Error ? err.message : 'Failed to create event.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminEventsRouter.get('/:id', async (c) => {
  try {
    const id = c.req.param('id');
    const event = await prisma.event.findUnique({
      where: { id },
      include: { _count: { select: { registrations: true } } },
    });
    if (!event) return c.json({ success: false, error: 'Event not found.' }, 404);
    return c.json({
      success: true,
      data: {
        ...event,
        price: Number(event.price),
        registrationsCount: event._count.registrations,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load event details.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminEventsRouter.patch('/:id', async (c) => {
  try {
    const id = c.req.param('id');
    const body = await c.req.json();
    const parsed = adminEventUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Invalid event update payload.',
          code: 'VALIDATION_ERROR',
          fieldErrors: formatZodFieldErrors(parsed.error),
        },
        400
      );
    }

    const { agenda, broadcastEmail: _ignoredBroadcast, eventDate, description, ...rest } = parsed.data;
    void _ignoredBroadcast;

    const updated = await prisma.event.update({
      where: { id },
      data: {
        ...rest,
        ...(description !== undefined ? { description: sanitizeBroadcastHtml(description) } : {}),
        ...(eventDate !== undefined ? { eventDate: new Date(eventDate) } : {}),
        ...(agenda !== undefined ? { agenda: toNullableJson(agenda) } : {}),
      },
      include: { _count: { select: { registrations: true } } },
    });

    return c.json({
      success: true,
      data: {
        ...updated,
        price: Number(updated.price),
        registrationsCount: updated._count.registrations,
      },
    });
  } catch (err: unknown) {
    const code = getPrismaErrorCode(err);
    if (code === 'P2025') {
      return c.json({ success: false, error: 'Event not found.' }, 404);
    }
    if (code === 'P2002') {
      return c.json(
        { success: false, error: 'An event with this slug already exists.' },
        409
      );
    }
    const message = err instanceof Error ? err.message : 'Failed to update event.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminEventsRouter.delete('/:id', async (c) => {
  try {
    const id = c.req.param('id');
    const existing = await prisma.event.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, slug: true, shortCode: true },
    });
    if (!existing) {
      return c.json({ success: false, error: 'Event not found.' }, 404);
    }
    const ts = Date.now();
    await prisma.event.update({
      where: { id },
      data: {
        deletedAt: new Date(ts),
        isActive: false,
        slug: buildDeletedUniqueValue(existing.slug, 120, ts) ?? existing.slug,
        ...(existing.shortCode
          ? { shortCode: buildDeletedUniqueValue(existing.shortCode, 60, ts) }
          : {}),
      },
    });
    return c.json({ success: true, message: 'Workshop archived successfully.' });
  } catch (err: unknown) {
    if (getPrismaErrorCode(err) === 'P2025') {
      return c.json({ success: false, error: 'Event not found.' }, 404);
    }
    const message = err instanceof Error ? err.message : 'Failed to archive workshop.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminEventsRouter.get('/:id/registrations', async (c) => {
  try {
    const id = c.req.param('id');
    const regs = await prisma.eventRegistration.findMany({
      where: { eventId: id },
      orderBy: { createdAt: 'desc' },
    });
    return c.json({ success: true, data: regs });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load attendee registrations.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminEventsRouter.post('/check-in', async (c) => {
  try {
    const body = (await c.req.json()) as { ticketCode?: string };
    const ticketCode = String(body.ticketCode || '').trim().toUpperCase();
    if (!ticketCode) {
      return c.json({ success: false, error: 'Ticket code is required.' }, 400);
    }

    const reg = await prisma.eventRegistration.findUnique({
      where: { ticketCode },
      include: {
        event: {
          select: { id: true, title: true, eventDate: true, timeString: true, location: true },
        },
      },
    });

    if (!reg) {
      return c.json({ success: false, error: 'Ticket not found.' }, 404);
    }

    if (reg.paymentStatus === 'PENDING') {
      return c.json(
        {
          success: false,
          error: 'This paid ticket has not been settled yet (payment status: PENDING).',
        },
        400
      );
    }

    if (reg.status === 'CHECKED_IN') {
      return c.json({
        success: true,
        alreadyCheckedIn: true,
        message: 'Ticket has already been checked in previously.',
        data: reg,
      });
    }

    const claim = await prisma.eventRegistration.updateMany({
      where: { id: reg.id, status: { not: 'CHECKED_IN' } },
      data: { status: 'CHECKED_IN' },
    });

    const latest = await prisma.eventRegistration.findUnique({
      where: { id: reg.id },
      include: {
        event: {
          select: { id: true, title: true, eventDate: true, timeString: true, location: true },
        },
      },
    });

    if (claim.count === 0) {
      return c.json({
        success: true,
        alreadyCheckedIn: true,
        message: 'Ticket has already been checked in previously.',
        data: latest ?? reg,
      });
    }

    return c.json({
      success: true,
      alreadyCheckedIn: false,
      data: latest ?? { ...reg, status: 'CHECKED_IN' },
      message: 'Attendee check-in successful!',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to process ticket check-in.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminEventsRouter.patch('/registrations/:regId', async (c) => {
  try {
    const regId = c.req.param('regId');
    const body = await c.req.json();
    const parsed = adminEventRegUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Invalid registration update payload.',
          code: 'VALIDATION_ERROR',
          fieldErrors: formatZodFieldErrors(parsed.error),
        },
        400
      );
    }

    const updated = await prisma.eventRegistration.update({
      where: { id: regId },
      data: {
        ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
        ...(parsed.data.paymentStatus !== undefined
          ? { paymentStatus: parsed.data.paymentStatus }
          : {}),
      },
    });
    return c.json({ success: true, data: updated });
  } catch (err: unknown) {
    if (getPrismaErrorCode(err) === 'P2025') {
      return c.json({ success: false, error: 'Registration record not found.' }, 404);
    }
    const message = err instanceof Error ? err.message : 'Failed to update registration status.';
    return c.json({ success: false, error: message }, 500);
  }
});

export default adminEventsRouter;
