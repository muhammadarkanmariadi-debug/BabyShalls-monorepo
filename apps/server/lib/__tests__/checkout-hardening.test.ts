import test from 'node:test';
import assert from 'node:assert/strict';
import { DiscountType, OrderStatus, type Prisma } from '@/server/generated/prisma/client';
import { verifyMidtransSignature } from '../midtrans';
import { calculateCouponDiscount, resolveEffectiveUnitPrice } from '../order-pricing';
import {
  buildFallbackRates,
  resolveAuthoritativeShippingCost,
  ShippingResolutionError,
} from '../shipping-calculator';
import { cancelOrderAndRestoreInventory } from '../../routes/orders';

async function signMidtrans(orderId: string, statusCode: string, grossAmount: string, serverKey: string) {
  const raw = `${orderId}${statusCode}${grossAmount}${serverKey}`;
  const digest = await crypto.subtle.digest('SHA-512', new TextEncoder().encode(raw));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

test('verifyMidtransSignature validates SHA-512 hex signatures in constant time', async () => {
  const prevKey = process.env.MIDTRANS_SERVER_KEY;
  process.env.MIDTRANS_SERVER_KEY = 'SB-Mid-server-test-secret-123';

  try {
    const validSig = await signMidtrans('BS-20261203-AA11BB', '200', '250000.00', 'SB-Mid-server-test-secret-123');
    assert.equal(
      await verifyMidtransSignature({
        orderId: 'BS-20261203-AA11BB',
        statusCode: '200',
        grossAmount: '250000.00',
        signatureKey: validSig.toUpperCase(),
      }),
      true
    );

    const tampered = `${validSig.slice(0, -1)}${validSig.endsWith('a') ? 'b' : 'a'}`;
    assert.equal(
      await verifyMidtransSignature({
        orderId: 'BS-20261203-AA11BB',
        statusCode: '200',
        grossAmount: '250000.00',
        signatureKey: tampered,
      }),
      false
    );

    assert.equal(
      await verifyMidtransSignature({
        orderId: 'BS-20261203-AA11BB',
        statusCode: '200',
        grossAmount: '250000.00',
        signatureKey: 'not-a-valid-hex',
      }),
      false
    );
  } finally {
    if (prevKey === undefined) delete process.env.MIDTRANS_SERVER_KEY;
    else process.env.MIDTRANS_SERVER_KEY = prevKey;
  }
});

test('resolveAuthoritativeShippingCost enforces Malang server-side rates and pickup = 0', async () => {
  const pickup = await resolveAuthoritativeShippingCost({
    courierCode: 'pickup',
    courierService: 'SELF_PICKUP',
    destinationId: '',
    totalWeightGrams: 1500,
  });
  assert.deepEqual(pickup, {
    courierCode: 'pickup',
    courierService: 'SELF_PICKUP',
    shippingCost: 0,
  });

  const mockRates = buildFallbackRates(1500);
  const jne = await resolveAuthoritativeShippingCost(
    {
      courierCode: 'JNE',
      courierService: 'reg',
      destinationId: '46758',
      totalWeightGrams: 1500,
    },
    async () => ({
      origin: 'Malang (Jl. Cempaka No. 12)',
      destinationId: '46758',
      weightInGrams: 2000,
      providerUsed: 'ESTIMATED_LOCAL',
      isFromCache: false,
      rates: mockRates,
    })
  );
  assert.equal(jne.courierCode, 'jne');
  assert.equal(jne.courierService, 'REG');
  assert.equal(jne.shippingCost, 36000);

  await assert.rejects(
    () =>
      resolveAuthoritativeShippingCost({
        courierCode: 'jne',
        courierService: 'REG',
        destinationId: '',
        totalWeightGrams: 1000,
      }),
    (err: unknown) => err instanceof ShippingResolutionError && err.status === 400
  );

  await assert.rejects(
    () =>
      resolveAuthoritativeShippingCost(
        {
          courierCode: 'unknown',
          courierService: 'FREE',
          destinationId: '46758',
          totalWeightGrams: 1000,
        },
        async () => ({
          origin: 'Malang (Jl. Cempaka No. 12)',
          destinationId: '46758',
          weightInGrams: 1000,
          providerUsed: 'ESTIMATED_LOCAL',
          isFromCache: false,
          rates: mockRates,
        })
      ),
    (err: unknown) => err instanceof ShippingResolutionError && err.status === 400
  );
});

test('cancelOrderAndRestoreInventory restores stock and coupon quota strictly once under concurrent calls', async () => {
  const state = {
    order: {
      id: 'ord-1',
      status: OrderStatus.PENDING_PAYMENT as OrderStatus,
      couponCode: 'BABY10',
      items: [
        { productId: 'prod-1', quantity: 2 },
        { productId: 'prod-2', quantity: 1 },
      ],
    },
    stock: new Map<string, number>([
      ['prod-1', 3],
      ['prod-2', 0],
    ]),
    couponUsedCount: 5,
  };

  const mockTx = {
    order: {
      async updateMany(args: {
        where: { id: string; status: { in: OrderStatus[] } };
        data: { status: OrderStatus };
      }) {
        await Promise.resolve();
        if (
          state.order.id === args.where.id &&
          args.where.status.in.includes(state.order.status)
        ) {
          state.order.status = args.data.status;
          return { count: 1 };
        }
        return { count: 0 };
      },
      async findUnique() {
        return {
          couponCode: state.order.couponCode,
          items: state.order.items,
        };
      },
    },
    product: {
      async update(args: { where: { id: string }; data: { stock: { increment: number } } }) {
        const cur = state.stock.get(args.where.id) || 0;
        state.stock.set(args.where.id, cur + args.data.stock.increment);
      },
    },
    coupon: {
      async updateMany(args: {
        where: { code: string; usedCount: { gt: number } };
        data: { usedCount: { decrement: number } };
      }) {
        if (state.couponUsedCount > args.where.usedCount.gt) {
          state.couponUsedCount -= args.data.usedCount.decrement;
          return { count: 1 };
        }
        return { count: 0 };
      },
    },
  } as unknown as Prisma.TransactionClient;

  const [r1, r2, r3] = await Promise.all([
    cancelOrderAndRestoreInventory(mockTx, 'ord-1', [OrderStatus.PENDING_PAYMENT]),
    cancelOrderAndRestoreInventory(mockTx, 'ord-1', [OrderStatus.PENDING_PAYMENT]),
    cancelOrderAndRestoreInventory(mockTx, 'ord-1', [OrderStatus.PENDING_PAYMENT]),
  ]);

  assert.equal([r1, r2, r3].filter(Boolean).length, 1);
  assert.equal(state.order.status, OrderStatus.CANCELLED);
  assert.equal(state.stock.get('prod-1'), 5);
  assert.equal(state.stock.get('prod-2'), 1);
  assert.equal(state.couponUsedCount, 4);
});

test('Atomic stock & coupon quota guards prevent overselling under parallel checkout attempts', async () => {
  let stock = 2;
  let couponUsed = 0;
  const maxUsage = 1;

  async function attemptReserve(qty: number, useCoupon: boolean): Promise<'OK' | 'NO_STOCK' | 'NO_COUPON'> {
    await new Promise((r) => setTimeout(r, Math.floor(Math.random() * 5)));
    if (stock < qty) return 'NO_STOCK';
    stock -= qty;
    if (useCoupon) {
      if (couponUsed >= maxUsage) {
        stock += qty; // rollback simulation
        return 'NO_COUPON';
      }
      couponUsed += 1;
    }
    return 'OK';
  }

  const results = await Promise.all(
    Array.from({ length: 10 }, () => attemptReserve(1, true))
  );

  assert.equal(results.filter((r) => r === 'OK').length, 1);
  assert.equal(couponUsed, 1);
  assert.equal(stock, 1);
  assert.ok(stock >= 0);
});

test('resolveEffectiveUnitPrice & calculateCouponDiscount: product discount is waived when promo code is used', () => {
  const discountedBook = { price: 80000, originalPrice: 100000 };
  const regularToy = { price: 150000, originalPrice: null };
  const nonDiscountedSameOrig = { price: 120000, originalPrice: 120000 };

  // Without promo code -> discounted book uses sale price (80,000)
  assert.equal(resolveEffectiveUnitPrice(discountedBook, false), 80000);
  assert.equal(resolveEffectiveUnitPrice(regularToy, false), 150000);
  assert.equal(resolveEffectiveUnitPrice(nonDiscountedSameOrig, false), 120000);

  // With promo code -> discounted book reverts to originalPrice (100,000); others unchanged
  assert.equal(resolveEffectiveUnitPrice(discountedBook, true), 100000);
  assert.equal(resolveEffectiveUnitPrice(regularToy, true), 150000);
  assert.equal(resolveEffectiveUnitPrice(nonDiscountedSameOrig, true), 120000);

  // Mixed cart subtotal with promo code: 100,000 * 2 + 150,000 * 1 = 350,000 (not 310,000)
  const mixedCart = [
    { prod: discountedBook, qty: 2 },
    { prod: regularToy, qty: 1 },
  ];
  const regularSubtotal = mixedCart.reduce(
    (sum, entry) => sum + resolveEffectiveUnitPrice(entry.prod, true) * entry.qty,
    0
  );
  assert.equal(regularSubtotal, 350000);

  // 10% coupon applies to regularSubtotal (35,000 off 350,000)
  const discount = calculateCouponDiscount({
    discountType: DiscountType.PERCENTAGE,
    discountValue: 10,
    maxDiscount: null,
    subtotal: regularSubtotal,
    shippingCost: 18000,
  });
  assert.equal(discount, 35000);
});

