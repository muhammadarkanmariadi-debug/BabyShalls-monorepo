import { Hono, type Context } from 'hono';
import { Prisma } from '@/server/generated/prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { delCacheByPattern } from '../lib/redis';
import { requireAdmin, requireAuth, type AuthVariables } from '../middleware/auth';
import {
  adminCsvProductRowSchema,
  buildCsvDocument,
  formatZodFieldErrors,
} from '../lib/admin-validation';

const adminImportExportRouter = new Hono<{ Variables: AuthVariables }>();
adminImportExportRouter.use('*', requireAuth, requireAdmin);

const bulkImportSchema = z.object({
  rows: z
    .array(adminCsvProductRowSchema)
    .min(1, 'At least one product row is required.')
    .max(500, 'Maximum 500 rows allowed per CSV import.'),
});

function csvDownloadResponse(
  c: Context<{ Variables: AuthVariables }>,
  filename: string,
  headers: string[],
  rows: Array<Array<unknown>>
) {
  const csv = buildCsvDocument(headers, rows);
  return c.body(csv, 200, {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="${filename}"`,
    'Cache-Control': 'no-store',
  });
}

function generateProductSlug(name: string, index: number): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'product';
  return `${base}-${Date.now().toString().slice(-4)}-${index}`;
}

adminImportExportRouter.get('/products/export', async (c) => {
  try {
    const products = await prisma.product.findMany({ orderBy: { createdAt: 'desc' } });
    return csvDownloadResponse(
      c,
      'babyshalls-products.csv',
      [
        'name',
        'sku',
        'category',
        'subCategory',
        'ageGroup',
        'condition',
        'price',
        'originalPrice',
        'stock',
        'weight',
        'authorOrBrand',
        'description',
      ],
      products.map((p) => [
        p.name,
        p.sku ?? '',
        p.category,
        p.subCategory ?? '',
        p.ageGroup,
        p.condition,
        Number(p.price),
        p.originalPrice !== null ? Number(p.originalPrice) : '',
        p.stock,
        p.weight,
        p.authorOrBrand ?? '',
        p.description,
      ])
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to export products CSV.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminImportExportRouter.post('/products', async (c) => {
  try {
    const body = await c.req.json();
    const parsed = bulkImportSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Invalid CSV import rows.',
          code: 'VALIDATION_ERROR',
          fieldErrors: formatZodFieldErrors(parsed.error),
        },
        400
      );
    }

    let createdCount = 0;
    let updatedCount = 0;

    for (let i = 0; i < parsed.data.rows.length; i += 1) {
      const row = parsed.data.rows[i];
      const normalizedSku = row.sku?.trim() || null;
      const safeStock = row.condition === 'PRELOVED' ? 1 : Math.max(0, row.stock);
      const safeOriginalPrice =
        row.originalPrice && row.originalPrice > row.price ? row.originalPrice : null;

      if (normalizedSku) {
        const existingBySku = await prisma.product.findUnique({
          where: { sku: normalizedSku },
          select: { id: true },
        });
        if (existingBySku) {
          await prisma.product.update({
            where: { id: existingBySku.id },
            data: {
              name: row.name,
              category: row.category,
              subCategory: row.subCategory || null,
              ageGroup: row.ageGroup,
              condition: row.condition,
              price: row.price,
              originalPrice: safeOriginalPrice,
              stock: safeStock,
              weight: row.weight,
              authorOrBrand: row.authorOrBrand || null,
              description: row.description?.trim() || `${row.name} — curated by BabyShalls Malang.`,
            },
          });
          updatedCount += 1;
          continue;
        }
      }

      await prisma.product.create({
        data: {
          name: row.name,
          slug: generateProductSlug(row.name, i),
          sku: normalizedSku,
          category: row.category,
          subCategory: row.subCategory || null,
          ageGroup: row.ageGroup,
          condition: row.condition,
          price: row.price,
          originalPrice: safeOriginalPrice,
          stock: safeStock,
          weight: row.weight,
          authorOrBrand: row.authorOrBrand || null,
          description: row.description?.trim() || `${row.name} — curated by BabyShalls Malang.`,
          images: ['/images/placeholder-book.jpg'] as Prisma.InputJsonValue,
        },
      });
      createdCount += 1;
    }

    await delCacheByPattern('products:*');

    return c.json({
      success: true,
      data: { created: createdCount, updated: updatedCount, total: createdCount + updatedCount },
      message: `CSV import completed: ${createdCount} created, ${updatedCount} updated.`,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to import CSV products.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminImportExportRouter.get('/orders/export', async (c) => {
  try {
    const orders = await prisma.order.findMany({
      include: { user: { select: { name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });

    return csvDownloadResponse(
      c,
      'babyshalls-orders.csv',
      [
        'orderNumber',
        'createdAt',
        'customerName',
        'customerEmail',
        'status',
        'courierCode',
        'courierService',
        'waybillNumber',
        'totalAmount',
        'discountAmount',
        'shippingCost',
        'grandTotal',
      ],
      orders.map((ord) => {
        const addr = ord.shippingAddress as { recipientName?: string; receiverName?: string } | null;
        return [
          ord.orderNumber,
          ord.createdAt.toISOString(),
          addr?.recipientName || addr?.receiverName || ord.user?.name || '',
          ord.user?.email || '',
          ord.status,
          ord.courierCode ?? '',
          ord.courierService ?? '',
          ord.waybillNumber ?? '',
          Number(ord.totalAmount),
          Number(ord.discountAmount),
          Number(ord.shippingCost),
          Number(ord.grandTotal),
        ];
      })
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to export orders CSV.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminImportExportRouter.get('/book-requests/export', async (c) => {
  try {
    const rows = await prisma.bookRequest.findMany({ orderBy: { createdAt: 'desc' } });
    return csvDownloadResponse(
      c,
      'babyshalls-book-requests.csv',
      [
        'createdAt',
        'title',
        'authorPublisher',
        'customerName',
        'email',
        'whatsappNumber',
        'status',
        'notes',
        'adminNotes',
      ],
      rows.map((r) => [
        r.createdAt.toISOString(),
        r.title,
        r.authorPublisher ?? '',
        r.customerName ?? '',
        r.email ?? '',
        r.whatsappNumber,
        r.status,
        r.notes ?? '',
        r.adminNotes ?? '',
      ])
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to export book requests CSV.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminImportExportRouter.get('/users/export', async (c) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        name: true,
        email: true,
        phone: true,
        role: true,
        createdAt: true,
        _count: { select: { orders: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return csvDownloadResponse(
      c,
      'babyshalls-users.csv',
      ['name', 'email', 'phone', 'role', 'ordersCount', 'createdAt'],
      users.map((u) => [
        u.name,
        u.email,
        u.phone ?? '',
        u.role,
        u._count.orders,
        u.createdAt.toISOString(),
      ])
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to export users CSV.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminImportExportRouter.get('/events/:id/attendees/export', async (c) => {
  try {
    const id = c.req.param('id');
    const event = await prisma.event.findUnique({ where: { id }, select: { id: true, slug: true } });
    if (!event) {
      return c.json({ success: false, error: 'Event not found.' }, 404);
    }

    const regs = await prisma.eventRegistration.findMany({
      where: { eventId: id },
      orderBy: { createdAt: 'desc' },
    });

    return csvDownloadResponse(
      c,
      `event-attendees-${event.slug || id.slice(0, 8)}.csv`,
      [
        'ticketCode',
        'participantName',
        'childName',
        'childAge',
        'whatsappNumber',
        'ticketQuantity',
        'paymentStatus',
        'status',
        'createdAt',
      ],
      regs.map((r) => [
        r.ticketCode ?? '',
        r.participantName,
        r.childName,
        r.childAge,
        r.whatsappNumber,
        r.ticketQuantity,
        r.paymentStatus,
        r.status,
        r.createdAt.toISOString(),
      ])
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to export event attendees CSV.';
    return c.json({ success: false, error: message }, 500);
  }
});

export default adminImportExportRouter;

