import { Hono } from 'hono';
import { DiscountType } from '@/server/generated/prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { calculateCouponDiscount, resolveEffectiveUnitPrice } from '../lib/order-pricing';

const couponsRouter = new Hono();

const validateCouponSchema = z.object({
  code: z.string().trim().min(1, 'Coupon code is required.'),
  subtotal: z.coerce.number().min(0),
  shippingCost: z.coerce.number().min(0).optional().default(0),
  items: z
    .array(
      z.object({
        productId: z.string().trim().min(1),
        quantity: z.coerce.number().int().min(1).max(999),
      })
    )
    .optional(),
});

function formatCouponDto(c: {
  id: string;
  code: string;
  description: string | null;
  discountType: DiscountType;
  discountValue: unknown;
  minOrder: unknown;
  maxDiscount: unknown | null;
  maxUsage: number | null;
  usedCount: number;
  isActive: boolean;
  expiresAt: Date | null;
}) {
  return {
    id: c.id,
    code: c.code,
    description: c.description,
    discountType: c.discountType,
    discountValue: Number(c.discountValue),
    minOrder: Number(c.minOrder),
    maxDiscount: c.maxDiscount !== null ? Number(c.maxDiscount) : null,
    maxUsage: c.maxUsage,
    usedCount: c.usedCount,
    isActive: c.isActive,
    expiresAt: c.expiresAt ? c.expiresAt.toISOString() : null,
  };
}

couponsRouter.get('/active', async (c) => {
  try {
    const now = new Date();
    const coupons = await prisma.coupon.findMany({
      where: {
        isActive: true,
        deletedAt: null,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      orderBy: { createdAt: 'asc' },
    });

    const available = coupons
      .filter((cp) => cp.maxUsage === null || cp.usedCount < cp.maxUsage)
      .map(formatCouponDto);

    return c.json(
      { success: true, data: available },
      200,
      { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load active coupons.';
    return c.json({ success: false, error: message }, 500);
  }
});

couponsRouter.post('/validate', async (c) => {
  try {
    const body = await c.req.json();
    const parsed = validateCouponSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Invalid coupon validation payload.',
          code: 'VALIDATION_ERROR',
        },
        400
      );
    }

    const normalizedCode = parsed.data.code.toUpperCase();
    const { subtotal, shippingCost, items } = parsed.data;

    const coupon = await prisma.coupon.findUnique({ where: { code: normalizedCode } });
    if (!coupon || !coupon.isActive || coupon.deletedAt) {
      return c.json(
        { success: false, error: 'Coupon code was not found or is currently inactive.', code: 'NOT_FOUND' },
        404
      );
    }

    if (coupon.expiresAt && coupon.expiresAt <= new Date()) {
      return c.json({ success: false, error: 'Coupon code has expired.', code: 'VALIDATION_ERROR' }, 400);
    }

    if (coupon.maxUsage !== null && coupon.usedCount >= coupon.maxUsage) {
      return c.json(
        { success: false, error: 'Coupon usage quota has been reached.', code: 'VALIDATION_ERROR' },
        400
      );
    }

    let effectiveSubtotal = subtotal;
    let productDiscountWaived = 0;

    if (items && items.length > 0) {
      const requestedIds = Array.from(new Set(items.map((i) => i.productId)));
      const dbProducts = await prisma.product.findMany({
        where: {
          deletedAt: null,
          OR: [{ id: { in: requestedIds } }, { slug: { in: requestedIds } }],
        },
        select: { id: true, slug: true, price: true, originalPrice: true },
      });

      let regularSum = 0;
      let saleSum = 0;
      let matchedCount = 0;

      for (const item of items) {
        const dbProd = dbProducts.find(
          (p) => p.id === item.productId || p.slug === item.productId
        );
        if (!dbProd) continue;
        matchedCount += 1;
        regularSum += resolveEffectiveUnitPrice(dbProd, true) * item.quantity;
        saleSum += resolveEffectiveUnitPrice(dbProd, false) * item.quantity;
      }

      if (matchedCount > 0) {
        effectiveSubtotal = regularSum;
        productDiscountWaived = Math.max(0, regularSum - saleSum);
      }
    }

    const minOrder = Number(coupon.minOrder);
    if (effectiveSubtotal < minOrder) {
      return c.json(
        {
          success: false,
          error: `Minimum subtotal for this coupon is IDR ${minOrder.toLocaleString('en-US')}.`,
          code: 'VALIDATION_ERROR',
        },
        400
      );
    }

    const discountValue = Number(coupon.discountValue);
    const maxDiscount = coupon.maxDiscount !== null ? Number(coupon.maxDiscount) : null;
    const discountAmount = calculateCouponDiscount({
      discountType: coupon.discountType,
      discountValue,
      maxDiscount,
      subtotal: effectiveSubtotal,
      shippingCost,
    });

    return c.json({
      success: true,
      data: {
        valid: true,
        coupon: formatCouponDto(coupon),
        discountAmount,
        effectiveSubtotal,
        productDiscountWaived,
      },
      message: `Coupon ${coupon.code} applied successfully.`,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to validate coupon.';
    return c.json({ success: false, error: message }, 500);
  }
});

export default couponsRouter;
