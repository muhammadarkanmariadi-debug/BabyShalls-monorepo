import { Hono } from 'hono';
import { revalidatePath } from 'next/cache';
import { OrderStatus, Prisma } from '@/server/generated/prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { buildDeletedUniqueValue } from '../lib/soft-delete';
import { delCacheByPattern } from '../lib/redis';
import {
  createUserNotification,
  normalizeBroadcastCategory,
  publishBroadcastNotification,
} from '../lib/broadcast';
import { appendOrderStatusLog } from '../lib/order-resolution';
import { requireAdmin, requireAuth, type AuthVariables } from '../middleware/auth';
import { cancelOrderAndRestoreInventory } from './orders';
import {
  adminBookRequestUpdateSchema,
  adminBroadcastSchema,
  adminBroadcastUpdateSchema,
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

async function invalidateProductCaches(slugs: Array<string | null | undefined> = []) {
  await Promise.all([
    delCacheByPattern('products:*'),
    delCacheByPattern('seo:products:*'),
    delCacheByPattern('seo:product:*'),
  ]);
  try {
    revalidatePath('/');
    revalidatePath('/shop');
    revalidatePath('/product/[id]', 'page');
    for (const s of slugs) {
      if (s) {
        revalidatePath(`/product/${encodeURIComponent(s)}`);
      }
    }
  } catch {
    // Ignore outside Next.js request runtime (e.g., standalone unit tests).
  }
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
      prisma.product.count({ where: { deletedAt: null } }),
      prisma.eventRegistration.count(),
      prisma.bookRequest.count({ where: { deletedAt: null } }),
      prisma.bookRequest.count({ where: { status: 'PENDING', deletedAt: null } }),
      prisma.user.count({ where: { role: 'USER', deletedAt: null } }),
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
    const statusParam = c.req.query('status')?.trim().toUpperCase();
    const q = c.req.query('q')?.trim();

    const where: Prisma.OrderWhereInput = {};
    if (statusParam === 'TO_SHIP') {
      where.status = { in: [OrderStatus.PAID, OrderStatus.PROCESSING] };
    } else if (
      statusParam &&
      statusParam !== 'ALL' &&
      Object.values(OrderStatus).includes(statusParam as OrderStatus)
    ) {
      where.status = statusParam as OrderStatus;
    }

    if (q) {
      where.OR = [
        { orderNumber: { contains: q, mode: 'insensitive' } },
        { waybillNumber: { contains: q, mode: 'insensitive' } },
        { user: { name: { contains: q, mode: 'insensitive' } } },
        { user: { email: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const orders = await prisma.order.findMany({
      where,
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
      select: { id: true, userId: true, orderNumber: true, status: true, shippedAt: true },
    });
    if (!existing) {
      return c.json({ success: false, error: 'Order not found.' }, 404);
    }
    if (existing.status === OrderStatus.CANCELLED || existing.status === OrderStatus.REFUNDED) {
      return c.json(
        { success: false, error: 'Cannot assign a waybill to a cancelled or refunded order.' },
        400
      );
    }
    if (existing.status === OrderStatus.PENDING_PAYMENT) {
      return c.json(
        {
          success: false,
          error: 'Cannot assign a waybill to an unpaid (PENDING_PAYMENT) order.',
          code: 'UNPAID_ORDER',
        },
        400
      );
    }

    const nextStatus =
      existing.status === OrderStatus.COMPLETED ? OrderStatus.COMPLETED : OrderStatus.SHIPPED;
    const now = new Date();
    const updated = await prisma.$transaction(async (tx) => {
      const ord = await tx.order.update({
        where: { id },
        data: {
          courierCode: parsed.data.courierCode.toLowerCase(),
          courierService: parsed.data.courierService || undefined,
          waybillNumber: parsed.data.waybillNumber.toUpperCase(),
          status: nextStatus,
          shippedAt: existing.shippedAt ?? now,
        },
      });
      await appendOrderStatusLog(tx, {
        orderId: id,
        fromStatus: existing.status,
        toStatus: nextStatus,
        actorRole: 'ADMIN',
        actorId: c.get('user').id,
        note: `Waybill assigned: ${parsed.data.waybillNumber.toUpperCase()} (${parsed.data.courierCode.toUpperCase()}).`,
      });
      return ord;
    });

    void createUserNotification({
      userId: existing.userId,
      category: 'ORDER',
      title: `Order ${existing.orderNumber} Shipped`,
      message: `Your package is on the way via ${parsed.data.courierCode.toUpperCase()} (Waybill: ${parsed.data.waybillNumber.toUpperCase()}).`,
      ctaLabel: 'Track Package',
      ctaUrl: `/account/orders/${encodeURIComponent(existing.orderNumber)}`,
    }).catch(() => null);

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
      select: {
        id: true,
        userId: true,
        orderNumber: true,
        status: true,
        shippedAt: true,
        completedAt: true,
      },
    });
    if (!existing) {
      return c.json({ success: false, error: 'Order not found.' }, 404);
    }

    const admin = c.get('user');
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
        OrderStatus.CANCEL_REQUESTED,
      ];
      await prisma.$transaction(async (tx) => {
        const ok = await cancelOrderAndRestoreInventory(tx, id, cancellableStatuses);
        if (ok) {
          await tx.order.update({
            where: { id },
            data: { cancelledAt: new Date(), cancelReason: 'ADMIN_CANCELLED' },
          });
          await appendOrderStatusLog(tx, {
            orderId: id,
            fromStatus: existing.status,
            toStatus: OrderStatus.CANCELLED,
            actorRole: 'ADMIN',
            actorId: admin.id,
            note: 'Order cancelled by admin.',
          });
        }
      });
      const updated = await prisma.order.findUnique({ where: { id } });

      void createUserNotification({
        userId: existing.userId,
        category: 'ORDER',
        title: `Order ${existing.orderNumber} Cancelled`,
        message: 'Your order has been cancelled and reserved stock has been restored.',
        ctaLabel: 'View Order',
        ctaUrl: `/account/orders/${encodeURIComponent(existing.orderNumber)}`,
      }).catch(() => null);

      return c.json({ success: true, data: updated });
    }

    if (existing.status === OrderStatus.CANCELLED || existing.status === OrderStatus.REFUNDED) {
      return c.json(
        {
          success: false,
          error: 'Cancelled or refunded orders cannot be transitioned back to an active status.',
        },
        400
      );
    }

    if (existing.status === OrderStatus.COMPLETED && parsed.data.status !== OrderStatus.COMPLETED) {
      return c.json(
        {
          success: false,
          error: 'Completed orders cannot be transitioned back to an earlier status.',
          code: 'INVALID_STATUS_TRANSITION',
        },
        400
      );
    }

    const paidOrFulfilledStatuses: OrderStatus[] = [
      OrderStatus.PAID,
      OrderStatus.PROCESSING,
      OrderStatus.SHIPPED,
      OrderStatus.COMPLETED,
    ];
    if (
      paidOrFulfilledStatuses.includes(existing.status) &&
      parsed.data.status === OrderStatus.PENDING_PAYMENT
    ) {
      return c.json(
        {
          success: false,
          error: 'Paid or fulfilled orders cannot be reverted to PENDING_PAYMENT.',
          code: 'INVALID_STATUS_TRANSITION',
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

    const now = new Date();
    const updated = await prisma.$transaction(async (tx) => {
      const ord = await tx.order.update({
        where: { id },
        data: {
          status: parsed.data.status,
          ...(waybillUpdate !== undefined ? { waybillNumber: waybillUpdate } : {}),
          ...(parsed.data.status === OrderStatus.SHIPPED && !existing.shippedAt
            ? { shippedAt: now }
            : {}),
          ...(parsed.data.status === OrderStatus.COMPLETED && !existing.completedAt
            ? { completedAt: now, deliveredAt: now }
            : {}),
        },
      });
      if (ord.status !== existing.status) {
        await appendOrderStatusLog(tx, {
          orderId: id,
          fromStatus: existing.status,
          toStatus: ord.status,
          actorRole: 'ADMIN',
          actorId: admin.id,
          note: parsed.data.note?.trim() || `Status updated to ${ord.status} by admin.`,
        });
      }
      return ord;
    });

    if (
      updated.status !== existing.status &&
      (updated.status === OrderStatus.PROCESSING ||
        updated.status === OrderStatus.SHIPPED ||
        updated.status === OrderStatus.COMPLETED)
    ) {
      const statusCopy: Record<string, { title: string; message: string }> = {
        PROCESSING: {
          title: `Packing Order ${existing.orderNumber}`,
          message: 'Our Malang boutique team is carefully packing your curated order.',
        },
        SHIPPED: {
          title: `Order ${existing.orderNumber} Shipped`,
          message: updated.waybillNumber
            ? `Your order has been handed to the courier (Waybill: ${updated.waybillNumber}).`
            : 'Your order has been dispatched from Malang.',
        },
        COMPLETED: {
          title: `Order ${existing.orderNumber} Completed`,
          message: 'Your order has been marked as delivered and completed. Thank you for shopping with BabyShalls!',
        },
      };
      const copy = statusCopy[updated.status];
      if (copy) {
        void createUserNotification({
          userId: existing.userId,
          category: 'ORDER',
          title: copy.title,
          message: copy.message,
          ctaLabel: 'View Order',
          ctaUrl: `/account/orders/${encodeURIComponent(existing.orderNumber)}`,
        }).catch(() => null);
      }
    }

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
      where: { deletedAt: null },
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
    const product = await prisma.product.findFirst({
      where: { id, deletedAt: null },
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

    const finalImages = images.length > 0 ? images : ['/images/placeholder-book.jpg'];

    const created = await prisma.product.create({
      data: {
        ...rest,
        description: sanitizeBroadcastHtml(description),
        slug,
        sku: rest.sku || null,
        condition,
        stock: condition === 'PRELOVED' ? 1 : stock,
        images: finalImages as Prisma.InputJsonValue,
        galleryImages: {
          create: finalImages.map((url, idx) => ({ url, sortOrder: idx })),
        },
        dimensions: toNullableJson(dimensions),
        variants: toNullableJson(variants),
        features: toNullableJson(features),
      },
      include: { galleryImages: { orderBy: { sortOrder: 'asc' } } },
    });

    await invalidateProductCaches([created.slug]);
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
      select: { id: true, slug: true, price: true, condition: true },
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
        ...(images !== undefined
          ? {
              images: images as Prisma.InputJsonValue,
              galleryImages: {
                deleteMany: {},
                create: images.map((url, idx) => ({ url, sortOrder: idx })),
              },
            }
          : {}),
        ...(dimensions !== undefined ? { dimensions: toNullableJson(dimensions) } : {}),
        ...(variants !== undefined ? { variants: toNullableJson(variants) } : {}),
        ...(features !== undefined ? { features: toNullableJson(features) } : {}),
      },
      include: { galleryImages: { orderBy: { sortOrder: 'asc' } } },
    });

    await invalidateProductCaches([existing.slug, updated.slug]);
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
    const existing = await prisma.product.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, slug: true, sku: true },
    });
    if (!existing) {
      return c.json({ success: false, error: 'Product not found.' }, 404);
    }

    const ts = Date.now();
    await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id },
        data: {
          deletedAt: new Date(ts),
          stock: 0,
          slug: buildDeletedUniqueValue(existing.slug, 120, ts) ?? existing.slug,
          ...(existing.sku
            ? { sku: buildDeletedUniqueValue(existing.sku, 80, ts) }
            : {}),
        },
      });
      await tx.cartItem.deleteMany({ where: { productId: id } });
      await tx.wishlist.deleteMany({ where: { productId: id } });
    });

    await invalidateProductCaches([existing.slug]);
    return c.json({ success: true, message: 'Product archived successfully.' });
  } catch (err: unknown) {
    const code = getPrismaErrorCode(err);
    if (code === 'P2025') {
      return c.json({ success: false, error: 'Product not found.' }, 404);
    }
    const message = err instanceof Error ? err.message : 'Failed to archive product.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminDashboardRouter.get('/book-requests', async (c) => {
  try {
    const rows = await prisma.bookRequest.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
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
    if (updated.userId) {
      void createUserNotification({
        userId: updated.userId,
        category: 'INFO',
        title: `Book Request Updated: ${updated.title}`,
        message: `Your jastip book request status is now ${updated.status}.${updated.adminNotes ? ` Note: ${updated.adminNotes}` : ''}`,
        ctaLabel: 'View Book Requests',
        ctaUrl: '/account?tab=requests',
      }).catch(() => null);
    }
    return c.json({ success: true, data: updated });
  } catch (err: unknown) {
    if (getPrismaErrorCode(err) === 'P2025') {
      return c.json(
        { success: false, error: 'Book request not found.', code: 'NOT_FOUND' },
        404
      );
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
    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      return c.json(
        { success: false, error: 'Invalid JSON body for CMS update.', code: 'VALIDATION_ERROR' },
        400
      );
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return c.json(
        { success: false, error: 'CMS payload must be a JSON object.', code: 'VALIDATION_ERROR' },
        400
      );
    }

    const parsed = cmsMapSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        { success: false, error: 'Invalid CMS content payload.', code: 'VALIDATION_ERROR' },
        400
      );
    }

    const entries = Object.entries(parsed.data);
    if (entries.length === 0) {
      return c.json(
        {
          success: false,
          error: 'At least one CMS content entry is required.',
          code: 'VALIDATION_ERROR',
        },
        400
      );
    }
    if (entries.length > 100) {
      return c.json({ success: false, error: 'Too many CMS keys in a single update.' }, 400);
    }

    const sanitizedEntries = entries.map(([key, value]): [string, string] => {
      if (key.endsWith('_json')) {
        const cleanedJson = value
          .replace(/<\s*script\b[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, '')
          .replace(/<\s*script\b[^>]*\/?>/gi, '');
        return [key, cleanedJson];
      }
      return [key, sanitizeBroadcastHtml(value).trim()];
    });

    await prisma.$transaction(
      sanitizedEntries.map(([key, value]) =>
        prisma.siteContent.upsert({
          where: { key },
          create: { key, value },
          update: { value },
        })
      )
    );

    await delCacheByPattern('cms:*');
    try {
      revalidatePath('/');
      revalidatePath('/about');
      revalidatePath('/faq');
    } catch {
      // Ignore outside Next.js request runtime.
    }

    return c.json({ success: true, message: 'Website content updated and published successfully.' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update CMS content.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminDashboardRouter.get('/broadcasts', async (c) => {
  try {
    const now = new Date();
    const rows = await prisma.notificationBroadcast.findMany({
      where: { deletedAt: null },
      include: {
        _count: {
          select: {
            receipts: { where: { readAt: { not: null } } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });

    return c.json({
      success: true,
      data: rows.map((row) => {
        const effectiveStatus =
          row.status === 'SCHEDULED' && row.publishedAt <= now ? 'PUBLISHED' : row.status;
        return {
          id: row.id,
          category: row.category,
          title: row.title,
          body: row.body,
          badgeText: row.badgeText,
          highlightCode: row.highlightCode,
          ctaLabel: row.ctaLabel,
          ctaUrl: row.ctaUrl,
          audience: row.audience,
          status: row.status,
          effectiveStatus,
          scheduledAt: row.scheduledAt ? row.scheduledAt.toISOString() : null,
          publishedAt: row.publishedAt.toISOString(),
          expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
          readCount: row._count.receipts,
          createdAt: row.createdAt.toISOString(),
        };
      }),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load broadcast notifications.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminDashboardRouter.post('/broadcast', async (c) => {
  try {
    const authUser = c.get('user');
    const body = await c.req.json();
    const parsed = adminBroadcastSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Notification title and message are required.',
          code: 'VALIDATION_ERROR',
          fieldErrors: formatZodFieldErrors(parsed.error),
        },
        400
      );
    }

    const d = parsed.data;
    const category = normalizeBroadcastCategory(d.category ?? d.type);
    const title = (d.title || d.headline || d.subject || '').trim();
    const rawHtml = d.messageBody || d.html || d.bodyHtml || '';
    const scheduledAt = d.scheduledAt ? new Date(d.scheduledAt) : null;
    const expiresAt = d.expiresAt ? new Date(d.expiresAt) : null;

    const { broadcast, isScheduled } = await publishBroadcastNotification({
      category,
      title,
      body: d.body?.trim() || undefined,
      bodyHtml: rawHtml || null,
      badgeText: d.badgeText ?? null,
      highlightCode: d.highlightCode ?? null,
      ctaLabel: d.ctaLabel?.trim() || 'Explore BabyShalls',
      ctaUrl: d.ctaUrl?.trim() || '/shop',
      audience: d.audience,
      scheduledAt,
      expiresAt,
      createdById: authUser.id,
    });

    return c.json(
      {
        success: true,
        data: {
          ...broadcast,
          effectiveStatus: broadcast.status,
          readCount: 0,
        },
        message: isScheduled
          ? 'Broadcast notification scheduled for customer dashboards.'
          : 'Broadcast notification published to customer dashboards.',
      },
      201
    );
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Failed to publish broadcast notification.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminDashboardRouter.patch('/broadcasts/:id', async (c) => {
  try {
    const id = c.req.param('id');
    const body = await c.req.json();
    const parsed = adminBroadcastUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Invalid broadcast update payload.',
          code: 'VALIDATION_ERROR',
          fieldErrors: formatZodFieldErrors(parsed.error),
        },
        400
      );
    }

    const { scheduledAt, expiresAt, highlightCode, ...rest } = parsed.data;
    const nextScheduledAt =
      scheduledAt === undefined ? undefined : scheduledAt ? new Date(scheduledAt) : null;
    const nextExpiresAt =
      expiresAt === undefined ? undefined : expiresAt ? new Date(expiresAt) : null;

    const updated = await prisma.notificationBroadcast.update({
      where: { id },
      data: {
        ...rest,
        ...(highlightCode !== undefined
          ? { highlightCode: highlightCode ? highlightCode.toUpperCase() : null }
          : {}),
        ...(nextScheduledAt !== undefined
          ? {
              scheduledAt: nextScheduledAt,
              ...(nextScheduledAt ? { publishedAt: nextScheduledAt } : {}),
            }
          : {}),
        ...(nextExpiresAt !== undefined ? { expiresAt: nextExpiresAt } : {}),
      },
    });

    await delCacheByPattern('notif:unread:*');
    return c.json({ success: true, data: updated, message: 'Broadcast notification updated.' });
  } catch (err: unknown) {
    if (getPrismaErrorCode(err) === 'P2025') {
      return c.json({ success: false, error: 'Broadcast notification not found.' }, 404);
    }
    const message = err instanceof Error ? err.message : 'Failed to update broadcast.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminDashboardRouter.delete('/broadcasts/:id', async (c) => {
  try {
    const id = c.req.param('id');
    const existing = await prisma.notificationBroadcast.findFirst({
      where: { id, deletedAt: null },
      select: { id: true },
    });
    if (!existing) {
      return c.json({ success: false, error: 'Broadcast notification not found.' }, 404);
    }
    await prisma.notificationBroadcast.update({
      where: { id },
      data: { deletedAt: new Date(), status: 'ARCHIVED' },
    });
    await delCacheByPattern('notif:unread:*');
    return c.json({ success: true, message: 'Broadcast notification archived.' });
  } catch (err: unknown) {
    if (getPrismaErrorCode(err) === 'P2025') {
      return c.json({ success: false, error: 'Broadcast notification not found.' }, 404);
    }
    const message = err instanceof Error ? err.message : 'Failed to archive broadcast.';
    return c.json({ success: false, error: message }, 500);
  }
});

export default adminDashboardRouter;
