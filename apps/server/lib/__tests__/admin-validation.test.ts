import assert from 'node:assert/strict';
import test from 'node:test';
import {
  adminCouponCreateSchema,
  adminProductCreateSchema,
  adminShortlinkCreateSchema,
  buildCsvDocument,
  escapeCsvCell,
  isSafePublicHttpUrl,
  isSafeShortlinkTargetUrl,
  normalizeIndonesianPhone,
  sanitizeBroadcastHtml,
  validateWaybillForCourier,
} from '../admin-validation';
import {
  isRichHtml,
  plainTextToRichHtml,
  sanitizeRichTextHtml,
  stripHtmlTags,
} from '../../../src/lib/rich-text';

test('adminProductCreateSchema validates originalPrice > price and preserves extended fields', () => {
  const valid = adminProductCreateSchema.safeParse({
    name: 'Wooden Montessori Stacker',
    category: 'Toys',
    price: 185000,
    originalPrice: 225000,
    stock: 8,
    weight: 450,
    description: 'Handcrafted wooden rainbow stacker.',
    isFeatured: true,
    dimensions: { lengthCm: 20, widthCm: 10, heightCm: 8 },
    variants: [{ name: 'Pastel Edition', price: 185000, stock: 8, weight: 450 }],
    features: ['Food-grade water-based paint'],
  });
  assert.equal(valid.success, true);

  const invalidDiscount = adminProductCreateSchema.safeParse({
    name: 'Invalid Price Book',
    category: 'Books',
    price: 150000,
    originalPrice: 120000,
    stock: 5,
    weight: 300,
    description: 'Should reject lower originalPrice.',
  });
  assert.equal(invalidDiscount.success, false);
});

test('adminCouponCreateSchema rejects PERCENTAGE > 100 and accepts YYYY-MM-DD expiresAt', () => {
  const overHundred = adminCouponCreateSchema.safeParse({
    code: 'TOOBIG',
    discountType: 'PERCENTAGE',
    discountValue: 120,
  });
  assert.equal(overHundred.success, false);

  const validPercent = adminCouponCreateSchema.safeParse({
    code: 'WEEKEND15',
    discountType: 'PERCENTAGE',
    discountValue: 15,
    maxDiscount: 50000,
    expiresAt: '2026-12-31',
  });
  assert.equal(validPercent.success, true);
});

test('shortlink target URL validation blocks XSS schemes and protocol-relative URLs', () => {
  assert.equal(isSafeShortlinkTargetUrl('https://babyshalls.com/shop'), true);
  assert.equal(isSafeShortlinkTargetUrl('/shop?category=Books'), true);
  assert.equal(isSafeShortlinkTargetUrl('javascript:alert(1)'), false);
  assert.equal(isSafeShortlinkTargetUrl('data:text/html,<script>'), false);
  assert.equal(isSafeShortlinkTargetUrl('//evil.example.com'), false);

  const parsed = adminShortlinkCreateSchema.safeParse({
    targetUrl: '/events',
    code: undefined,
  });
  assert.equal(parsed.success, true);
});

test('isSafePublicHttpUrl blocks private IPv4 and IPv6 SSRF targets', () => {
  assert.equal(isSafePublicHttpUrl('https://cdn.example.com/book.jpg'), true);
  assert.equal(isSafePublicHttpUrl('http://localhost:3000/secret'), false);
  assert.equal(isSafePublicHttpUrl('http://127.0.0.1/admin'), false);
  assert.equal(isSafePublicHttpUrl('http://10.0.0.5/meta'), false);
  assert.equal(isSafePublicHttpUrl('http://172.16.0.1/internal'), false);
  assert.equal(isSafePublicHttpUrl('http://192.168.1.10/router'), false);
  assert.equal(isSafePublicHttpUrl('http://169.254.169.254/latest/meta-data'), false);
  assert.equal(isSafePublicHttpUrl('http://[::1]:5432/'), false);
  assert.equal(isSafePublicHttpUrl('http://[fc00::1]/'), false);
  assert.equal(isSafePublicHttpUrl('http://[fe80::1]/'), false);
});

test('validateWaybillForCourier enforces Wahana min 8 alphanumeric chars without spaces', () => {
  assert.notEqual(validateWaybillForCourier('wahana', '1234567'), null);
  assert.notEqual(validateWaybillForCourier('wahana', '1234 5678'), null);
  assert.equal(validateWaybillForCourier('wahana', 'WHN12345'), null);
  assert.equal(validateWaybillForCourier('jne', 'JNE99881'), null);
});

test('escapeCsvCell and buildCsvDocument neutralize formula injection and quote cleanly', () => {
  assert.equal(escapeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(escapeCsvCell('+cmd'), "'+cmd");
  assert.equal(escapeCsvCell('-1+1'), "'-1+1");
  assert.equal(escapeCsvCell('@evil'), "'@evil");
  assert.equal(escapeCsvCell('Book, Vol "1"'), '"Book, Vol ""1"""');

  const csv = buildCsvDocument(['Title', 'Formula'], [['Good Book', '=1+1']]);
  assert.equal(csv.startsWith('\uFEFFTitle,Formula\r\nGood Book,\'=1+1\r\n'), true);
});

test('sanitizeBroadcastHtml strips scripts and event handlers while preserving safe links', () => {
  const dirty =
    '<p onclick="alert(1)">Hello</p><script>evil()</script><a href="javascript:steal()">Bad</a><a href="https://babyshalls.com/shop">Shop</a>';
  const clean = sanitizeBroadcastHtml(dirty);
  assert.equal(clean.includes('<script'), false);
  assert.equal(clean.includes('onclick='), false);
  assert.equal(clean.includes('javascript:'), false);
  assert.equal(clean.includes('<a href="https://babyshalls.com/shop">Shop</a>'), true);
});

test('normalizeIndonesianPhone converts leading 0 or 8 to 62 prefix', () => {
  assert.equal(normalizeIndonesianPhone('0812-3456-7890'), '6281234567890');
  assert.equal(normalizeIndonesianPhone('81234567890'), '6281234567890');
  assert.equal(normalizeIndonesianPhone('+62 812 3456 7890'), '6281234567890');
});

test('rich-text helpers sanitize XSS, strip HTML for SEO, and convert legacy plain text', () => {
  const dirty =
    '<h2>About Book</h2><p onclick="alert(1)">Great story &amp; craft.</p><script>xss()</script><a href="javascript:evil()">bad</a><a href="https://babyshalls.com/shop">Shop</a>';
  const sanitized = sanitizeRichTextHtml(dirty);
  assert.equal(sanitized.includes('<script'), false);
  assert.equal(sanitized.includes('onclick='), false);
  assert.equal(sanitized.includes('javascript:'), false);
  assert.equal(sanitized.includes('<h2>About Book</h2>'), true);
  assert.equal(sanitized.includes('<a href="https://babyshalls.com/shop">Shop</a>'), true);

  assert.equal(stripHtmlTags('<h2>About</h2><p>Hello &amp; welcome!</p>'), 'About Hello & welcome!');
  assert.equal(isRichHtml('<p>Formatted text</p>'), true);
  assert.equal(isRichHtml('Plain legacy description'), false);
  assert.equal(
    plainTextToRichHtml('Line 1\nLine 2\n\nSecond paragraph & more'),
    '<p>Line 1<br />Line 2</p><p>Second paragraph &amp; more</p>'
  );
});

