import { Hono } from 'hono';
import { prisma } from '../lib/prisma';
import { buildDeletedUniqueValue } from '../lib/soft-delete';
import { requireAdmin, requireAuth, type AuthVariables } from '../middleware/auth';
import {
  adminShortlinkCreateSchema,
  adminShortlinkUpdateSchema,
  formatZodFieldErrors,
} from '../lib/admin-validation';

const adminShortlinksRouter = new Hono<{ Variables: AuthVariables }>();
adminShortlinksRouter.use('*', requireAuth, requireAdmin);

function getPrismaErrorCode(err: unknown): string | undefined {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    const code = (err as { code?: unknown }).code;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

function generateAutoSlug(): string {
  const random = Array.from(crypto.getRandomValues(new Uint8Array(3)))
    .map((b) => b.toString(36).padStart(2, '0'))
    .join('')
    .slice(0, 5);
  return `bs-${random}`;
}

adminShortlinksRouter.get('/', async (c) => {
  try {
    const links = await prisma.shortLink.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    return c.json({ success: true, data: links });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load shortlinks.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminShortlinksRouter.post('/', async (c) => {
  try {
    const body = await c.req.json();
    const parsed = adminShortlinkCreateSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Invalid shortlink payload.',
          code: 'VALIDATION_ERROR',
          fieldErrors: formatZodFieldErrors(parsed.error),
        },
        400
      );
    }

    let code = parsed.data.code?.trim() || '';
    if (code) {
      const existing = await prisma.shortLink.findFirst({
        where: { deletedAt: null, code: { equals: code, mode: 'insensitive' } },
        select: { id: true },
      });
      if (existing) {
        return c.json(
          {
            success: false,
            error: `Shortlink slug "${code}" is already in use.`,
            fieldErrors: { code: 'This slug is already in use.' },
          },
          409
        );
      }
    } else {
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const candidate = generateAutoSlug();
        const clash = await prisma.shortLink.findFirst({
          where: { deletedAt: null, code: { equals: candidate, mode: 'insensitive' } },
          select: { id: true },
        });
        if (!clash) {
          code = candidate;
          break;
        }
      }
      if (!code) code = `bs-${Date.now().toString(36)}`;
    }

    const created = await prisma.shortLink.create({
      data: {
        code,
        targetUrl: parsed.data.targetUrl,
        title: parsed.data.title || null,
        isActive: parsed.data.isActive,
      },
    });
    return c.json({ success: true, data: created }, 201);
  } catch (err: unknown) {
    if (getPrismaErrorCode(err) === 'P2002') {
      return c.json({ success: false, error: 'Shortlink slug is already in use.' }, 409);
    }
    const message = err instanceof Error ? err.message : 'Failed to create shortlink.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminShortlinksRouter.patch('/:id', async (c) => {
  try {
    const id = c.req.param('id');
    const body = await c.req.json();
    const parsed = adminShortlinkUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Invalid shortlink update payload.',
          code: 'VALIDATION_ERROR',
          fieldErrors: formatZodFieldErrors(parsed.error),
        },
        400
      );
    }

    if (parsed.data.code) {
      const existing = await prisma.shortLink.findFirst({
        where: {
          deletedAt: null,
          code: { equals: parsed.data.code, mode: 'insensitive' },
          id: { not: id },
        },
        select: { id: true },
      });
      if (existing) {
        return c.json(
          {
            success: false,
            error: `Shortlink slug "${parsed.data.code}" is already in use.`,
            fieldErrors: { code: 'This slug is already in use.' },
          },
          409
        );
      }
    }

    const updated = await prisma.shortLink.update({
      where: { id },
      data: parsed.data,
    });
    return c.json({ success: true, data: updated });
  } catch (err: unknown) {
    const errCode = getPrismaErrorCode(err);
    if (errCode === 'P2025') {
      return c.json({ success: false, error: 'Shortlink not found.' }, 404);
    }
    if (errCode === 'P2002') {
      return c.json({ success: false, error: 'Shortlink slug is already in use.' }, 409);
    }
    const message = err instanceof Error ? err.message : 'Failed to update shortlink.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminShortlinksRouter.delete('/:id', async (c) => {
  try {
    const id = c.req.param('id');
    const existing = await prisma.shortLink.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, code: true },
    });
    if (!existing) {
      return c.json({ success: false, error: 'Shortlink not found.' }, 404);
    }
    const ts = Date.now();
    await prisma.shortLink.update({
      where: { id },
      data: {
        deletedAt: new Date(ts),
        isActive: false,
        code: buildDeletedUniqueValue(existing.code, 80, ts) ?? existing.code,
      },
    });
    return c.json({ success: true, message: 'Shortlink archived successfully.' });
  } catch (err: unknown) {
    if (getPrismaErrorCode(err) === 'P2025') {
      return c.json({ success: false, error: 'Shortlink not found.' }, 404);
    }
    const message = err instanceof Error ? err.message : 'Failed to archive shortlink.';
    return c.json({ success: false, error: message }, 500);
  }
});

export default adminShortlinksRouter;
