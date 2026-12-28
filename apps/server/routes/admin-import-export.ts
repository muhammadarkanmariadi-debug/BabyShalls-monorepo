import { Hono, type Context } from 'hono';
import { revalidatePath } from 'next/cache';
import { Prisma } from '@/server/generated/prisma/client';
import { prisma } from '../lib/prisma';
import { delCacheByPattern } from '../lib/redis';
import { requireAdmin, requireAuth, type AuthVariables } from '../middleware/auth';
import {
  adminCsvProductRowSchema,
  buildCsvDocument,
  sanitizeBroadcastHtml,
} from '../lib/admin-validation';

const adminImportExportRouter = new Hono<{ Variables: AuthVariables }>();
adminImportExportRouter.use('*', requireAuth, requireAdmin);

interface RowError {
  row: number;
  reason: string;
}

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
  const base =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'product';
  return `${base}-${Date.now().toString().slice(-4)}-${index}`;
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"' && line[i + 1] === '"') {
      current += '"';
      i += 1;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseCsvText(rawText: string): { rows: Array<{ rowNumber: number; data: Record<string, unknown> }>; error?: string } {
  if (!rawText || rawText.includes('\0')) {
    return {
      rows: [],
      error: 'Invalid CSV file format. Expected UTF-8 CSV with name and price headers.',
    };
  }
  const clean = rawText.replace(/^\uFEFF/, '');
  const lines = clean
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return {
      rows: [],
      error: 'Invalid CSV file format. Expected a header row and at least one data row.',
    };
  }

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase().trim());
  if (!headers.includes('name') || !headers.includes('price')) {
    return {
      rows: [],
      error: 'Invalid CSV file format. Expected UTF-8 CSV with name and price headers.',
    };
  }

  const idx = (key: string) => headers.indexOf(key.toLowerCase());
  const rows = lines.slice(1).map((line, i) => {
    const cols = splitCsvLine(line);
    const get = (key: string) => {
      const pos = idx(key);
      return pos >= 0 ? (cols[pos] ?? '').trim() : '';
    };
    const origRaw = get('originalPrice');
    const stockRaw = get('stock');
    const weightRaw = get('weight');
    const priceRaw = get('price');
    return {
      rowNumber: i + 2,
      data: {
        name: get('name'),
        sku: get('sku') || null,
        category: get('category') || undefined,
        subCategory: get('subCategory') || null,
        ageGroup: get('ageGroup') || undefined,
        condition: get('condition') ? get('condition').toUpperCase() : undefined,
        price: priceRaw === '' ? NaN : priceRaw,
        originalPrice: origRaw === '' ? null : origRaw,
        stock: stockRaw === '' ? undefined : stockRaw,
        weight: weightRaw === '' ? undefined : weightRaw,
        authorOrBrand: get('authorOrBrand') || null,
        description: get('description') || undefined,
      },
    };
  });

  return { rows };
}

async function invalidateProductCaches() {
  await Promise.all([
    delCacheByPattern('products:*'),
    delCacheByPattern('seo:products:*'),
    delCacheByPattern('seo:product:*'),
  ]);
  try {
    revalidatePath('/');
    revalidatePath('/shop');
    revalidatePath('/product/[id]', 'page');
  } catch {
    // Ignore outside Next.js request runtime.
  }
}

adminImportExportRouter.get('/products/export', async (c) => {
  try {
    const products = await prisma.product.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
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
    const contentType = (c.req.header('content-type') || '').toLowerCase();
    let candidateRows: Array<{ rowNumber: number; data: Record<string, unknown> }> = [];
    let allowUpdate = false;

    if (contentType.includes('multipart/form-data')) {
      const formData = await c.req.formData().catch(() => null);
      const file = formData?.get('file');
      if (!file || typeof file === 'string') {
        return c.json(
          {
            success: false,
            code: 'INVALID_FILE_FORMAT',
            error: 'Invalid CSV file format. Expected UTF-8 CSV with name and price headers.',
          },
          400
        );
      }
      const lowerName = file.name.toLowerCase();
      const lowerMime = (file.type || '').toLowerCase();
      const isAllowed =
        lowerName.endsWith('.csv') ||
        lowerMime.includes('text/csv') ||
        lowerMime.includes('text/plain');
      if (!isAllowed || file.size === 0) {
        return c.json(
          {
            success: false,
            code: 'INVALID_FILE_FORMAT',
            error: 'Invalid CSV file format. Expected UTF-8 CSV with name and price headers.',
          },
          400
        );
      }
      const parsedCsv = parseCsvText(await file.text());
      if (parsedCsv.error) {
        return c.json(
          { success: false, code: 'INVALID_FILE_FORMAT', error: parsedCsv.error },
          400
        );
      }
      candidateRows = parsedCsv.rows;
      allowUpdate = String(formData?.get('allowUpdate') || '') === 'true';
    } else if (contentType.includes('text/csv') || contentType.includes('text/plain')) {
      const rawText = await c.req.text();
      const parsedCsv = parseCsvText(rawText);
      if (parsedCsv.error) {
        return c.json(
          { success: false, code: 'INVALID_FILE_FORMAT', error: parsedCsv.error },
          400
        );
      }
      candidateRows = parsedCsv.rows;
    } else {
      let body: unknown;
      try {
        body = await c.req.json();
      } catch {
        return c.json(
          {
            success: false,
            code: 'INVALID_FILE_FORMAT',
            error: 'Invalid JSON payload for product import.',
          },
          400
        );
      }
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return c.json(
          {
            success: false,
            code: 'VALIDATION_ERROR',
            error: 'Request body must contain a rows array.',
          },
          400
        );
      }
      const obj = body as { rows?: unknown; allowUpdate?: unknown };
      if (!Array.isArray(obj.rows) || obj.rows.length === 0) {
        return c.json(
          {
            success: false,
            code: 'VALIDATION_ERROR',
            error: 'At least one product row is required.',
          },
          400
        );
      }
      if (obj.rows.length > 500) {
        return c.json(
          {
            success: false,
            code: 'VALIDATION_ERROR',
            error: 'Maximum 500 rows allowed per CSV import.',
          },
          400
        );
      }
      allowUpdate = obj.allowUpdate === true;
      candidateRows = obj.rows.map((item, i) => ({
        rowNumber: i + 1,
        data:
          item && typeof item === 'object' && !Array.isArray(item)
            ? (item as Record<string, unknown>)
            : {},
      }));
    }

    if (candidateRows.length > 500) {
      return c.json(
        {
          success: false,
          code: 'VALIDATION_ERROR',
          error: 'Maximum 500 rows allowed per CSV import.',
        },
        400
      );
    }

    let createdCount = 0;
    let updatedCount = 0;
    const rowErrors: RowError[] = [];
    const seenSkus = new Set<string>();
    const seenSlugs = new Set<string>();

    for (let i = 0; i < candidateRows.length; i += 1) {
      const { rowNumber, data } = candidateRows[i];
      const parsed = adminCsvProductRowSchema.safeParse(data);
      if (!parsed.success) {
        const firstIssue = parsed.error.issues[0];
        const field = firstIssue?.path.join('.') || 'row';
        rowErrors.push({
          row: rowNumber,
          reason: `${field}: ${firstIssue?.message || 'Invalid row data.'}`,
        });
        continue;
      }

      const row = parsed.data;
      const normalizedSku = row.sku?.trim() || null;
      const safeStock = row.condition === 'PRELOVED' ? 1 : Math.max(0, row.stock);
      const safeOriginalPrice =
        row.originalPrice && row.originalPrice > row.price ? row.originalPrice : null;
      const safeDescription = sanitizeBroadcastHtml(
        row.description?.trim() || `${row.name} — curated by BabyShalls Malang.`
      );

      if (normalizedSku) {
        const skuKey = normalizedSku.toLowerCase();
        if (seenSkus.has(skuKey)) {
          rowErrors.push({ row: rowNumber, reason: `Duplicate SKU "${normalizedSku}" inside upload.` });
          continue;
        }
        seenSkus.add(skuKey);

        const existingBySku = await prisma.product.findUnique({
          where: { sku: normalizedSku },
          select: { id: true },
        });
        if (existingBySku) {
          if (!allowUpdate) {
            rowErrors.push({
              row: rowNumber,
              reason: `Duplicate SKU "${normalizedSku}" already exists in catalog.`,
            });
            continue;
          }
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
              description: safeDescription,
            },
          });
          updatedCount += 1;
          continue;
        }
      }

      const requestedSlug = typeof data.slug === 'string' ? data.slug.trim() : '';
      const slug = requestedSlug || generateProductSlug(row.name, i);
      if (seenSlugs.has(slug.toLowerCase())) {
        rowErrors.push({ row: rowNumber, reason: `Duplicate slug "${slug}" inside upload.` });
        continue;
      }
      seenSlugs.add(slug.toLowerCase());

      if (requestedSlug) {
        const existingBySlug = await prisma.product.findUnique({
          where: { slug: requestedSlug },
          select: { id: true },
        });
        if (existingBySlug) {
          rowErrors.push({
            row: rowNumber,
            reason: `Duplicate slug "${requestedSlug}" already exists in catalog.`,
          });
          continue;
        }
      }

      const defaultImg = '/images/placeholder-book.jpg';
      await prisma.product.create({
        data: {
          name: row.name,
          slug,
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
          description: safeDescription,
          images: [defaultImg] as Prisma.InputJsonValue,
          galleryImages: {
            create: [{ url: defaultImg, sortOrder: 0 }],
          },
        },
      });
      createdCount += 1;
    }

    if (createdCount > 0 || updatedCount > 0) {
      await invalidateProductCaches();
    }

    if (createdCount === 0 && updatedCount === 0 && rowErrors.length > 0) {
      return c.json(
        {
          success: false,
          code: 'VALIDATION_ERROR',
          error: `Import failed: ${rowErrors.length} invalid row(s).`,
          data: { created: 0, updated: 0, failed: rowErrors.length, total: 0, errors: rowErrors },
          errors: rowErrors,
        },
        400
      );
    }

    const statusCode = createdCount > 0 && updatedCount === 0 && rowErrors.length === 0 ? 201 : 200;
    return c.json(
      {
        success: true,
        data: {
          created: createdCount,
          updated: updatedCount,
          failed: rowErrors.length,
          total: createdCount + updatedCount,
          errors: rowErrors,
        },
        errors: rowErrors,
        message: `CSV import completed: ${createdCount} created, ${updatedCount} updated${rowErrors.length > 0 ? `, ${rowErrors.length} failed` : ''}.`,
      },
      statusCode
    );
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
    const rows = await prisma.bookRequest.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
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
      where: { deletedAt: null },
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
