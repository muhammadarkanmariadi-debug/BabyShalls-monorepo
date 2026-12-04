import { Hono } from 'hono';
import { OrderStatus, Prisma } from '@/server/generated/prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { delCacheByPattern } from '../lib/redis';
import { dispatchBroadcastToSubscribers } from '../lib/broadcast';
import { requireAdmin, requireAuth, type AuthVariables } from '../middleware/auth';
import { cancelOrderAndRestoreInventory } from './orders';
import {
  adminBookRequestUpdateSchema,
  adminBroadcastSchema,
  adminOrderStatusSchema,
  adminOrderWaybillSchema,
  adminProductCreateSchema,
  adminProductUpdateSchema,
  formatZodFieldErrors,
  sanitizeBroadcastHtml,
} from '../lib/admin-validation';

const adminDashboardRouter = new Hono<{ Variables: AuthVariables }>();
adminDashboardRouter.use('*', requireAuth, requireAdmin);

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

adminDashboardRouter.get('/stats', async (c) => {
  try {
    const paidStatuses: OrderStatus[] = [
      OrderStatus.PAID,
      OrderStatus.PROCESSING,
      OrderStatus.SHIPPED,
      OrderStatus.COMPLETED,
    ];
    const [
      totalOrders,
      pendingOrdersCount,
      paidAgg,
      totalProducts,
      totalEventRegistrations,
      totalBookRequests,
      pendingBookRequests,
      totalUsers,
    ] = await Promise.all([
      prisma.order.count(),
      prisma.order.count({
        where: { status: { in: [OrderStatus.PAID, OrderStatus.PROCESSING] } },
      }),
      prisma.order.aggregate({
        where: { status: { in: paidStatuses } },
        _sum: { grandTotal: true },
      }),
      prisma.product.count(),
      prisma.eventRegistration.count(),
      prisma.bookRequest.count(),
      prisma.bookRequest.count({ where: { status: 'PENDING' } }),
      prisma.user.count({ where: { role: 'USER' } }),
    ]);

    return c.json({
      success: true,
      data: {
        totalOrders,
        pendingOrdersCount,
        totalRevenue: Number(paidAgg._sum.grandTotal || 0),
        totalProducts,
        totalEventRegistrations,
        totalBookRequests,
        pendingBookRequests,
        pendingRequests: pendingBookRequests,
        totalUsers,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load dashboard statistics.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminDashboardRouter.get('/orders', async (c) => {
  try {
    const orders = await prisma.order.findMany({
      include: {
        user: { select: { name: true, email: true, phone: true } },
        items: {
          include: {
            product: {
              select: { name: true, slug: true, sku: true, condition: true, prelovedGrade: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 500,
    });

    return c.json({
      success: true,
      data: orders.map((o) => ({
        ...o,
        totalAmount: Number(o.totalAmount),
        discountAmount: Number(o.discountAmount),
        shippingCost: Number(o.shippingCost),
        grandTotal: Number(o.grandTotal),
        items: o.items.map((it) => ({ ...it, price: Number(it.price) })),
      })),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load orders.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminDashboardRouter.patch('/orders/:id/waybill', async (c) => {
  try {
    const id = c.req.param('id');
    const body = await c.req.json();
    const parsed = adminOrderWaybillSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Invalid waybill payload.',
          code: 'VALIDATION_ERROR',
          fieldErrors: formatZodFieldErrors(parsed.error),
        },
        400
      );
    }

    const existing = await prisma.order.findUnique({
      where: { id },
      select: { id: true, status: true },
    });
    if (!existing) {
      return c.json({ success: false, error: 'Order not found.' }, 404);
    }
    if (existing.status === OrderStatus.CANCELLED) {
      return c.json(
        { success: false, error: 'Cannot assign a waybill to a cancelled order.' },
        400
      );
    }

    const updated = await prisma.order.update({
      where: { id },
      data: {
        courierCode: parsed.data.courierCode.toLowerCase(),
        courierService: parsed.data.courierService || undefined,
        waybillNumber: parsed.data.waybillNumber.toUpperCase(),
        status: existing.status === OrderStatus.COMPLETED ? OrderStatus.COMPLETED : OrderStatus.SHIPPED,
      },
    });

    return c.json({
      success: true,
      data: {
        ...updated,
        totalAmount: Number(updated.totalAmount),
        discountAmount: Number(updated.discountAmount),
        shippingCost: Number(updated.shippingCost),
        grandTotal: Number(updated.grandTotal),
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update waybill number.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminDashboardRouter.patch('/orders/:id/status', async (c) => {
  try {
    const id = c.req.param('id');
    const body = await c.req.json();
    const parsed = adminOrderStatusSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Invalid order status payload.',
          code: 'VALIDATION_ERROR',
          fieldErrors: formatZodFieldErrors(parsed.error),
        },
        400
      );
    }

    const existing = await prisma.order.findUnique({
      where: { id },
      select: { id: true, status: true },
    });
    if (!existing) {
      return c.json({ success: false, error: 'Order not found.' }, 404);
    }

    if (parsed.data.status === OrderStatus.CANCELLED) {
      if (existing.status === OrderStatus.CANCELLED) {
        const current = await prisma.order.findUnique({ where: { id } });
        return c.json({ success: true, data: current });
      }

      const cancellableStatuses: OrderStatus[] = [
        OrderStatus.PENDING_PAYMENT,
        OrderStatus.PAID,
        OrderStatus.PROCESSING,
        OrderStatus.SHIPPED,
        OrderStatus.COMPLETED,
      ];
      await prisma.$transaction((tx) =>
        cancelOrderAndRestoreInventory(tx, id, cancellableStatuses)
      );
      const updated = await prisma.order.findUnique({ where: { id } });
      return c.json({ success: true, data: updated });
    }

    if (existing.status === OrderStatus.CANCELLED) {
      return c.json(
        {
          success: false,
          error: 'Cancelled orders cannot be transitioned back to an active status.',
        },
        400
      );
    }

    const waybillUpdate =
      parsed.data.waybillNumber === undefined
        ? undefined
        : parsed.data.waybillNumber
          ? parsed.data.waybillNumber.toUpperCase()
          : null;

    const updated = await prisma.order.update({
      where: { id },
      data: {
        status: parsed.data.status,
        ...(waybillUpdate !== undefined ? { waybillNumber: waybillUpdate } : {}),
      },
    });

    return c.json({
      success: true,
      data: {
        ...updated,
        totalAmount: Number(updated.totalAmount),
        discountAmount: Number(updated.discountAmount),
        shippingCost: Number(updated.shippingCost),
        grandTotal: Number(updated.grandTotal),
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update order status.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminDashboardRouter.get('/products', async (c) => {
  try {
    const products = await prisma.product.findMany({
      include: { galleryImages: { orderBy: { sortOrder: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });

    return c.json({
      success: true,
      data: products.map((p) => ({
        ...p,
        price: Number(p.price),
        originalPrice: p.originalPrice !== null ? Number(p.originalPrice) : null,
      })),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load products.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminDashboardRouter.get('/products/:id', async (c) => {
  try {
    const id = c.req.param('id');
    const product = await prisma.product.findUnique({
      where: { id },
      include: { galleryImages: { orderBy: { sortOrder: 'asc' } } },
    });
    if (!product) {
      return c.json({ success: false, error: 'Product not found.' }, 404);
    }
    return c.json({
      success: true,
      data: {
        ...product,
        price: Number(product.price),
        originalPrice: product.originalPrice !== null ? Number(product.originalPrice) : null,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load product details.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminDashboardRouter.post('/products', async (c) => {
  try {
    const body = await c.req.json();
    const parsed = adminProductCreateSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Invalid product payload.',
          code: 'VALIDATION_ERROR',
          fieldErrors: formatZodFieldErrors(parsed.error),
        },
        400
      );
    }

    const { dimensions, variants, features, images, condition, stock, description, ...rest } = parsed.data;
    const baseSlug =
      rest.slug ||
      rest.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') ||
      'product';
    const slug = rest.slug ? baseSlug : `${baseSlug}-${Date.now().toString().slice(-4)}`;

    const created = await prisma.product.create({
      data: {
        ...rest,
        description: sanitizeBroadcastHtml(description),
        slug,
        sku: rest.sku || null,
        condition,
        stock: condition === 'PRELOVED' ? 1 : stock,
        images: (images.length > 0 ? images : ['/images/placeholder-book.jpg']) as Prisma.InputJsonValue,
        dimensions: toNullableJson(dimensions),
        variants: toNullableJson(variants),
        features: toNullableJson(features),
      },
    });

    await delCacheByPattern('products:*');
    return c.json(
      {
        success: true,
        data: {
          ...created,
          price: Number(created.price),
          originalPrice: created.originalPrice !== null ? Number(created.originalPrice) : null,
        },
      },
      201
    );
  } catch (err: unknown) {
    if (getPrismaErrorCode(err) === 'P2002') {
      return c.json(
        { success: false, error: 'A product with this SKU or slug already exists.', code: 'DUPLICATE_PRODUCT' },
        409
      );
    }
    const message = err instanceof Error ? err.message : 'Failed to create product.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminDashboardRouter.patch('/products/:id', async (c) => {
  try {
    const id = c.req.param('id');
    const body = await c.req.json();
    const parsed = adminProductUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Invalid product update payload.',
          code: 'VALIDATION_ERROR',
          fieldErrors: formatZodFieldErrors(parsed.error),
        },
        400
      );
    }

    const existing = await prisma.product.findUnique({
      where: { id },
      select: { id: true, price: true, condition: true },
    });
    if (!existing) {
      return c.json({ success: false, error: 'Product not found.' }, 404);
    }

    const nextPrice = parsed.data.price ?? Number(existing.price);
    if (
      parsed.data.originalPrice != null &&
      parsed.data.originalPrice <= nextPrice
    ) {
      return c.json(
        {
          success: false,
          error: 'Original price must be greater than selling price.',
          code: 'VALIDATION_ERROR',
          fieldErrors: { originalPrice: 'Original price must be greater than selling price.' },
        },
        400
      );
    }

    const { dimensions, variants, features, images, condition, stock, description, ...rest } = parsed.data;
    const effectiveCondition = condition ?? existing.condition;
    const nextStock =
      stock === undefined
        ? effectiveCondition === 'PRELOVED' && condition === 'PRELOVED'
          ? 1
          : undefined
        : effectiveCondition === 'PRELOVED'
          ? 1
          : stock;

    const updated = await prisma.product.update({
      where: { id },
      data: {
        ...rest,
        ...(description !== undefined ? { description: sanitizeBroadcastHtml(description) } : {}),
        ...(rest.sku !== undefined ? { sku: rest.sku || null } : {}),
        ...(condition !== undefined ? { condition } : {}),
        ...(nextStock !== undefined ? { stock: nextStock } : {}),
        ...(images !== undefined ? { images: images as Prisma.InputJsonValue } : {}),
        ...(dimensions !== undefined ? { dimensions: toNullableJson(dimensions) } : {}),
        ...(variants !== undefined ? { variants: toNullableJson(variants) } : {}),
        ...(features !== undefined ? { features: toNullableJson(features) } : {}),
      },
    });

    await delCacheByPattern('products:*');
    return c.json({
      success: true,
      data: {
        ...updated,
        price: Number(updated.price),
        originalPrice: updated.originalPrice !== null ? Number(updated.originalPrice) : null,
      },
    });
  } catch (err: unknown) {
    const code = getPrismaErrorCode(err);
    if (code === 'P2002') {
      return c.json(
        { success: false, error: 'A product with this SKU or slug already exists.', code: 'DUPLICATE_PRODUCT' },
        409
      );
    }
    if (code === 'P2025') {
      return c.json({ success: false, error: 'Product not found.' }, 404);
    }
    const message = err instanceof Error ? err.message : 'Failed to update product.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminDashboardRouter.delete('/products/:id', async (c) => {
  try {
    const id = c.req.param('id');
    await prisma.product.delete({ where: { id } });
    await delCacheByPattern('products:*');
    return c.json({ success: true, message: 'Product deleted successfully.' });
  } catch (err: unknown) {
    const code = getPrismaErrorCode(err);
    if (code === 'P2025') {
      return c.json({ success: false, error: 'Product not found.' }, 404);
    }
    if (code === 'P2003') {
      return c.json(
        {
          success: false,
          error:
            'This product cannot be deleted because it is referenced by existing customer orders. Set stock to 0 instead.',
          code: 'PRODUCT_IN_USE',
        },
        409
      );
    }
    const message = err instanceof Error ? err.message : 'Failed to delete product.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminDashboardRouter.get('/book-requests', async (c) => {
  try {
    const rows = await prisma.bookRequest.findMany({ orderBy: { createdAt: 'desc' } });
    return c.json({ success: true, data: rows });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load book requests.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminDashboardRouter.patch('/book-requests/:id', async (c) => {
  try {
    const id = c.req.param('id');
    const body = await c.req.json();
    const parsed = adminBookRequestUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Invalid book request update payload.',
          code: 'VALIDATION_ERROR',
          fieldErrors: formatZodFieldErrors(parsed.error),
        },
        400
      );
    }

    const updated = await prisma.bookRequest.update({
      where: { id },
      data: {
        status: parsed.data.status,
        adminNotes: parsed.data.adminNotes ?? null,
      },
    });
    return c.json({ success: true, data: updated });
  } catch (err: unknown) {
    if (getPrismaErrorCode(err) === 'P2025') {
      return c.json({ success: false, error: 'Book request not found.' }, 404);
    }
    const message = err instanceof Error ? err.message : 'Failed to update book request.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminDashboardRouter.get('/cms', async (c) => {
  try {
    const rows = await prisma.siteContent.findMany();
    return c.json({ success: true, data: Object.fromEntries(rows.map((r) => [r.key, r.value])) });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load CMS content.';
    return c.json({ success: false, error: message }, 500);
  }
});

const cmsMapSchema = z.record(
  z.string().trim().min(1).max(120),
  z.string().max(250000)
);

adminDashboardRouter.put('/cms', async (c) => {
  try {
    const body = await c.req.json();
    const parsed = cmsMapSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        { success: false, error: 'Invalid CMS content payload.', code: 'VALIDATION_ERROR' },
        400
      );
    }

    const entries = Object.entries(parsed.data);
    if (entries.length > 100) {
      return c.json({ success: false, error: 'Too many CMS keys in a single update.' }, 400);
    }

    await prisma.$transaction(
      entries.map(([key, value]) =>
        prisma.siteContent.upsert({
          where: { key },
          create: { key, value },
          update: { value },
        })
      )
    );
    return c.json({ success: true, message: 'Website content updated and published successfully.' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update CMS content.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminDashboardRouter.get('/broadcasts', async (c) => {
  try {
    const logs = await prisma.broadcastLog.findMany({ orderBy: { createdAt: 'desc' }, take: 200 });
    return c.json({ success: true, data: logs });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load broadcast logs.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminDashboardRouter.post('/broadcast', async (c) => {
  try {
    const body = await c.req.json();
    const parsed = adminBroadcastSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Subject and message body are required.',
          code: 'VALIDATION_ERROR',
          fieldErrors: formatZodFieldErrors(parsed.error),
        },
        400
      );
    }

    const messageHtml =
      parsed.data.messageBody || parsed.data.html || parsed.data.bodyHtml || '';
    const { log, sentCount, recipientCount } = await dispatchBroadcastToSubscribers({
      type: parsed.data.type,
      subject: parsed.data.subject,
      badgeText: parsed.data.badgeText,
      headline: parsed.data.headline,
      messageHtml,
      highlightCode: parsed.data.highlightCode,
      ctaLabel: 'Browse BabyShalls Catalog',
      ctaUrl: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/shop`,
    });

    return c.json({
      success: true,
      data: log,
      message:
        recipientCount === 0
          ? 'Broadcast saved (no opt-in subscribers found).'
          : `Email broadcast sent to ${sentCount}/${recipientCount} subscriber(s).`,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to send email broadcast.';
    return c.json({ success: false, error: message }, 500);
  }
});

export default adminDashboardRouter;
