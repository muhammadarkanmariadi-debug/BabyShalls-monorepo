import test from 'node:test';
import assert from 'node:assert/strict';

import {
  normalizeWhatsAppTarget,
  sendWhatsAppMessage,
} from '../whatsapp';
import {
  parseRecipientList,
  buildSellerOrderWhatsAppMessage,
} from '../seller-notifications';
import { buildSellerNewOrderEmailHtml } from '../mailer';

const LEGACY_COLORS = ['#502E1E', '#D9744A', '#FCF6EC'];

test('normalizeWhatsAppTarget normalizes Indonesian numbers and preserves group IDs', () => {
  assert.equal(normalizeWhatsAppTarget('813-8408-6083'), '6281384086083');
  assert.equal(normalizeWhatsAppTarget('0813 8408 6083'), '6281384086083');
  assert.equal(normalizeWhatsAppTarget('+62 813-8408-6083'), '6281384086083');
  assert.equal(normalizeWhatsAppTarget('6281384086083'), '6281384086083');
  assert.equal(normalizeWhatsAppTarget('120363042345678901@g.us'), '120363042345678901@g.us');
  assert.equal(normalizeWhatsAppTarget('   '), '');
});

test('parseRecipientList splits comma/semicolon lists and deduplicates case-insensitively', () => {
  assert.deepEqual(
    parseRecipientList('babyshalls8@gmail.com, Owner@BabyShalls.com; babyshalls8@gmail.com'),
    ['babyshalls8@gmail.com', 'Owner@BabyShalls.com']
  );
  assert.deepEqual(parseRecipientList(''), []);
});

test('buildSellerOrderWhatsAppMessage produces scannable packing alert with gift note', () => {
  const msg = buildSellerOrderWhatsAppMessage({
    orderNumber: 'BS-20261228-ABC123',
    customerName: 'Bunda Rania Putri',
    customerPhone: '081234567899',
    shippingAddress: 'Jl. Soekarno Hatta No. 45, Malang',
    shippingCourier: 'jnt',
    shippingService: 'EZ',
    paymentMethod: 'QRIS (Midtrans)',
    subtotal: 210500,
    shippingCost: 12000,
    totalAmount: 222500,
    isGift: true,
    giftNote: 'Happy birthday!',
    orderNotes: 'Wrap with kraft paper',
    items: [
      {
        name: 'Slow Down Nature Game',
        sku: 'BK-001',
        condition: 'PRELOVED',
        prelovedGrade: 'Like New',
        quantity: 2,
        price: 105250,
      },
    ],
  });

  assert.match(msg, /NEW PAID ORDER/);
  assert.match(msg, /BS-20261228-ABC123/);
  assert.match(msg, /222\.500|222,500/);
  assert.match(msg, /JNT EZ/);
  assert.match(msg, /2x Slow Down Nature Game \(BK-001\) \[Preloved - Like New\]/);
  assert.match(msg, /Gift Wrap: Happy birthday!/);
  assert.match(msg, /Note: Wrap with kraft paper/);
  assert.match(msg, /\/admin\?tab=orders/);
});

test('buildSellerNewOrderEmailHtml escapes customer input, includes WA link, and avoids legacy colors', () => {
  const html = buildSellerNewOrderEmailHtml({
    orderNumber: 'BS-20261228-ZZZ999',
    customerName: 'Mama <script>xss()</script>',
    customerEmail: 'mama@example.com',
    customerPhone: '0813-8408-6083',
    shippingAddress: 'Jl. Ijen No. 1, Malang',
    shippingCourier: 'jne',
    shippingService: 'REG',
    paymentMethod: 'BCA Virtual Account',
    paidAt: '2026-12-28T10:00:00.000Z',
    subtotal: 150000,
    shippingCost: 15000,
    discountAmount: 10000,
    couponCode: 'HELLO10',
    totalAmount: 155000,
    isGift: true,
    giftNote: '<b>For Sarah</b>',
    items: [
      {
        name: 'Wooden Stacker',
        sku: 'TOY-09',
        condition: 'NEW',
        quantity: 1,
        price: 150000,
      },
    ],
  });

  assert.match(html, /BS-20261228-ZZZ999/);
  assert.match(html, /https:\/\/wa\.me\/6281384086083/);
  assert.match(html, /TOY-09/);
  assert.match(html, /HELLO10/);
  assert.match(html, /&lt;script&gt;xss\(\)&lt;\/script&gt;/);
  assert.doesNotMatch(html, /<script>xss\(\)<\/script>/);
  assert.doesNotMatch(html, /<b>For Sarah<\/b>/);
  assert.doesNotMatch(html, /border-top:\s*4px solid #B05A26/i);

  for (const legacy of LEGACY_COLORS) {
    assert.equal(html.toUpperCase().includes(legacy), false, `Unexpected legacy color ${legacy}`);
  }
});

test('sendWhatsAppMessage falls back gracefully when API token is missing', async () => {
  const prevToken = process.env.WHATSAPP_API_TOKEN;
  const prevProvider = process.env.WHATSAPP_PROVIDER;
  delete process.env.WHATSAPP_API_TOKEN;
  process.env.WHATSAPP_PROVIDER = 'fonnte';

  try {
    const result = await sendWhatsAppMessage({
      to: '813-8408-6083',
      message: 'Test alert',
    });
    assert.equal(result.sent, false);
    assert.equal(result.previewLogged, true);
    assert.equal(result.provider, 'fonnte');
  } finally {
    if (prevToken === undefined) delete process.env.WHATSAPP_API_TOKEN;
    else process.env.WHATSAPP_API_TOKEN = prevToken;
    if (prevProvider === undefined) delete process.env.WHATSAPP_PROVIDER;
    else process.env.WHATSAPP_PROVIDER = prevProvider;
  }
});

