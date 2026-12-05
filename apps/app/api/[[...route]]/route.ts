import { Hono } from 'hono';
import { handle } from 'hono/vercel';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { isRedisReady, redis } from '@/server/lib/redis';
import { isSafePublicHttpUrl } from '@/server/lib/admin-validation';
import { requireAdmin, requireAuth, type AuthVariables } from '@/server/middleware/auth';
import productsRouter from '@/server/routes/products';
import cmsRouter from '@/server/routes/cms';
import reviewsRouter from '@/server/routes/reviews';
import bookRequestsRouter from '@/server/routes/book-requests';
import authRouter from '@/server/routes/auth';
import ordersRouter from '@/server/routes/orders';
import shippingRouter from '@/server/routes/shipping';
import couponsRouter from '@/server/routes/coupons';
import shortlinksRouter from '@/server/routes/shortlinks';
import eventsRouter from '@/server/routes/events';
import accountRouter from '@/server/routes/account';
import notificationsRouter from '@/server/routes/notifications';
import adminCouponsRouter from '@/server/routes/admin-coupons';
import adminShortlinksRouter from '@/server/routes/admin-shortlinks';
import adminEventsRouter from '@/server/routes/admin-events';
import adminAnalyticsRouter from '@/server/routes/admin-analytics';
import adminDashboardRouter from '@/server/routes/admin-dashboard';
import adminResolutionsRouter from '@/server/routes/admin-resolutions';
import adminUsersRouter from '@/server/routes/admin-users';
import adminImportExportRouter from '@/server/routes/admin-import-export';

const app = new Hono<{ Variables: AuthVariables }>().basePath('/api');

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_UPLOAD_EXTENSIONS = new Set(['webp', 'png', 'jpg', 'jpeg', 'avif']);
const ALLOWED_UPLOAD_MIMES = new Set(['image/webp', 'image/png', 'image/jpeg', 'image/avif']);

const memoryRateMap = new Map<string, { count: number; resetAt: number }>();

async function checkRateLimit(key: string, maxRequests = 30, windowSeconds = 60): Promise<{ allowed: boolean; retryAfter: number }> {
  if (isRedisReady() && redis) {
    try {
      const count = await redis.incr(key);
      if (count === 1) {
        await redis.expire(key, windowSeconds);
      }
      if (count > maxRequests) {
        const ttl = await redis.ttl(key);
        return { allowed: false, retryAfter: ttl > 0 ? ttl : windowSeconds };
      }
      return { allowed: true, retryAfter: 0 };
    } catch {
      // Fallback to memory below
    }
  }

  const now = Date.now();
  const entry = memoryRateMap.get(key);
  if (!entry || entry.resetAt <= now) {
    memoryRateMap.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    return { allowed: true, retryAfter: 0 };
  }
  entry.count += 1;
  if (entry.count > maxRequests) {
    return { allowed: false, retryAfter: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
  }
  return { allowed: true, retryAfter: 0 };
}

app.use('/auth/*', async (c, next) => {
  const ip =
    c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ||
    c.req.header('x-real-ip') ||
    'unknown';

  const { allowed, retryAfter } = await checkRateLimit(`babyshalls:rl:auth:${ip}`, 30, 60);
  if (!allowed) {
    c.header('Retry-After', String(retryAfter));
    return c.json(
      {
        success: false,
        error: 'Too many requests. Please try again in a few moments.',
        code: 'RATE_LIMITED',
      },
      429
    );
  }
  await next();
});

app.get('/health', (c) => {
  return c.json({
    status: 'OK',
    app: 'BabyShalls E-Commerce Engine (VPS Monolith)',
    version: '2.0.0',
    location: 'Malang, Jawa Timur',
    redisConnected: isRedisReady(),
    timestamp: new Date().toISOString(),
  });
});

/**
 * Local VPS Image Upload Endpoint (saves pre-compressed WebP to public/uploads/).
 */
app.post('/admin/upload', requireAuth, requireAdmin, async (c) => {
  try {
    const formData = await c.req.formData();
    const file = formData.get('file');
    const folder = String(formData.get('folder') || 'products').replace(/[^a-zA-Z0-9_-]/g, '') || 'products';

    if (!(file instanceof File)) {
      return c.json({ success: false, error: 'Image file is required.' }, 400);
    }

    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
      return c.json({ success: false, error: 'Image file size must be between 1 byte and 5 MB.' }, 400);
    }

    const mime = (file.type || '').toLowerCase();
    if (mime && !ALLOWED_UPLOAD_MIMES.has(mime)) {
      return c.json({ success: false, error: 'Only WebP, PNG, JPEG, and AVIF image files are allowed.' }, 400);
    }

    const rawExt = (file.name.split('.').pop() || 'webp').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
    const ext = ALLOWED_UPLOAD_EXTENSIONS.has(rawExt) ? rawExt : 'webp';
    const filename = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', folder);
    await mkdir(uploadDir, { recursive: true });

    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(uploadDir, filename), buffer);

    return c.json({
      success: true,
      data: {
        key: `${folder}/${filename}`,
        url: `/uploads/${folder}/${filename}`,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to store uploaded image on server.';
    return c.json({ success: false, error: message }, 500);
  }
});

function normalizeExternalImageUrl(rawUrl: string): string {
  const clean = rawUrl.trim();
  const gdriveFile = clean.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (gdriveFile?.[1]) {
    return `https://drive.google.com/uc?export=download&id=${gdriveFile[1]}`;
  }
  const gdriveOpen = clean.match(/drive\.google\.com\/(?:open|uc)\?(?:[^#]*&)?id=([a-zA-Z0-9_-]+)/);
  if (gdriveOpen?.[1]) {
    return `https://drive.google.com/uc?export=download&id=${gdriveOpen[1]}`;
  }
  if (clean.includes('dropbox.com/')) {
    try {
      const u = new URL(clean);
      if (u.hostname.toLowerCase().endsWith('dropbox.com')) {
        u.searchParams.delete('dl');
        u.searchParams.set('raw', '1');
        return u.toString();
      }
    } catch {
      return clean;
    }
  }
  return clean;
}

/**
 * Import image from external URL / Google Drive / Dropbox and save locally to public/uploads/.
 */
app.post('/admin/upload-from-url', requireAuth, requireAdmin, async (c) => {
  try {
    const body = (await c.req.json()) as {
      url?: string;
      folder?: string;
      bearerToken?: string;
    };
    const rawUrl = String(body.url || '').trim();
    const folder =
      String(body.folder || 'products').replace(/[^a-zA-Z0-9_-]/g, '') || 'products';

    if (!rawUrl) {
      return c.json({ success: false, error: 'Image URL is required.' }, 400);
    }

    const targetUrl = normalizeExternalImageUrl(rawUrl);
    if (!isSafePublicHttpUrl(targetUrl)) {
      return c.json({ success: false, error: 'Invalid or disallowed image URL.' }, 400);
    }

    const headers: Record<string, string> = {};
    if (body.bearerToken) {
      headers.Authorization = `Bearer ${body.bearerToken}`;
    }

    const res = await fetch(targetUrl, { headers, redirect: 'follow' });
    if (res.url && !isSafePublicHttpUrl(res.url)) {
      return c.json({ success: false, error: 'Redirect target URL is not allowed.' }, 400);
    }
    if (!res.ok) {
      return c.json(
        { success: false, error: `Failed to download image from URL (HTTP ${res.status}).` },
        400
      );
    }

    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (!contentType.startsWith('image/')) {
      return c.json(
        {
          success: false,
          error: 'The provided link does not return a direct image file (ensure sharing access is public).',
        },
        400
      );
    }

    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength > 10 * 1024 * 1024) {
      return c.json({ success: false, error: 'Maximum image size is 10 MB.' }, 400);
    }

    let ext = 'webp';
    if (contentType.includes('png')) ext = 'png';
    else if (contentType.includes('jpeg') || contentType.includes('jpg')) ext = 'jpg';
    else if (contentType.includes('avif')) ext = 'avif';

    const filename = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', folder);
    await mkdir(uploadDir, { recursive: true });
    await writeFile(path.join(uploadDir, filename), Buffer.from(arrayBuf));

    return c.json({
      success: true,
      data: {
        key: `${folder}/${filename}`,
        url: `/uploads/${folder}/${filename}`,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to import image from URL.';
    return c.json({ success: false, error: message }, 500);
  }
});

app.post('/account/upload-evidence', requireAuth, async (c) => {
  try {
    const authUser = c.get('user');
    const { allowed, retryAfter } = await checkRateLimit(
      `babyshalls:rl:evidence:${authUser.id}`,
      10,
      60
    );
    if (!allowed) {
      c.header('Retry-After', String(retryAfter));
      return c.json(
        {
          success: false,
          error: 'Too many uploads. Please wait a moment and try again.',
          code: 'RATE_LIMITED',
        },
        429
      );
    }

    const formData = await c.req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return c.json({ success: false, error: 'Evidence image file is required.' }, 400);
    }
    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
      return c.json(
        { success: false, error: 'Evidence file size must be between 1 byte and 5 MB.' },
        400
      );
    }

    const mime = (file.type || '').toLowerCase();
    if (mime && !ALLOWED_UPLOAD_MIMES.has(mime)) {
      return c.json(
        { success: false, error: 'Only WebP, PNG, JPEG, and AVIF images are allowed.' },
        400
      );
    }

    const rawExt = (file.name.split('.').pop() || 'webp')
      .replace(/[^a-zA-Z0-9]/g, '')
      .toLowerCase();
    const ext = ALLOWED_UPLOAD_EXTENSIONS.has(rawExt) ? rawExt : 'webp';
    const filename = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'evidence');
    await mkdir(uploadDir, { recursive: true });

    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(uploadDir, filename), buffer);

    return c.json({
      success: true,
      data: {
        key: `evidence/${filename}`,
        url: `/uploads/evidence/${filename}`,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to upload evidence file.';
    return c.json({ success: false, error: message }, 500);
  }
});

app.route('/auth', authRouter);
app.route('/account', accountRouter);
app.route('/notifications', notificationsRouter);
app.route('/products', productsRouter);
app.route('/orders', ordersRouter);
app.route('/shipping', shippingRouter);
app.route('/coupons', couponsRouter);
app.route('/events', eventsRouter);
app.route('/shortlinks', shortlinksRouter);
app.route('/admin/coupons', adminCouponsRouter);
app.route('/admin/shortlinks', adminShortlinksRouter);
app.route('/admin/events', adminEventsRouter);
app.route('/admin/analytics', adminAnalyticsRouter);
app.route('/admin/users', adminUsersRouter);
app.route('/admin/refund-requests', adminResolutionsRouter);
app.route('/admin/import-export', adminImportExportRouter);
app.route('/admin', adminDashboardRouter);
app.route('/cms', cmsRouter);
app.route('/reviews', reviewsRouter);
app.route('/book-requests', bookRequestsRouter);

export const GET = handle(app);
export const POST = handle(app);
export const PUT = handle(app);
export const PATCH = handle(app);
export const DELETE = handle(app);
export const OPTIONS = handle(app);
