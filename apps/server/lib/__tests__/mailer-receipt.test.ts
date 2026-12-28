import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildOtpEmailHtml,
  buildPasswordResetEmailHtml,
  buildOrderReceiptEmailHtml,
  buildBroadcastEmailHtml,
} from '../mailer';
import {
  escapeReceiptHtml,
  getReceiptStatusMeta,
  buildPrintableReceiptHtml,
} from '../../../src/lib/print-receipt';

const LEGACY_COLORS = ['#502E1E', '#D9744A', '#FCF6EC'];

test('buildOtpEmailHtml renders BabyShalls v5.0 palette and escapes HTML entities', () => {
  const html = buildOtpEmailHtml({
    name: 'Bunda <script>alert(1)</script>',
    otpCode: '482910',
    magicLinkUrl: 'https://babyshalls.com/auth/verify?token=abc&next=/account',
    expiresInMinutes: 10,
  });

  assert.match(html, /#FFF6EA/i);
  assert.match(html, /#B05A26/i);
  assert.match(html, /#4A2A1C/i);
  assert.match(html, /4\s*8\s*2\s*9\s*1\s*0/);
  assert.match(html, /10 minutes/i);
  assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);

  for (const legacy of LEGACY_COLORS) {
    assert.equal(html.toUpperCase().includes(legacy), false, `Unexpected legacy color ${legacy}`);
  }
});

test('buildPasswordResetEmailHtml renders OTP code, reset CTA, and BabyShalls palette', () => {
  const html = buildPasswordResetEmailHtml({
    name: 'Arkan & Family',
    otpCode: '915204',
    resetLinkUrl: 'https://babyshalls.com/reset-password?code=915204',
    expiresInMinutes: 15,
  });

  assert.match(html, /Arkan &amp; Family/);
  assert.match(html, /915204/);
  assert.match(html, /15 minutes/i);
  assert.match(html, /#FFF6EA/i);
  assert.match(html, /#B05A26/i);

  for (const legacy of LEGACY_COLORS) {
    assert.equal(html.toUpperCase().includes(legacy), false, `Unexpected legacy color ${legacy}`);
  }
});

test('buildOrderReceiptEmailHtml formats IDR totals, promo discount, courier, and escapes customer input', () => {
  const html = buildOrderReceiptEmailHtml({
    customerName: 'Siti "Mama" <img src=x>',
    orderNumber: 'ORD-2026-0042',
    statusLabel: 'Paid',
    items: [
      { name: 'Wooden Rainbow Stacker', quantity: 2, price: 175000 },
      { name: 'The Velveteen Rabbit', quantity: 1, price: 120000 },
    ],
    subtotal: 470000,
    shippingCost: 18000,
    discountAmount: 25000,
    couponCode: 'WELCOME25',
    totalAmount: 463000,
    shippingCourier: 'JNE',
    shippingService: 'REG',
    paymentMethod: 'QRIS',
    shippingAddress: 'Jl. Cempaka No. 12, Kota Malang',
    orderDate: '2026-12-03T10:30:00.000Z',
  });

  assert.match(html, /ORD-2026-0042/);
  assert.match(html, /Wooden Rainbow Stacker/);
  assert.match(html, /The Velveteen Rabbit/);
  assert.match(html, /WELCOME25/);
  assert.match(html, /JNE/);
  assert.match(html, /QRIS/);
  assert.match(html, /463\.000|463,000/);
  assert.doesNotMatch(html, /<img src=x>/);
  assert.match(html, /&lt;img src=x&gt;/);

  for (const legacy of LEGACY_COLORS) {
    assert.equal(html.toUpperCase().includes(legacy), false, `Unexpected legacy color ${legacy}`);
  }
});

test('buildBroadcastEmailHtml renders editorial card, highlight code, and CTA without legacy colors', () => {
  const html = buildBroadcastEmailHtml({
    badgeText: 'Weekend Workshop',
    headline: 'Storytelling & Wooden Toy Playdate',
    messageHtml: '<p>Join us this Sunday at <strong>BabyShalls Malang</strong>.</p>',
    highlightCode: 'PLAYDATE10',
    ctaLabel: 'Reserve Spot',
    ctaUrl: 'https://babyshalls.com/events',
  });

  assert.match(html, /Weekend Workshop/);
  assert.match(html, /Storytelling &amp; Wooden Toy Playdate/);
  assert.match(html, /PLAYDATE10/);
  assert.match(html, /Reserve Spot/);
  assert.match(html, /https:\/\/babyshalls\.com\/events/);
  assert.match(html, /#FFF6EA/i);
  assert.match(html, /#B05A26/i);

  for (const legacy of LEGACY_COLORS) {
    assert.equal(html.toUpperCase().includes(legacy), false, `Unexpected legacy color ${legacy}`);
  }
});

test('escapeReceiptHtml escapes unsafe HTML characters and preserves safe text', () => {
  assert.equal(
    escapeReceiptHtml(`<script>"test" & 'ok'</script>`),
    '&lt;script&gt;&quot;test&quot; &amp; &#39;ok&#39;&lt;/script&gt;',
  );
});

test('getReceiptStatusMeta maps order statuses to BabyShalls semantic badges', () => {
  assert.equal(getReceiptStatusMeta('PAID').label, 'PAID · VERIFIED');
  assert.equal(getReceiptStatusMeta('PAID').bg, '#DDF1E5');
  assert.equal(getReceiptStatusMeta('COMPLETED').bg, '#DDF1E5');
  assert.equal(getReceiptStatusMeta('SHIPPED').bg, '#E4ECFB');
  assert.equal(getReceiptStatusMeta('CANCELLED').bg, '#FDF0ED');
  assert.equal(getReceiptStatusMeta('PENDING').bg, '#FFF1C7');
});

test('buildPrintableReceiptHtml includes A4 @page CSS, SKU, preloved condition, waybill, discount, and escaped fields', () => {
  const html = buildPrintableReceiptHtml(
    {
      orderNumber: 'ORD-2026-0099',
      status: 'SHIPPED',
      createdAt: '2026-12-03T12:00:00.000Z',
      paidAt: '2026-12-03T12:05:00.000Z',
      paymentMethod: 'BCA Virtual Account',
      customerName: 'Nadia <script>xss()</script>',
      customerPhone: '081234567890',
      customerEmail: 'nadia@example.com',
      shippingAddress: 'Jl. Ijen No. 5, Kota Malang',
      courierCode: 'SiCepat',
      courierService: 'BEST',
      waybillNumber: 'SC-99887766',
      subtotal: 300000,
      shippingCost: 15000,
      discountAmount: 30000,
      couponCode: 'MALANG30',
      grandTotal: 285000,
      items: [
        {
          name: 'Montessori Counting Pegs',
          sku: 'TOY-001',
          condition: 'NEW',
          quantity: 1,
          unitPrice: 180000,
        },
        {
          name: 'Vintage Picture Book',
          sku: 'PRE-014',
          condition: 'PRELOVED',
          prelovedGrade: 'LIKE_NEW',
          quantity: 1,
          unitPrice: 120000,
        },
      ],
    },
    'https://babyshalls.com',
  );

  assert.match(html, /@page\s*\{\s*size:\s*A4/);
  assert.match(html, /ORD-2026-0099/);
  assert.match(html, /SC-99887766/);
  assert.match(html, /MALANG30/);
  assert.match(html, /TOY-001/);
  assert.match(html, /PRE-014/);
  assert.match(html, /BCA Virtual Account/);
  assert.match(html, /285\.000|285,000/);
  assert.match(html, /\+62 813-8408-6083/);
  assert.match(html, /white-space:\s*nowrap/);
  assert.doesNotMatch(html, /border-top:\s*5px solid #B05A26/i);
  assert.doesNotMatch(html, /border-left:\s*3px solid #B05A26/i);
  assert.doesNotMatch(html, /\+62 812-3456-7890/);
  assert.doesNotMatch(html, /<script>xss\(\)<\/script>/);
  assert.match(html, /&lt;script&gt;xss\(\)&lt;\/script&gt;/);

  for (const legacy of LEGACY_COLORS) {
    assert.equal(html.toUpperCase().includes(legacy), false, `Unexpected legacy color ${legacy}`);
  }
});
