import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, createHmac } from 'node:crypto';
import {
  buildIpaymuLineItems,
  parseIpaymuWebhookPayload,
  signIpaymuRequest,
  verifyIpaymuWebhookSignature,
} from '../ipaymu';
import { getActivePaymentGateway, resolveIpaymuNotifyUrl } from '../payment-gateway';

test('signIpaymuRequest computes deterministic HMAC-SHA256 matching iPaymu v2 spec', () => {
  const va = '1179000818533903';
  const apiKey = 'TEST-API-KEY-1234';
  const bodyJson = JSON.stringify({ product: ['Board Book'], qty: [1], price: [50000] });

  const bodyHash = createHash('sha256').update(bodyJson).digest('hex').toLowerCase();
  const expected = createHmac('sha256', apiKey)
    .update(`POST:${va}:${bodyHash}:${apiKey}`)
    .digest('hex');

  assert.equal(signIpaymuRequest('POST', bodyJson, va, apiKey), expected);
  assert.equal(signIpaymuRequest('post', bodyJson, va, apiKey), expected);
});

test('buildIpaymuLineItems returns strictly positive line items matching grandTotal', () => {
  const noDiscount = buildIpaymuLineItems({
    orderNumber: 'BS-20261224-AAA111',
    items: [
      { name: 'Picture Book', price: 60000, quantity: 2 },
      { name: 'Wooden Puzzle', price: 85000, quantity: 1 },
    ],
    shippingCost: 15000,
    discountAmount: 0,
    grandTotal: 220000,
  });

  assert.deepEqual(noDiscount.price, [60000, 85000, 15000]);
  assert.deepEqual(noDiscount.qty, [2, 1, 1]);
  const noDiscSum = noDiscount.price.reduce((acc, p, i) => acc + p * noDiscount.qty[i], 0);
  assert.equal(noDiscSum, 220000);
  assert.ok(noDiscount.price.every((p) => p > 0));

  const withDiscount = buildIpaymuLineItems({
    orderNumber: 'BS-20261224-BBB222',
    items: [{ name: 'Board Book', price: 100000, quantity: 1 }],
    shippingCost: 10000,
    discountAmount: 20000,
    grandTotal: 90000,
  });

  assert.deepEqual(withDiscount.qty, [1]);
  assert.deepEqual(withDiscount.price, [90000]);
  assert.ok(withDiscount.price.every((p) => p > 0));
});

test('parseIpaymuWebhookPayload parses both form-urlencoded and JSON payloads', () => {
  const form = 'trx_id=987654&reference_id=BS-20261224-AAA111&sid=SID-01&status=berhasil&status_code=1&via=va&channel=bca&total=69500';
  const parsedForm = parseIpaymuWebhookPayload('application/x-www-form-urlencoded', form);
  assert.equal(parsedForm.trxId, '987654');
  assert.equal(parsedForm.referenceId, 'BS-20261224-AAA111');
  assert.equal(parsedForm.status, 'berhasil');
  assert.equal(parsedForm.statusCode, 1);
  assert.equal(parsedForm.via, 'va');
  assert.equal(parsedForm.channel, 'bca');
  assert.equal(parsedForm.total, 69500);

  const json = JSON.stringify({
    trx_id: 12345,
    reference_id: 'BS-20261224-CCC333',
    status: 'expired',
    status_code: -2,
    paid_off: 0,
  });
  const parsedJson = parseIpaymuWebhookPayload('application/json', json);
  assert.equal(parsedJson.trxId, '12345');
  assert.equal(parsedJson.referenceId, 'BS-20261224-CCC333');
  assert.equal(parsedJson.status, 'expired');
  assert.equal(parsedJson.statusCode, -2);
  assert.equal(parsedJson.paidOff, 0);
});

test('verifyIpaymuWebhookSignature validates VA-keyed HMAC-SHA256 and rejects tampering', () => {
  const va = '1179000818533903';
  const rawBody = 'trx_id=987654&reference_id=BS-123&status=berhasil&status_code=1';
  const sig = createHmac('sha256', va).update(rawBody).digest('hex');

  assert.equal(verifyIpaymuWebhookSignature(rawBody, sig, va), true);
  assert.equal(verifyIpaymuWebhookSignature(rawBody, sig.toUpperCase(), va), true);
  assert.equal(verifyIpaymuWebhookSignature(`${rawBody}&tampered=1`, sig, va), false);
  assert.equal(verifyIpaymuWebhookSignature(rawBody, 'invalid', va), false);
  assert.equal(verifyIpaymuWebhookSignature(rawBody, undefined, va), false);
});

test('getActivePaymentGateway switches cleanly between ipaymu and midtrans', () => {
  const prev = process.env.PAYMENT_GATEWAY;
  try {
    process.env.PAYMENT_GATEWAY = 'ipaymu';
    assert.equal(getActivePaymentGateway(), 'ipaymu');

    process.env.PAYMENT_GATEWAY = 'midtrans';
    assert.equal(getActivePaymentGateway(), 'midtrans');

    delete process.env.PAYMENT_GATEWAY;
    assert.equal(getActivePaymentGateway(), 'midtrans');

    process.env.PAYMENT_GATEWAY = 'IPAYMU';
    assert.equal(getActivePaymentGateway(), 'ipaymu');
  } finally {
    if (prev === undefined) {
      delete process.env.PAYMENT_GATEWAY;
    } else {
      process.env.PAYMENT_GATEWAY = prev;
    }
  }
});

test('resolveIpaymuNotifyUrl handles explicit override, public URL, and sandbox localhost fallback', () => {
  assert.equal(
    resolveIpaymuNotifyUrl({
      siteUrl: 'http://localhost:3000',
      explicitNotifyUrl: 'https://staging.example.com/api/orders/ipaymu-webhook',
      isProduction: false,
    }),
    'https://staging.example.com/api/orders/ipaymu-webhook'
  );
  assert.equal(
    resolveIpaymuNotifyUrl({
      siteUrl: 'https://babyshalls.com',
      isProduction: true,
    }),
    'https://babyshalls.com/api/orders/ipaymu-webhook'
  );
  assert.equal(
    resolveIpaymuNotifyUrl({
      siteUrl: 'http://localhost:3000',
      isProduction: false,
    }),
    'https://babyshalls.com/api/orders/ipaymu-webhook'
  );
  assert.equal(
    resolveIpaymuNotifyUrl({
      siteUrl: 'http://127.0.0.1:3005',
      isProduction: false,
    }),
    'https://babyshalls.com/api/orders/ipaymu-webhook'
  );
  assert.equal(
    resolveIpaymuNotifyUrl({
      siteUrl: 'http://localhost:3000',
      isProduction: true,
    }),
    'http://localhost:3000/api/orders/ipaymu-webhook'
  );
});

