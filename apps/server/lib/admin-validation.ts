import { z } from 'zod';

export const AGE_GROUP_VALUES = [
  'NEWBORN_PLUS',
  'AGES_1_3',
  'AGES_3_PLUS',
  'AGES_6_PLUS',
  'ALL_AGES',
] as const;

export const PRODUCT_CONDITION_VALUES = ['NEW', 'PRELOVED'] as const;

export const ORDER_STATUS_VALUES = [
  'PENDING_PAYMENT',
  'PAID',
  'PROCESSING',
  'SHIPPED',
  'COMPLETED',
  'CANCELLED',
  'CANCEL_REQUESTED',
  'RETURN_REQUESTED',
  'REFUND_PENDING',
  'REFUNDED',
] as const;

export const DISCOUNT_TYPE_VALUES = [
  'PERCENTAGE',
  'FIXED_AMOUNT',
  'SHIPPING_SUBSIDY',
] as const;

export const BOOK_REQUEST_STATUS_VALUES = [
  'PENDING',
  'QUOTED',
  'ORDERED',
  'COMPLETED',
] as const;

export const EVENT_REG_STATUS_VALUES = [
  'REGISTERED',
  'CONFIRMED',
  'CHECKED_IN',
] as const;

export const EVENT_PAYMENT_STATUS_VALUES = [
  'FREE',
  'PENDING',
  'PAID',
] as const;

export const USER_ROLE_VALUES = ['USER', 'ADMIN'] as const;

export const BROADCAST_CATEGORY_VALUES = ['PROMO', 'EVENT', 'INFO', 'SYSTEM'] as const;

export const BROADCAST_AUDIENCE_VALUES = [
  'ALL_USERS',
  'OPTED_IN_USERS',
  'CUSTOMERS_WITH_ORDERS',
] as const;

export const BROADCAST_STATUS_VALUES = [
  'DRAFT',
  'SCHEDULED',
  'PUBLISHED',
  'ARCHIVED',
] as const;

export const SLUG_REGEX = /^[A-Za-z0-9_-]{2,60}$/;

export function formatZodFieldErrors(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join('.') : '_form';
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

/**
 * Checks whether an external URL is safe for server-side image fetching (anti-SSRF).
 * Blocks loopback, link-local, RFC1918 private IPv4 ranges, private/link-local IPv6,
 * and internal hostnames.
 */
export function isSafePublicHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }

    const rawHost = parsed.hostname.toLowerCase();
    const host = rawHost.startsWith('[') && rawHost.endsWith(']')
      ? rawHost.slice(1, -1)
      : rawHost;

    if (!host) return false;

    if (
      host === 'localhost' ||
      host === '0.0.0.0' ||
      host === '::' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host.endsWith('.localhost')
    ) {
      return false;
    }

    // Block IPv6 private/link-local/mapped ranges
    if (host.includes(':')) {
      const normalizedV6 = host.split('%')[0];
      if (
        normalizedV6 === '::1' ||
        normalizedV6 === '::' ||
        normalizedV6.startsWith('fc') ||
        normalizedV6.startsWith('fd') ||
        normalizedV6.startsWith('fe8') ||
        normalizedV6.startsWith('fe9') ||
        normalizedV6.startsWith('fea') ||
        normalizedV6.startsWith('feb') ||
        normalizedV6.startsWith('::ffff:')
      ) {
        return false;
      }
    }

    // Block private IPv4 ranges if host is an IPv4 address
    const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (ipv4Match) {
      const a = Number(ipv4Match[1]);
      const b = Number(ipv4Match[2]);
      const c = Number(ipv4Match[3]);
      const d = Number(ipv4Match[4]);
      if ([a, b, c, d].some((n) => n < 0 || n > 255)) return false;

      if (
        a === 0 ||
        a === 10 ||
        a === 127 ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) ||
        (a === 100 && b >= 64 && b <= 127)
      ) {
        return false;
      }
    }

    return true;
  } catch {
    return false;
  }
}

/**
 * Validates shortlink redirect destinations: allows safe relative paths (`/shop`)
 * or explicit `http://` / `https://` URLs. Blocks `//evil.com` and dangerous schemes.
 */
export function isSafeShortlinkTargetUrl(rawUrl: string): boolean {
  const clean = rawUrl.trim();
  if (!clean) return false;

  if (clean.startsWith('/')) {
    return !clean.startsWith('//') && !/[\r\n]/.test(clean);
  }

  try {
    const parsed = new URL(clean);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Normalizes Indonesian phone/WhatsApp strings to international `62...` digits.
 */
export function normalizeIndonesianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('8')) {
    return `62${digits}`;
  }
  return digits;
}

/**
 * Strips dangerous executable tags, inline event handlers, and javascript: URLs
 * from rich-text HTML before embedding into broadcast emails.
 */
export function sanitizeBroadcastHtml(html: string): string {
  return html
    .replace(/<\s*(script|iframe|object|embed|style|meta|link|base)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<\s*(script|iframe|object|embed|meta|link|base)\b[^>]*\/?>/gi, '')
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(["'])\s*(?:javascript|data|vbscript):[\s\S]*?\2/gi, '$1="#"');
}

/**
 * RFC-4180 CSV cell escaping with formula-injection protection (`=`, `+`, `-`, `@`, tab, CR).
 */
export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  let str = String(value);
  const trimmedStart = str.replace(/^\s+/, '');
  if (/^[=+\-@\t\r]/.test(trimmedStart)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvDocument(headers: string[], rows: Array<Array<unknown>>): string {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

export function validateWaybillForCourier(courierCode: string, waybillNumber: string): string | null {
  const cleanCourier = courierCode.trim().toLowerCase();
  const cleanWaybill = waybillNumber.trim().toUpperCase();
  if (!cleanWaybill) {
    return 'Waybill number is required.';
  }
  if (/\s/.test(cleanWaybill)) {
    return 'Waybill number cannot contain spaces.';
  }
  if (cleanWaybill.length < 4) {
    return 'Waybill number must be at least 4 characters.';
  }
  if (cleanCourier === 'wahana' && !/^[A-Z0-9]{8,}$/.test(cleanWaybill)) {
    return 'Wahana Express waybill must be at least 8 alphanumeric characters without spaces.';
  }
  return null;
}

function isValidDateInput(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const parsed = new Date(`${trimmed}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(trimmed);
  }
  const parsed = new Date(trimmed);
  return !Number.isNaN(parsed.getTime());
}

export const productDimensionsSchema = z
  .object({
    lengthCm: z.coerce.number().min(0).max(500).nullable().optional(),
    widthCm: z.coerce.number().min(0).max(500).nullable().optional(),
    heightCm: z.coerce.number().min(0).max(500).nullable().optional(),
  })
  .nullable()
  .optional();

export const productVariantSchema = z.object({
  name: z.string().trim().min(1, 'Variant name is required.').max(100),
  price: z.coerce.number().positive('Variant price must be greater than 0.'),
  stock: z.coerce.number().int().min(0, 'Variant stock cannot be negative.'),
  weight: z.coerce.number().int().min(1, 'Variant weight must be at least 1g.'),
});

const productBaseFields = {
  name: z.string().trim().min(2, 'Product name must be at least 2 characters.').max(200),
  slug: z.string().trim().min(2).max(200).optional(),
  sku: z.string().trim().max(100).optional().nullable(),
  description: z.string().trim().min(2, 'Product description must be at least 2 characters.').max(10000),
  price: z.coerce.number().positive('Selling price must be greater than Rp 0.'),
  originalPrice: z.coerce.number().positive('Original price must be greater than Rp 0.').optional().nullable(),
  authorOrBrand: z.string().trim().max(150).optional().nullable(),
  condition: z.enum(PRODUCT_CONDITION_VALUES).optional().default('NEW'),
  prelovedGrade: z.string().trim().max(60).optional().nullable(),
  conditionNote: z.string().trim().max(1000).optional().nullable(),
  stock: z.coerce.number().int().min(0, 'Stock cannot be negative.').default(0),
  weight: z.coerce.number().int().min(1, 'Weight must be at least 1 gram.').max(50000, 'Weight cannot exceed 50,000g.').default(300),
  dimensions: productDimensionsSchema,
  variants: z.array(productVariantSchema).max(30).nullable().optional(),
  publisher: z.string().trim().max(150).optional().nullable(),
  isbn: z.string().trim().max(60).optional().nullable(),
  pages: z.coerce.number().int().min(1, 'Pages must be at least 1.').max(5000).optional().nullable(),
  ageGroup: z.enum(AGE_GROUP_VALUES).optional().default('ALL_AGES'),
  category: z.string().trim().min(1, 'Category is required.').max(100),
  subCategory: z.string().trim().max(100).optional().nullable(),
  images: z.array(z.string().trim().min(1)).max(12).optional().default([]),
  features: z.array(z.string().trim().min(1).max(300)).max(30).nullable().optional(),
  isFeatured: z.boolean().optional().default(false),
  isNewArrival: z.boolean().optional().default(false),
  isBestSeller: z.boolean().optional().default(false),
};

export const adminProductCreateSchema = z
  .object(productBaseFields)
  .superRefine((data, ctx) => {
    if (data.originalPrice != null && data.originalPrice <= data.price) {
      ctx.addIssue({
        code: 'custom',
        path: ['originalPrice'],
        message: 'Original price must be greater than selling price.',
      });
    }
  });

export const adminProductUpdateSchema = z
  .object(productBaseFields)
  .partial()
  .superRefine((data, ctx) => {
    if (
      data.originalPrice != null &&
      data.price != null &&
      data.originalPrice <= data.price
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['originalPrice'],
        message: 'Original price must be greater than selling price.',
      });
    }
  });

const couponBaseFields = {
  code: z
    .string()
    .trim()
    .min(2, 'Coupon code must be at least 2 characters.')
    .max(50, 'Coupon code cannot exceed 50 characters.')
    .regex(SLUG_REGEX, 'Coupon code may only contain letters, numbers, hyphens, and underscores.'),
  description: z.string().trim().max(300).optional().nullable(),
  discountType: z.enum(DISCOUNT_TYPE_VALUES).default('FIXED_AMOUNT'),
  discountValue: z.coerce.number().positive('Discount value must be greater than 0.'),
  maxDiscount: z.coerce.number().positive('Maximum discount must be greater than 0.').optional().nullable(),
  minOrder: z.coerce.number().min(0, 'Minimum order cannot be negative.').optional().default(0),
  maxUsage: z.coerce.number().int().min(1, 'Usage limit must be at least 1.').optional().nullable(),
  expiresAt: z
    .string()
    .trim()
    .refine((val) => !val || isValidDateInput(val), 'Expiration date must be a valid date.')
    .optional()
    .nullable(),
  isActive: z.boolean().optional().default(true),
  broadcastEmail: z.boolean().optional().default(false),
  broadcastNotification: z.boolean().optional(),
};

export const adminCouponCreateSchema = z
  .object(couponBaseFields)
  .superRefine((data, ctx) => {
    if (data.discountType === 'PERCENTAGE' && data.discountValue > 100) {
      ctx.addIssue({
        code: 'custom',
        path: ['discountValue'],
        message: 'Percentage discount cannot exceed 100%.',
      });
    }
  });

export const adminCouponUpdateSchema = z
  .object(couponBaseFields)
  .partial()
  .superRefine((data, ctx) => {
    if (
      data.discountType === 'PERCENTAGE' &&
      data.discountValue !== undefined &&
      data.discountValue > 100
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['discountValue'],
        message: 'Percentage discount cannot exceed 100%.',
      });
    }
  });

const eventAgendaItemSchema = z.object({
  time: z.string().trim().min(1, 'Agenda time is required.').max(60),
  activity: z.string().trim().min(1, 'Agenda activity is required.').max(250),
});

const eventBaseFields = {
  title: z.string().trim().min(3, 'Event title must be at least 3 characters.').max(200),
  slug: z.string().trim().min(2).max(200).optional(),
  shortCode: z.string().trim().min(2).max(120).optional().nullable(),
  category: z.string().trim().min(1).max(100).optional().default('Storytelling & Art'),
  speaker: z.string().trim().max(150).optional().nullable(),
  ageRecommendation: z.string().trim().max(80).optional().nullable(),
  description: z.string().trim().min(5, 'Event description must be at least 5 characters.').max(10000),
  bannerImage: z.string().trim().min(1, 'Banner image URL is required.').max(1000),
  eventDate: z
    .string()
    .trim()
    .refine(isValidDateInput, 'Event date must be a valid date.'),
  timeString: z.string().trim().min(2, 'Event time window is required.').max(100),
  location: z.string().trim().min(2, 'Event location is required.').max(300),
  price: z.coerce.number().min(0, 'Ticket price cannot be negative.').default(0),
  quota: z.coerce.number().int().min(1, 'Quota must be at least 1 seat.').max(5000).default(20),
  agenda: z.array(eventAgendaItemSchema).max(30).nullable().optional(),
  isDraft: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
  broadcastEmail: z.boolean().optional().default(false),
  broadcastNotification: z.boolean().optional(),
};

export const adminEventCreateSchema = z.object(eventBaseFields);
export const adminEventUpdateSchema = z.object(eventBaseFields).partial();

export const adminShortlinkCreateSchema = z.object({
  code: z
    .string()
    .trim()
    .refine(
      (val) => !val || SLUG_REGEX.test(val),
      'Slug must be 2–60 characters (letters, numbers, hyphens, underscores).'
    )
    .optional()
    .nullable(),
  targetUrl: z
    .string()
    .trim()
    .min(1, 'Destination URL is required.')
    .max(2000)
    .refine(
      isSafeShortlinkTargetUrl,
      'Destination URL must start with https://, http://, or a relative / path.'
    ),
  title: z.string().trim().max(150).optional().nullable(),
  isActive: z.boolean().optional().default(true),
});

export const adminShortlinkUpdateSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(SLUG_REGEX, 'Slug must be 2–60 characters (letters, numbers, hyphens, underscores).')
    .optional(),
  targetUrl: z
    .string()
    .trim()
    .min(1, 'Destination URL is required.')
    .max(2000)
    .refine(
      isSafeShortlinkTargetUrl,
      'Destination URL must start with https://, http://, or a relative / path.'
    )
    .optional(),
  title: z.string().trim().max(150).optional().nullable(),
  isActive: z.boolean().optional(),
});

export const adminOrderWaybillSchema = z
  .object({
    courierCode: z.string().trim().min(2, 'Shipping courier is required.').max(40),
    courierService: z.string().trim().max(60).optional().nullable(),
    waybillNumber: z.string().trim().min(4, 'Waybill number must be at least 4 characters.').max(80),
  })
  .superRefine((data, ctx) => {
    const err = validateWaybillForCourier(data.courierCode, data.waybillNumber);
    if (err) {
      ctx.addIssue({
        code: 'custom',
        path: ['waybillNumber'],
        message: err,
      });
    }
  });

export const adminOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUS_VALUES, { message: 'Invalid order status.' }),
  waybillNumber: z
    .string()
    .trim()
    .max(80)
    .refine((v) => !v || !/\s/.test(v), 'Waybill number cannot contain spaces.')
    .optional()
    .nullable(),
  note: z.string().trim().max(500).optional().nullable(),
});

export const adminBookRequestUpdateSchema = z.object({
  status: z.enum(BOOK_REQUEST_STATUS_VALUES, { message: 'Invalid book request status.' }),
  adminNotes: z.string().trim().max(2000).optional().nullable(),
});

export const adminBroadcastSchema = z
  .object({
    category: z.enum(BROADCAST_CATEGORY_VALUES).optional(),
    type: z.enum(['PROMO', 'EVENT', 'CUSTOM', 'INFO', 'SYSTEM']).optional(),
    title: z.string().trim().max(200).optional(),
    subject: z.string().trim().max(200).optional(),
    badgeText: z.string().trim().max(80).optional().nullable(),
    headline: z.string().trim().max(200).optional(),
    body: z.string().trim().max(5000).optional(),
    messageBody: z.string().trim().max(20000).optional(),
    html: z.string().trim().max(20000).optional(),
    bodyHtml: z.string().trim().max(20000).optional(),
    highlightCode: z.string().trim().max(60).optional().nullable(),
    ctaLabel: z.string().trim().max(80).optional().nullable(),
    ctaUrl: z
      .string()
      .trim()
      .max(500)
      .refine(
        (v) => !v || isSafeShortlinkTargetUrl(v),
        'CTA link must be a valid https://, http://, or relative / path.'
      )
      .optional()
      .nullable(),
    audience: z.enum(BROADCAST_AUDIENCE_VALUES).optional().default('ALL_USERS'),
    scheduledAt: z
      .string()
      .trim()
      .refine((val) => !val || isValidDateInput(val), 'Schedule time must be a valid date.')
      .optional()
      .nullable(),
    expiresAt: z
      .string()
      .trim()
      .refine((val) => !val || isValidDateInput(val), 'Expiration date must be a valid date.')
      .optional()
      .nullable(),
  })
  .superRefine((data, ctx) => {
    const resolvedTitle = (data.title || data.headline || data.subject || '').trim();
    if (resolvedTitle.length < 3) {
      ctx.addIssue({
        code: 'custom',
        path: ['title'],
        message: 'Notification title must be at least 3 characters.',
      });
    }

    const rawBody = data.body || data.messageBody || data.html || data.bodyHtml || '';
    const stripped = rawBody.replace(/<[^>]+>/g, '').trim();
    if (stripped.length < 5) {
      ctx.addIssue({
        code: 'custom',
        path: ['body'],
        message: 'Notification message must contain at least 5 characters.',
      });
    }
  });

export const adminBroadcastUpdateSchema = z
  .object({
    status: z.enum(BROADCAST_STATUS_VALUES).optional(),
    category: z.enum(BROADCAST_CATEGORY_VALUES).optional(),
    audience: z.enum(BROADCAST_AUDIENCE_VALUES).optional(),
    title: z.string().trim().min(3, 'Notification title must be at least 3 characters.').max(200).optional(),
    body: z.string().trim().min(5, 'Notification message must be at least 5 characters.').max(5000).optional(),
    highlightCode: z.string().trim().max(60).optional().nullable(),
    ctaLabel: z.string().trim().max(80).optional().nullable(),
    ctaUrl: z
      .string()
      .trim()
      .max(500)
      .refine(
        (v) => !v || isSafeShortlinkTargetUrl(v),
        'CTA link must be a valid https://, http://, or relative / path.'
      )
      .optional()
      .nullable(),
    scheduledAt: z
      .string()
      .trim()
      .refine((val) => !val || isValidDateInput(val), 'Schedule time must be a valid date.')
      .optional()
      .nullable(),
    expiresAt: z
      .string()
      .trim()
      .refine((val) => !val || isValidDateInput(val), 'Expiration date must be a valid date.')
      .optional()
      .nullable(),
  })
  .refine(
    (d) => Object.values(d).some((v) => v !== undefined),
    'At least one notification field must be provided.'
  );

export const adminUserRoleSchema = z.object({
  role: z.enum(USER_ROLE_VALUES, { message: 'Role must be USER or ADMIN.' }),
});

export const adminEventRegUpdateSchema = z
  .object({
    status: z.enum(EVENT_REG_STATUS_VALUES).optional(),
    paymentStatus: z.enum(EVENT_PAYMENT_STATUS_VALUES).optional(),
  })
  .refine(
    (d) => d.status !== undefined || d.paymentStatus !== undefined,
    'At least one registration field must be provided.'
  );

export const adminCsvProductRowSchema = z.object({
  name: z.string().trim().min(2, 'Product name must be at least 2 characters.').max(200),
  sku: z.string().trim().max(100).optional().nullable(),
  category: z.string().trim().min(1).max(100).default('Books'),
  subCategory: z.string().trim().max(100).optional().nullable(),
  ageGroup: z.enum(AGE_GROUP_VALUES).default('ALL_AGES'),
  condition: z.enum(PRODUCT_CONDITION_VALUES).default('NEW'),
  price: z.coerce.number().positive('Price must be greater than 0.'),
  originalPrice: z.coerce.number().positive().optional().nullable(),
  stock: z.coerce.number().int().min(0).default(10),
  weight: z.coerce.number().int().min(1).max(50000).default(300),
  authorOrBrand: z.string().trim().max(150).optional().nullable(),
  description: z.string().trim().max(10000).optional(),
});

