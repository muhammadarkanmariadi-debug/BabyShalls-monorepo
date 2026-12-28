import { Hono } from 'hono';
import { prisma } from '../lib/prisma';
import { buildDeletedUniqueValue } from '../lib/soft-delete';
import { publishBroadcastNotification } from '../lib/broadcast';
import { requireAdmin, requireAuth, type AuthVariables } from '../middleware/auth';
import {
  adminCouponCreateSchema,
  adminCouponUpdateSchema,
  formatZodFieldErrors,
} from '../lib/admin-validation';

const adminCouponsRouter = new Hono<{ Variables: AuthVariables }>();
adminCouponsRouter.use('*', requireAuth, requireAdmin);

function parseExpiresAtDate(raw?: string | null): Date | null | undefined {
  if (raw === undefined) return undefined;
  if (!raw) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return new Date(`${raw}T23:59:59.999Z`);
  }
  return new Date(raw);
}

function getPrismaErrorCode(err: unknown): string | undefined {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    const code = (err as { code?: unknown }).code;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

adminCouponsRouter.get('/', async (c) => {
  try {
    const coupons = await prisma.coupon.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    return c.json({
      success: true,
      data: coupons.map((cp) => ({
        ...cp,
        discountValue: Number(cp.discountValue),
        maxDiscount: cp.maxDiscount !== null ? Number(cp.maxDiscount) : null,
        minOrder: Number(cp.minOrder),
      })),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load promo coupons.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminCouponsRouter.post('/', async (c) => {
  try {
    const body = await c.req.json();
    const parsed = adminCouponCreateSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Invalid coupon payload.',
          code: 'VALIDATION_ERROR',
          fieldErrors: formatZodFieldErrors(parsed.error),
        },
        400
      );
    }

    const { broadcastEmail, broadcastNotification, expiresAt, ...couponData } = parsed.data;
    const code = couponData.code.toUpperCase();
    const existing = await prisma.coupon.findUnique({ where: { code } });
    if (existing) {
      return c.json(
        {
          success: false,
          error: `Coupon code "${code}" already exists.`,
          fieldErrors: { code: 'This coupon code already exists.' },
        },
        409
      );
    }

    const created = await prisma.coupon.create({
      data: {
        ...couponData,
        code,
        maxDiscount: couponData.discountType === 'PERCENTAGE' ? couponData.maxDiscount ?? null : null,
        expiresAt: parseExpiresAtDate(expiresAt) ?? null,
      },
    });

    if ((broadcastNotification ?? broadcastEmail) && created.isActive) {
      const discountLabel =
        created.discountType === 'PERCENTAGE'
          ? `${Number(created.discountValue)}% OFF`
          : created.discountType === 'SHIPPING_SUBSIDY'
            ? `Rp ${Number(created.discountValue).toLocaleString('id-ID')} Shipping Subsidy`
            : `Rp ${Number(created.discountValue).toLocaleString('id-ID')} OFF`;

      await publishBroadcastNotification({
        category: 'PROMO',
        referenceId: created.id,
        title: `New Promo: Use Code ${created.code} for ${discountLabel}!`,
        badgeText: 'EXCLUSIVE STORE PROMO',
        body:
          created.description ||
          'Redeem this promo code at checkout for your curated books and Montessori wooden toys order.',
        highlightCode: created.code,
        ctaLabel: 'Shop Now',
        ctaUrl: '/shop',
        audience: 'ALL_USERS',
      }).catch(() => null);
    }

    return c.json(
      {
        success: true,
        data: {
          ...created,
          discountValue: Number(created.discountValue),
          maxDiscount: created.maxDiscount !== null ? Number(created.maxDiscount) : null,
          minOrder: Number(created.minOrder),
        },
      },
      201
    );
  } catch (err: unknown) {
    if (getPrismaErrorCode(err) === 'P2002') {
      return c.json({ success: false, error: 'Coupon code already exists.' }, 409);
    }
    const message = err instanceof Error ? err.message : 'Failed to create coupon.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminCouponsRouter.patch('/:id', async (c) => {
  try {
    const id = c.req.param('id');
    const body = await c.req.json();
    const parsed = adminCouponUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Invalid coupon update payload.',
          code: 'VALIDATION_ERROR',
          fieldErrors: formatZodFieldErrors(parsed.error),
        },
        400
      );
    }

    const existing = await prisma.coupon.findUnique({ where: { id } });
    if (!existing) {
      return c.json({ success: false, error: 'Coupon not found.' }, 404);
    }

    const nextType = parsed.data.discountType ?? existing.discountType;
    const nextValue = parsed.data.discountValue ?? Number(existing.discountValue);
    if (nextType === 'PERCENTAGE' && nextValue > 100) {
      return c.json(
        {
          success: false,
          error: 'Percentage discount cannot exceed 100%.',
          code: 'VALIDATION_ERROR',
          fieldErrors: { discountValue: 'Percentage discount cannot exceed 100%.' },
        },
        400
      );
    }

    const { broadcastEmail: _ignored, expiresAt, code, ...rest } = parsed.data;
    void _ignored;
    const updated = await prisma.coupon.update({
      where: { id },
      data: {
        ...rest,
        ...(code !== undefined ? { code: code.toUpperCase() } : {}),
        ...(expiresAt !== undefined ? { expiresAt: parseExpiresAtDate(expiresAt) ?? null } : {}),
        ...(nextType !== 'PERCENTAGE' && parsed.data.maxDiscount === undefined
          ? { maxDiscount: null }
          : {}),
      },
    });

    return c.json({
      success: true,
      data: {
        ...updated,
        discountValue: Number(updated.discountValue),
        maxDiscount: updated.maxDiscount !== null ? Number(updated.maxDiscount) : null,
        minOrder: Number(updated.minOrder),
      },
    });
  } catch (err: unknown) {
    const errCode = getPrismaErrorCode(err);
    if (errCode === 'P2002') {
      return c.json({ success: false, error: 'Coupon code already exists.' }, 409);
    }
    if (errCode === 'P2025') {
      return c.json({ success: false, error: 'Coupon not found.' }, 404);
    }
    const message = err instanceof Error ? err.message : 'Failed to update coupon.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminCouponsRouter.delete('/:id', async (c) => {
  try {
    const id = c.req.param('id');
    const existing = await prisma.coupon.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, code: true },
    });
    if (!existing) {
      return c.json({ success: false, error: 'Coupon not found.' }, 404);
    }
    const ts = Date.now();
    await prisma.coupon.update({
      where: { id },
      data: {
        deletedAt: new Date(ts),
        isActive: false,
        code: buildDeletedUniqueValue(existing.code, 80, ts) ?? existing.code,
      },
    });
    return c.json({ success: true, data: { id }, message: 'Coupon archived successfully.' });
  } catch (err: unknown) {
    if (getPrismaErrorCode(err) === 'P2025') {
      return c.json({ success: false, error: 'Coupon not found.' }, 404);
    }
    const message = err instanceof Error ? err.message : 'Failed to archive coupon.';
    return c.json({ success: false, error: message }, 500);
  }
});

export default adminCouponsRouter;
