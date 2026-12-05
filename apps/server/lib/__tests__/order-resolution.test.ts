import test from 'node:test';
import assert from 'node:assert/strict';
import { OrderStatus, RefundScope } from '../../generated/prisma/client';
import { supportsMidtransDirectRefund } from '../midtrans';
import {
  calculateProRataRefund,
  canUserRequestCancel,
  canUserRequestRefund,
  customerCancelOrderSchema,
  customerCreateRefundSchema,
  isWithinRefundWindow,
} from '../order-resolution';

test('canUserRequestCancel allows instant cancel only on PENDING_PAYMENT and request on PAID/PROCESSING without waybill', () => {
  assert.equal(canUserRequestCancel(OrderStatus.PENDING_PAYMENT, null), 'INSTANT');
  assert.equal(canUserRequestCancel(OrderStatus.PAID, null), 'REQUEST');
  assert.equal(canUserRequestCancel(OrderStatus.PROCESSING, null), 'REQUEST');
  assert.equal(canUserRequestCancel(OrderStatus.PROCESSING, 'JNE123456'), 'NONE');
  assert.equal(canUserRequestCancel(OrderStatus.SHIPPED, 'JNE123456'), 'NONE');
});

test('isWithinRefundWindow and canUserRequestRefund enforce 3-day Buyer Guarantee window', () => {
  const now = new Date('2026-12-05T12:00:00.000Z');
  const twoDaysAgo = new Date('2026-12-03T13:00:00.000Z');
  const fourDaysAgo = new Date('2026-12-01T11:00:00.000Z');

  assert.equal(isWithinRefundWindow({ completedAt: twoDaysAgo, now, windowDays: 3 }), true);
  assert.equal(isWithinRefundWindow({ completedAt: fourDaysAgo, now, windowDays: 3 }), false);

  assert.equal(
    canUserRequestRefund({ status: OrderStatus.SHIPPED }, false, now),
    true
  );
  assert.equal(
    canUserRequestRefund({ status: OrderStatus.COMPLETED, completedAt: twoDaysAgo }, false, now),
    true
  );
  assert.equal(
    canUserRequestRefund({ status: OrderStatus.COMPLETED, completedAt: twoDaysAgo }, true, now),
    false
  );
  assert.equal(
    canUserRequestRefund({ status: OrderStatus.COMPLETED, completedAt: fourDaysAgo }, false, now),
    false
  );
});

test('calculateProRataRefund distributes voucher discount proportionally and caps at grandTotal', () => {
  const orderItems = [
    { id: 'oi-1', productId: 'p-1', productName: 'Board Book', price: 100000, quantity: 1 },
    { id: 'oi-2', productId: 'p-2', productName: 'Wooden Toy', price: 100000, quantity: 1 },
  ];

  // Partial refund of 1 item (100k out of 200k subtotal, 50k coupon discount -> 25k prorated discount -> 75k refund)
  const partial = calculateProRataRefund({
    orderItems,
    requestedItems: [{ orderItemId: 'oi-1', quantity: 1 }],
    totalAmount: 200000,
    discountAmount: 50000,
    shippingCost: 20000,
    grandTotal: 170000,
    includeShipping: false,
  });

  assert.equal(partial.refundScope, RefundScope.PARTIAL);
  assert.equal(partial.requestedAmount, 75000);
  assert.equal(partial.itemsSnapshot[0]?.proratedDiscount, 25000);

  // Full refund including shipping capped at grandTotal (170k)
  const full = calculateProRataRefund({
    orderItems,
    requestedItems: [
      { orderItemId: 'oi-1', quantity: 1 },
      { orderItemId: 'oi-2', quantity: 1 },
    ],
    totalAmount: 200000,
    discountAmount: 50000,
    shippingCost: 20000,
    grandTotal: 170000,
    includeShipping: true,
  });

  assert.equal(full.refundScope, RefundScope.FULL);
  assert.equal(full.requestedAmount, 170000);
});

test('supportsMidtransDirectRefund and resolution Zod schemas validate safely', () => {
  assert.equal(supportsMidtransDirectRefund('gopay'), true);
  assert.equal(supportsMidtransDirectRefund('credit_card'), true);
  assert.equal(supportsMidtransDirectRefund('qris'), true);
  assert.equal(supportsMidtransDirectRefund('bank_transfer'), false);
  assert.equal(supportsMidtransDirectRefund('bca_va'), false);

  assert.equal(
    customerCancelOrderSchema.safeParse({
      reasonCode: 'Changed my mind',
      bankRefundInfo: {
        bankName: 'BCA',
        accountNumber: '1234567890',
        accountHolder: 'Bunda Ani',
      },
    }).success,
    true
  );

  assert.equal(
    customerCreateRefundSchema.safeParse({
      type: 'RETURN_AND_REFUND',
      reasonCode: 'Damaged item',
      reasonNote: 'Book cover arrived torn at corner.',
      items: [{ orderItemId: 'oi-1', quantity: 1 }],
      evidenceUrls: ['javascript:alert(1)'],
    }).success,
    false
  );
});

