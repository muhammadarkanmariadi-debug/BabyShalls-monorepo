import { Hono } from 'hono';
import {
  OrderStatus,
  Prisma,
  RefundChannel,
  RefundScope,
  ResolutionStatus,
  ResolutionType,
  Role,
} from '@/server/generated/prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import {
  supportsMidtransDirectRefund,
  verifyMidtransSignature,
} from '../lib/midtrans';
import {
  getIpaymuConfig,
  getIpaymuTransaction,
  parseIpaymuWebhookPayload,
  verifyIpaymuWebhookSignature,
} from '../lib/ipaymu';
import {
  cancelGatewayPayment,
  createGatewayPayment,
  getActivePaymentGateway,
} from '../lib/payment-gateway';
import {
  ACTIVE_RESOLUTION_STATUSES,
  CANCEL_REQUEST_SLA_HOURS,
  RETURN_REVIEW_SLA_HOURS,
  appendOrderStatusLog,
  calculateProRataRefund,
  canUserRequestCancel,
  canUserRequestRefund,
  customerCancelOrderSchema,
  customerCreateRefundSchema,
  customerReturnWaybillSchema,
  generateResolutionNumber,
  restoreOrderItemsStock,
  type ResolutionItemSnapshot,
} from '../lib/order-resolution';
import { createUserNotification } from '../lib/broadcast';
import { sendOrderReceiptEmail } from '../lib/mailer';
import { notifySellerPaidOrder } from '../lib/seller-notifications';
import { defaultIdempotencyStore } from '../lib/idempotency-store';
import { calculateCouponDiscount, resolveEffectiveUnitPrice } from '../lib/order-pricing';
import {
  resolveAuthoritativeShippingCost,
  ShippingResolutionError,
} from '../lib/shipping-calculator';
import { runWithIdempotency } from '../middleware/idempotency';
import { requireAuth, type AuthVariables } from '../middleware/auth';

const ordersRouter = new Hono<{ Variables: AuthVariables }>();

const ORDER_EXPIRY_MS = 24 * 60 * 60 * 1000;

export class OrderDomainError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
    this.name = 'OrderDomainError';
  }
}

function isPrismaUniqueError(err: unknown): err is { code: string; meta?: { target?: unknown } } {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: unknown }).code === 'P2002'
  );
}

function generateOrderNumber(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const bytes = crypto.getRandomValues(new Uint8Array(3));
  const hexPart = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
  return `BS-${datePart}-${hexPart}`;
}

/**
 * Atomically transitions an order to CANCELLED and restores product stock & coupon usage at most once.
 */
export async function cancelOrderAndRestoreInventory(
  tx: Prisma.TransactionClient,
  orderId: string,
  allowedStatuses: OrderStatus[] = [OrderStatus.PENDING_PAYMENT]
): Promise<boolean> {
  const updated = await tx.order.updateMany({
    where: {
      id: orderId,
      status: { in: allowedStatuses },
    },
    data: {
      status: OrderStatus.CANCELLED,
    },
  });

  if (updated.count !== 1) {
    return false;
  }

  const order = await tx.order.findUnique({
    where: { id: orderId },
    select: {
      couponCode: true,
      items: {
        orderBy: { productId: 'asc' },
        select: { productId: true, quantity: true },
      },
    },
  });

  if (!order) {
    return true;
  }

  for (const item of order.items) {
    await tx.product.update({
      where: { id: item.productId },
      data: { stock: { increment: item.quantity } },
    });
  }

  if (order.couponCode) {
    await tx.coupon.updateMany({
      where: {
        code: order.couponCode,
        usedCount: { gt: 0 },
      },
      data: { usedCount: { decrement: 1 } },
    });
  }

  return true;
}

const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().trim().min(1),
        quantity: z.coerce.number().int().min(1).max(999),
      })
    )
    .min(1, 'Your shopping bag cannot be empty.'),
  shippingAddress: z.object({
    recipientName: z.string().trim().min(2).max(100),
    phone: z
      .string()
      .trim()
      .regex(/^[+\d][\d\s-]{7,19}$/, 'Please provide a valid phone number (8-20 digits).'),
    email: z.string().trim().email().optional().or(z.literal('')),
    address: z.string().trim().min(5).max(500),
    city: z.string().trim().min(2).max(100),
    postalCode: z.string().trim().max(10).optional().default(''),
    destinationId: z.string().trim().max(100).optional(),
    isGift: z.boolean().optional(),
    giftNote: z.string().trim().max(500).optional(),
    orderNotes: z.string().trim().max(500).optional(),
  }),
  destinationId: z.string().trim().max(100).optional().nullable(),
  courierCode: z.string().trim().min(1).max(50),
  courierService: z.string().trim().min(1).max(100),
  shippingCost: z.coerce.number().min(0).optional(),
  couponCode: z.string().trim().max(50).optional().nullable(),
  isGift: z.boolean().optional(),
  giftNote: z.string().trim().max(500).optional(),
  orderNotes: z.string().trim().max(500).optional(),
});

function formatCreatedOrderResponse(order: {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  totalAmount: unknown;
  discountAmount: unknown;
  shippingCost: unknown;
  grandTotal: unknown;
  paymentGateway?: string | null;
  snapToken: string | null;
  paymentUrl?: string | null;
  createdAt: Date;
}, redirectUrl: string | null = null) {
  return {
    orderId: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    totalAmount: Number(order.totalAmount),
    discountAmount: Number(order.discountAmount),
    shippingCost: Number(order.shippingCost),
    grandTotal: Number(order.grandTotal),
    paymentGateway: order.paymentGateway ?? getActivePaymentGateway(),
    snapToken: order.snapToken,
    redirectUrl: redirectUrl ?? order.paymentUrl ?? null,
    paymentExpiresAt: new Date(order.createdAt.getTime() + ORDER_EXPIRY_MS).toISOString(),
  };
}

ordersRouter.post('/', requireAuth, async (c) => {
  const rawBody = await c.req.text();
  return runWithIdempotency(
    c,
    rawBody,
    async ({ idempotencyKey }) => {
      let jsonBody: unknown;
      try {
        jsonBody = JSON.parse(rawBody);
      } catch {
        return {
          status: 400,
          body: { success: false, error: 'Invalid JSON request payload.', code: 'VALIDATION_ERROR' },
        };
      }

      const parsed = createOrderSchema.safeParse(jsonBody);
      if (!parsed.success) {
        return {
          status: 400,
          body: {
            success: false,
            error: parsed.error.issues[0]?.message || 'Invalid order data.',
            code: 'VALIDATION_ERROR',
          },
        };
      }

      const authUser = c.get('user');
      const { items, shippingAddress, courierCode, courierService, couponCode } = parsed.data;

      // Merge duplicate productIds prior to DB lookup
      const requestedQtyMap = new Map<string, number>();
      for (const item of items) {
        requestedQtyMap.set(item.productId, (requestedQtyMap.get(item.productId) || 0) + item.quantity);
      }
      const uniqueRequestedIds = Array.from(requestedQtyMap.keys());

      const dbProducts = await prisma.product.findMany({
        where: {
          deletedAt: null,
          OR: [{ id: { in: uniqueRequestedIds } }, { slug: { in: uniqueRequestedIds } }],
        },
      });

      const canonicalItemsMap = new Map<
        string,
        {
          productId: string;
          name: string;
          sku: string | null;
          condition: string;
          prelovedGrade: string | null;
          price: number;
          originalPrice: number | null;
          weight: number;
          quantity: number;
        }
      >();

      for (const [reqId, qty] of requestedQtyMap.entries()) {
        const dbProd = dbProducts.find((p) => p.id === reqId || p.slug === reqId);
        if (!dbProd) {
          return {
            status: 400,
            body: {
              success: false,
              error: `Product "${reqId}" was not found in our catalog.`,
              code: 'PRODUCT_NOT_FOUND',
            },
          };
        }

        const existing = canonicalItemsMap.get(dbProd.id);
        const mergedQty = (existing?.quantity || 0) + qty;
        if (mergedQty > 999) {
          return {
            status: 400,
            body: {
              success: false,
              error: `Quantity for "${dbProd.name}" exceeds the maximum limit of 999 per order.`,
              code: 'VALIDATION_ERROR',
            },
          };
        }

        canonicalItemsMap.set(dbProd.id, {
          productId: dbProd.id,
          name: dbProd.name,
          sku: dbProd.sku ?? null,
          condition: dbProd.condition,
          prelovedGrade: dbProd.prelovedGrade ?? null,
          price: Number(dbProd.price),
          originalPrice: dbProd.originalPrice !== null ? Number(dbProd.originalPrice) : null,
          weight: Math.max(1, dbProd.weight || 300),
          quantity: mergedQty,
        });
      }

      const normalizedCouponCode = couponCode ? couponCode.trim().toUpperCase() : null;
      const hasPromoCode = Boolean(normalizedCouponCode);

      // Deterministic sort order by productId prevents lock-ordering deadlocks under concurrency
      const sortedItems = Array.from(canonicalItemsMap.values())
        .map((it) => ({
          ...it,
          effectivePrice: resolveEffectiveUnitPrice(
            { price: it.price, originalPrice: it.originalPrice },
            hasPromoCode
          ),
        }))
        .sort((a, b) => a.productId.localeCompare(b.productId));

      const totalAmount = sortedItems.reduce(
        (sum, item) => sum + item.effectivePrice * item.quantity,
        0
      );
      const totalWeightGrams = sortedItems.reduce(
        (sum, item) => sum + item.weight * item.quantity,
        0
      );

      const effectiveDestinationId =
        parsed.data.destinationId || shippingAddress.destinationId || null;

      let authoritativeShipping: {
        courierCode: string;
        courierService: string;
        shippingCost: number;
      };
      try {
        authoritativeShipping = await resolveAuthoritativeShippingCost({
          courierCode,
          courierService,
          destinationId: effectiveDestinationId,
          totalWeightGrams,
        });
      } catch (shipErr: unknown) {
        if (shipErr instanceof ShippingResolutionError) {
          return {
            status: shipErr.status,
            body: { success: false, error: shipErr.message, code: shipErr.code },
          };
        }
        throw shipErr;
      }

      const isGift = parsed.data.isGift ?? shippingAddress.isGift ?? false;
      const giftNote = (parsed.data.giftNote ?? shippingAddress.giftNote ?? '').trim();
      const orderNotes = (parsed.data.orderNotes ?? shippingAddress.orderNotes ?? '').trim();

      const shippingAddressSnapshot = {
        recipientName: shippingAddress.recipientName,
        phone: shippingAddress.phone,
        email: shippingAddress.email || undefined,
        address: shippingAddress.address,
        city: shippingAddress.city,
        postalCode: shippingAddress.postalCode || '',
        destinationId: effectiveDestinationId || undefined,
        isGift,
        giftNote: isGift && giftNote ? giftNote : undefined,
        orderNotes: orderNotes || undefined,
      };

      let txResult: {
        replayed: boolean;
        order: Awaited<ReturnType<typeof prisma.order.create>>;
        discountAmount: number;
        grandTotal: number;
      } | null = null;

      for (let attempt = 0; attempt < 3; attempt++) {
        const candidateOrderNumber = generateOrderNumber();
        try {
          txResult = await prisma.$transaction(async (tx) => {
            // 1. DB-level idempotency safety net (handles Redis OFF / multi-worker failover)
            if (idempotencyKey) {
              const existing = await tx.order.findUnique({
                where: {
                  userId_idempotencyKey: {
                    userId: authUser.id,
                    idempotencyKey,
                  },
                },
              });
              if (existing) {
                return {
                  replayed: true,
                  order: existing,
                  discountAmount: Number(existing.discountAmount),
                  grandTotal: Number(existing.grandTotal),
                };
              }
            }

            // 2. Atomic stock reservation in sorted productId order
            for (const item of sortedItems) {
              const reserved = await tx.product.updateMany({
                where: {
                  id: item.productId,
                  stock: { gte: item.quantity },
                },
                data: {
                  stock: { decrement: item.quantity },
                },
              });

              if (reserved.count === 0) {
                const latestProd = await tx.product.findUnique({
                  where: { id: item.productId },
                  select: { name: true, stock: true },
                });
                const avail = latestProd?.stock ?? 0;
                throw new OrderDomainError(
                  409,
                  'INSUFFICIENT_STOCK',
                  avail > 0
                    ? `Insufficient stock for "${item.name}". Only ${avail} left in stock.`
                    : `"${item.name}" is currently out of stock.`
                );
              }
            }

            // 3. Atomic coupon validation & quota reservation
            let discountAmount = 0;
            let appliedCode: string | null = null;

            if (normalizedCouponCode) {
              const coupon = await tx.coupon.findUnique({
                where: { code: normalizedCouponCode },
              });
              if (!coupon || !coupon.isActive || coupon.deletedAt) {
                throw new OrderDomainError(
                  400,
                  'VALIDATION_ERROR',
                  `Coupon code "${normalizedCouponCode}" is invalid or inactive.`
                );
              }
              if (coupon.expiresAt && coupon.expiresAt <= new Date()) {
                throw new OrderDomainError(
                  400,
                  'VALIDATION_ERROR',
                  `Coupon code "${normalizedCouponCode}" has expired.`
                );
              }

              const minOrder = Number(coupon.minOrder);
              if (totalAmount < minOrder) {
                throw new OrderDomainError(
                  400,
                  'VALIDATION_ERROR',
                  `Minimum subtotal for coupon "${normalizedCouponCode}" is IDR ${minOrder.toLocaleString('en-US')}.`
                );
              }

              if (coupon.maxUsage !== null) {
                const reservedCoupon = await tx.coupon.updateMany({
                  where: {
                    id: coupon.id,
                    isActive: true,
                    usedCount: { lt: coupon.maxUsage },
                  },
                  data: { usedCount: { increment: 1 } },
                });
                if (reservedCoupon.count === 0) {
                  throw new OrderDomainError(
                    409,
                    'COUPON_EXHAUSTED',
                    `Coupon "${normalizedCouponCode}" has reached its maximum usage limit.`
                  );
                }
              } else {
                await tx.coupon.update({
                  where: { id: coupon.id },
                  data: { usedCount: { increment: 1 } },
                });
              }

              const val = Number(coupon.discountValue);
              const maxDiscount = coupon.maxDiscount !== null ? Number(coupon.maxDiscount) : null;

              discountAmount = calculateCouponDiscount({
                discountType: coupon.discountType,
                discountValue: val,
                maxDiscount,
                subtotal: totalAmount,
                shippingCost: authoritativeShipping.shippingCost,
              });
              appliedCode = coupon.code;
            }

            const grandTotal = Math.max(
              0,
              totalAmount + authoritativeShipping.shippingCost - discountAmount
            );
            const isFreeOrder = grandTotal === 0;

            const created = await tx.order.create({
              data: {
                orderNumber: candidateOrderNumber,
                userId: authUser.id,
                idempotencyKey,
                totalAmount,
                discountAmount,
                couponCode: appliedCode,
                shippingCost: authoritativeShipping.shippingCost,
                grandTotal,
                status: isFreeOrder ? OrderStatus.PAID : OrderStatus.PENDING_PAYMENT,
                paidAt: isFreeOrder ? new Date() : null,
                paymentMethod: isFreeOrder ? 'FREE_COUPON' : null,
                courierCode: authoritativeShipping.courierCode,
                courierService: authoritativeShipping.courierService,
                shippingAddress: shippingAddressSnapshot,
                items: {
                  create: sortedItems.map((it) => ({
                    productId: it.productId,
                    price: it.effectivePrice,
                    quantity: it.quantity,
                  })),
                },
              },
            });

            // 4. Record initial OrderStatusLog entry & clear synced DB cart items
            await appendOrderStatusLog(tx, {
              orderId: created.id,
              toStatus: created.status,
              actorRole: authUser.role === Role.ADMIN ? 'ADMIN' : 'USER',
              actorId: authUser.id,
              note: isFreeOrder
                ? 'Order created and marked paid (free/fully discounted).'
                : 'Order created at checkout.',
            });

            await tx.cartItem.deleteMany({
              where: { userId: authUser.id },
            });

            return {
              replayed: false,
              order: created,
              discountAmount,
              grandTotal,
            };
          });
          break;
        } catch (txErr: unknown) {
          if (txErr instanceof OrderDomainError) {
            return {
              status: txErr.status,
              body: { success: false, error: txErr.message, code: txErr.code },
            };
          }

          if (isPrismaUniqueError(txErr)) {
            if (idempotencyKey) {
              const existing = await prisma.order.findUnique({
                where: {
                  userId_idempotencyKey: {
                    userId: authUser.id,
                    idempotencyKey,
                  },
                },
              });
              if (existing) {
                txResult = {
                  replayed: true,
                  order: existing,
                  discountAmount: Number(existing.discountAmount),
                  grandTotal: Number(existing.grandTotal),
                };
                break;
              }
            }
            if (attempt < 2) {
              continue;
            }
          }

          throw txErr;
        }
      }

      if (!txResult) {
        return {
          status: 500,
          body: { success: false, error: 'Failed to create order after retries.' },
        };
      }

      const { replayed, order: createdOrder, discountAmount, grandTotal } = txResult;

      if (replayed) {
        return {
          status: 201,
          replayed: true,
          body: {
            success: true,
            data: formatCreatedOrderResponse(createdOrder, null),
          },
        };
      }

      const resolvedEmail = authUser.email;
      const activeGateway = getActivePaymentGateway();
      let paymentGateway: string | null = createdOrder.paymentGateway ?? activeGateway;
      let snapToken: string | null = createdOrder.snapToken;
      let redirectUrl: string | null = createdOrder.paymentUrl ?? null;

      if (grandTotal > 0) {
        try {
          const payRes = await createGatewayPayment({
            referenceId: createdOrder.orderNumber,
            grandTotal,
            items: sortedItems.map((it) => ({
              id: it.productId,
              name: it.name,
              price: it.effectivePrice,
              quantity: it.quantity,
            })),
            shippingCost: authoritativeShipping.shippingCost,
            shippingLabel: `${authoritativeShipping.courierCode.toUpperCase()} (${authoritativeShipping.courierService})`,
            discountAmount,
            discountLabel: `Promo ${createdOrder.couponCode || 'Discount'}`,
            customer: {
              name: shippingAddress.recipientName,
              email: resolvedEmail.endsWith('@guest.babyshalls.local') ? undefined : resolvedEmail,
              phone: shippingAddress.phone,
            },
          });
          paymentGateway = payRes.gateway;
          snapToken = payRes.token;
          redirectUrl = payRes.redirectUrl;
          await prisma.order.update({
            where: { id: createdOrder.id },
            data: {
              paymentGateway: payRes.gateway,
              snapToken: payRes.token,
              paymentUrl: payRes.redirectUrl,
            },
          });
        } catch (payErr: unknown) {
          console.warn(`⚠️ Payment creation (${activeGateway}) failed during order checkout:`, payErr);
        }
      }

      const customerEmail = resolvedEmail.endsWith('@guest.babyshalls.local')
        ? undefined
        : resolvedEmail;
      if (customerEmail && (grandTotal === 0 || !snapToken)) {
        await sendOrderReceiptEmail({
          to: customerEmail,
          customerName: shippingAddress.recipientName,
          orderNumber: createdOrder.orderNumber,
          statusLabel: grandTotal === 0 ? 'Payment Confirmed' : 'Awaiting Payment',
          items: sortedItems.map((it) => ({
            name: it.name,
            quantity: it.quantity,
            price: it.effectivePrice,
          })),
          subtotal: totalAmount,
          discountAmount,
          couponCode: createdOrder.couponCode ?? null,
          shippingCost: authoritativeShipping.shippingCost,
          totalAmount: grandTotal,
          shippingCourier: authoritativeShipping.courierCode,
          shippingService: authoritativeShipping.courierService,
          paymentMethod:
            grandTotal === 0
              ? 'Free / Fully Discounted'
              : paymentGateway === 'ipaymu'
                ? 'iPaymu Payment Gateway'
                : 'Midtrans Payment Gateway',
          orderDate: createdOrder.createdAt,
          shippingAddress: `${shippingAddress.address}, ${shippingAddress.city} ${shippingAddress.postalCode || ''}`.trim(),
        });
      }

      if (grandTotal === 0) {
        void notifySellerPaidOrder({
          orderNumber: createdOrder.orderNumber,
          customerName: shippingAddress.recipientName,
          customerEmail: customerEmail ?? null,
          customerPhone: shippingAddress.phone,
          shippingAddress: `${shippingAddress.address}, ${shippingAddress.city} ${shippingAddress.postalCode || ''}`.trim(),
          shippingCourier: authoritativeShipping.courierCode,
          shippingService: authoritativeShipping.courierService,
          paymentMethod: 'Free / Fully Discounted',
          paidAt: createdOrder.paidAt ?? createdOrder.createdAt,
          subtotal: totalAmount,
          discountAmount,
          couponCode: createdOrder.couponCode ?? null,
          shippingCost: authoritativeShipping.shippingCost,
          totalAmount: grandTotal,
          isGift,
          giftNote: isGift && giftNote ? giftNote : null,
          orderNotes: orderNotes || null,
          items: sortedItems.map((it) => ({
            name: it.name,
            sku: it.sku,
            condition: it.condition,
            prelovedGrade: it.prelovedGrade,
            quantity: it.quantity,
            price: it.effectivePrice,
          })),
        }).catch(() => null);
      }

      return {
        status: 201,
        body: {
          success: true,
          data: formatCreatedOrderResponse(
            { ...createdOrder, paymentGateway, snapToken, paymentUrl: redirectUrl },
            redirectUrl
          ),
        },
      };
    },
    { required: true, inFlightTtlSeconds: 60, ttlSeconds: 86400 }
  );
});

ordersRouter.get('/:orderNumber', requireAuth, async (c) => {
  try {
    const orderNumber = c.req.param('orderNumber');
    const user = c.get('user');

    const order = await prisma.order.findFirst({
      where: {
        OR: [{ orderNumber }, { id: orderNumber }],
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                sku: true,
                condition: true,
                prelovedGrade: true,
                images: true,
              },
            },
          },
        },
        resolutions: {
          orderBy: { createdAt: 'desc' },
        },
        statusLogs: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!order) {
      return c.json({ success: false, error: 'Order not found.', code: 'NOT_FOUND' }, 404);
    }

    if (order.userId !== user.id && user.role !== Role.ADMIN) {
      return c.json(
        {
          success: false,
          error: 'You do not have permission to view this order.',
          code: 'FORBIDDEN',
        },
        403
      );
    }

    return c.json({
      success: true,
      data: {
        ...order,
        totalAmount: Number(order.totalAmount),
        discountAmount: Number(order.discountAmount),
        shippingCost: Number(order.shippingCost),
        grandTotal: Number(order.grandTotal),
        paymentExpiresAt: new Date(order.createdAt.getTime() + ORDER_EXPIRY_MS).toISOString(),
        items: order.items.map((it) => ({
          ...it,
          price: Number(it.price),
        })),
        resolutions: order.resolutions.map((res) => ({
          ...res,
          requestedAmount: Number(res.requestedAmount),
          approvedAmount:
            res.approvedAmount !== null && res.approvedAmount !== undefined
              ? Number(res.approvedAmount)
              : null,
        })),
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load order details.';
    return c.json({ success: false, error: message }, 500);
  }
});

ordersRouter.post('/:orderNumber/snap-token', requireAuth, async (c) => {
  const orderNumber = c.req.param('orderNumber');
  const user = c.get('user');
  const lockKey = `snap:lock:${orderNumber}`;

  const acquired = await defaultIdempotencyStore.acquire(lockKey, `${user.id}:${orderNumber}`, 30);
  if (!acquired.acquired) {
    return c.json(
      {
        success: false,
        error: 'Payment token generation is already in progress. Please wait a moment.',
        code: 'PAYMENT_IN_PROGRESS',
      },
      409
    );
  }

  try {
    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: { user: { select: { email: true, name: true } } },
    });

    if (!order || (order.userId !== user.id && user.role !== Role.ADMIN)) {
      return c.json({ success: false, error: 'Order not found.' }, 404);
    }

    if (order.status !== OrderStatus.PENDING_PAYMENT) {
      return c.json(
        { success: false, error: 'Order has already been paid or cancelled.' },
        400
      );
    }

    if (Date.now() - order.createdAt.getTime() > ORDER_EXPIRY_MS) {
      await prisma.$transaction((tx) =>
        cancelOrderAndRestoreInventory(tx, order.id, [OrderStatus.PENDING_PAYMENT])
      );
      return c.json(
        {
          success: false,
          error: 'Order payment window (24 hours) has expired and the order has been cancelled.',
          code: 'ORDER_EXPIRED',
        },
        410
      );
    }

    const activeGateway = getActivePaymentGateway();

    if (order.paymentGateway === 'ipaymu' && order.paymentUrl) {
      return c.json({
        success: true,
        data: {
          orderNumber: order.orderNumber,
          paymentGateway: 'ipaymu',
          snapToken: order.snapToken || '',
          redirectUrl: order.paymentUrl,
        },
      });
    }

    if (order.paymentGateway !== 'ipaymu' && order.snapToken && activeGateway === 'midtrans') {
      return c.json({
        success: true,
        data: {
          orderNumber: order.orderNumber,
          paymentGateway: 'midtrans',
          snapToken: order.snapToken,
          redirectUrl: order.paymentUrl || '',
        },
      });
    }

    const addr = (order.shippingAddress || {}) as Record<string, string>;
    const payRes = await createGatewayPayment({
      referenceId: order.orderNumber,
      grandTotal: Number(order.grandTotal),
      items: [],
      customer: {
        name: addr.recipientName || order.user.name,
        email: order.user.email.endsWith('@guest.babyshalls.local') ? undefined : order.user.email,
        phone: addr.phone || '081384086083',
      },
      forceGateway: activeGateway,
    });

    await prisma.order.update({
      where: { id: order.id },
      data: {
        paymentGateway: payRes.gateway,
        snapToken: payRes.token,
        paymentUrl: payRes.redirectUrl,
      },
    });

    return c.json({
      success: true,
      data: {
        orderNumber: order.orderNumber,
        paymentGateway: payRes.gateway,
        snapToken: payRes.token,
        redirectUrl: payRes.redirectUrl,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create payment session.';
    return c.json({ success: false, error: message }, 500);
  } finally {
    await defaultIdempotencyStore.release(lockKey);
  }
});

ordersRouter.post('/:orderNumber/cancel', requireAuth, async (c) => {
  const rawBody = await c.req.text();
  return runWithIdempotency(
    c,
    rawBody,
    async () => {
      let jsonBody: unknown = {};
      if (rawBody.trim()) {
        try {
          jsonBody = JSON.parse(rawBody);
        } catch {
          return {
            status: 400,
            body: { success: false, error: 'Invalid JSON request payload.' },
          };
        }
      }

      const parsed = customerCancelOrderSchema.safeParse(jsonBody);
      if (!parsed.success) {
        return {
          status: 400,
          body: {
            success: false,
            error: parsed.error.issues[0]?.message || 'Invalid cancellation request.',
          },
        };
      }

      const authUser = c.get('user');
      const orderNumber = c.req.param('orderNumber');
      const order = await prisma.order.findFirst({
        where: { OR: [{ orderNumber }, { id: orderNumber }] },
        include: {
          items: { include: { product: { select: { name: true } } } },
          resolutions: { where: { status: { in: ACTIVE_RESOLUTION_STATUSES } }, take: 1 },
        },
      });

      if (!order || (order.userId !== authUser.id && authUser.role !== Role.ADMIN)) {
        return { status: 404, body: { success: false, error: 'Order not found.' } };
      }

      if (order.resolutions.length > 0) {
        return {
          status: 409,
          body: {
            success: false,
            error: 'An active cancellation or refund request already exists for this order.',
          },
        };
      }

      const cancelMode = canUserRequestCancel(order.status, order.waybillNumber);
      if (cancelMode === 'NONE') {
        return {
          status: 400,
          body: {
            success: false,
            error: 'This order can no longer be cancelled directly.',
          },
        };
      }

      const now = new Date();
      const { reasonCode, reasonNote, bankRefundInfo } = parsed.data;
      const itemsSnapshot: ResolutionItemSnapshot[] = order.items.map((it) => ({
        orderItemId: it.id,
        productId: it.productId,
        productName: it.product.name,
        quantity: it.quantity,
        unitPrice: Number(it.price),
        proratedDiscount: 0,
        refundableAmount: Number(it.price) * it.quantity,
        restock: true,
      }));

      if (cancelMode === 'INSTANT') {
        const resolution = await prisma.$transaction(async (tx) => {
          const cancelled = await cancelOrderAndRestoreInventory(tx, order.id, [
            OrderStatus.PENDING_PAYMENT,
          ]);
          if (!cancelled) {
            throw new OrderDomainError(
              409,
              'STATE_CHANGED',
              'Order status changed before cancellation could complete.'
            );
          }

          await tx.order.update({
            where: { id: order.id },
            data: { cancelledAt: now, cancelReason: reasonCode },
          });

          const createdRes = await tx.orderResolution.create({
            data: {
              resolutionNumber: generateResolutionNumber(),
              orderId: order.id,
              userId: order.userId,
              type: ResolutionType.INSTANT_CANCEL,
              status: ResolutionStatus.REFUNDED,
              refundScope: RefundScope.FULL,
              reasonCode,
              reasonNote: reasonNote?.trim() || null,
              itemsJson: itemsSnapshot as unknown as Prisma.InputJsonValue,
              requestedAmount: 0,
              approvedAmount: 0,
              refundShipping: false,
              refundChannel: RefundChannel.FREE_ORDER_NO_REFUND,
              resolvedAt: now,
            },
          });

          await appendOrderStatusLog(tx, {
            orderId: order.id,
            fromStatus: OrderStatus.PENDING_PAYMENT,
            toStatus: OrderStatus.CANCELLED,
            actorRole: 'USER',
            actorId: authUser.id,
            note: `Instant cancel by customer (${reasonCode}).`,
          });

          return createdRes;
        });

        if (order.snapToken) {
          void cancelGatewayPayment(order.orderNumber, order.paymentGateway);
        }

        void createUserNotification({
          userId: order.userId,
          category: 'ORDER',
          title: `Order ${order.orderNumber} Cancelled`,
          message: 'Your unpaid order was cancelled and reserved stock has been released.',
          ctaLabel: 'View Order',
          ctaUrl: `/account/orders/${encodeURIComponent(order.orderNumber)}`,
        }).catch(() => null);

        return {
          status: 200,
          body: {
            success: true,
            data: {
              ...resolution,
              requestedAmount: Number(resolution.requestedAmount),
              approvedAmount: Number(resolution.approvedAmount ?? 0),
            },
            message: 'Order cancelled immediately.',
          },
        };
      }

      // Paid / Processing without waybill -> Cancel Request for Admin Review (48h SLA)
      const grandTotal = Number(order.grandTotal);
      const isFree = grandTotal <= 0;
      const refundChannel = isFree
        ? RefundChannel.FREE_ORDER_NO_REFUND
        : order.paymentGateway !== 'ipaymu' && supportsMidtransDirectRefund(order.paymentMethod)
          ? RefundChannel.MIDTRANS_DIRECT
          : RefundChannel.MANUAL_BANK_TRANSFER;
      const slaDeadlineAt = new Date(now.getTime() + CANCEL_REQUEST_SLA_HOURS * 60 * 60 * 1000);

      const resolution = await prisma.$transaction(async (tx) => {
        await tx.order.update({
          where: { id: order.id },
          data: {
            previousStatus: order.status,
            status: OrderStatus.CANCEL_REQUESTED,
            cancelReason: reasonCode,
          },
        });

        const createdRes = await tx.orderResolution.create({
          data: {
            resolutionNumber: generateResolutionNumber(),
            orderId: order.id,
            userId: order.userId,
            type: ResolutionType.CANCEL_REQUEST,
            status: ResolutionStatus.PENDING_REVIEW,
            refundScope: RefundScope.FULL,
            reasonCode,
            reasonNote: reasonNote?.trim() || null,
            itemsJson: itemsSnapshot as unknown as Prisma.InputJsonValue,
            requestedAmount: grandTotal,
            refundShipping: true,
            refundChannel,
            bankRefundInfo: bankRefundInfo
              ? (bankRefundInfo as unknown as Prisma.InputJsonValue)
              : undefined,
            slaDeadlineAt,
          },
        });

        await appendOrderStatusLog(tx, {
          orderId: order.id,
          fromStatus: order.status,
          toStatus: OrderStatus.CANCEL_REQUESTED,
          actorRole: 'USER',
          actorId: authUser.id,
          note: `Cancellation requested (${reasonCode}).`,
        });

        return createdRes;
      });

      void createUserNotification({
        userId: order.userId,
        category: 'ORDER',
        title: `Cancellation Request Submitted (${order.orderNumber})`,
        message: 'Our Malang boutique team will review your cancellation request within 48 hours.',
        ctaLabel: 'View Order',
        ctaUrl: `/account/orders/${encodeURIComponent(order.orderNumber)}`,
      }).catch(() => null);

      return {
        status: 201,
        body: {
          success: true,
          data: {
            ...resolution,
            requestedAmount: Number(resolution.requestedAmount),
            approvedAmount: null,
          },
          message: 'Cancellation request submitted for review.',
        },
      };
    },
    { required: true, inFlightTtlSeconds: 60, ttlSeconds: 86400 }
  );
});

ordersRouter.post('/:orderNumber/refund-requests', requireAuth, async (c) => {
  const rawBody = await c.req.text();
  return runWithIdempotency(
    c,
    rawBody,
    async () => {
      let jsonBody: unknown;
      try {
        jsonBody = JSON.parse(rawBody);
      } catch {
        return { status: 400, body: { success: false, error: 'Invalid JSON request payload.' } };
      }

      const parsed = customerCreateRefundSchema.safeParse(jsonBody);
      if (!parsed.success) {
        return {
          status: 400,
          body: {
            success: false,
            error: parsed.error.issues[0]?.message || 'Invalid refund request payload.',
          },
        };
      }

      const authUser = c.get('user');
      const orderNumber = c.req.param('orderNumber');
      const order = await prisma.order.findFirst({
        where: { OR: [{ orderNumber }, { id: orderNumber }] },
        include: {
          items: { include: { product: { select: { name: true } } } },
          resolutions: true,
        },
      });

      if (!order || (order.userId !== authUser.id && authUser.role !== Role.ADMIN)) {
        return { status: 404, body: { success: false, error: 'Order not found.' } };
      }

      const hasActive = order.resolutions.some((r) => ACTIVE_RESOLUTION_STATUSES.includes(r.status));
      if (!canUserRequestRefund(order, hasActive)) {
        return {
          status: 400,
          body: {
            success: false,
            error:
              'Refund requests are only available while shipped or within the 3-day Buyer Guarantee window after completion.',
          },
        };
      }

      const alreadyRefunded = order.resolutions
        .filter((r) => r.status === ResolutionStatus.REFUNDED)
        .reduce((sum, r) => sum + Number(r.approvedAmount ?? r.requestedAmount), 0);

      const calc = calculateProRataRefund({
        orderItems: order.items.map((it) => ({
          id: it.id,
          productId: it.productId,
          productName: it.product.name,
          price: Number(it.price),
          quantity: it.quantity,
        })),
        requestedItems: parsed.data.items,
        totalAmount: Number(order.totalAmount),
        discountAmount: Number(order.discountAmount),
        shippingCost: Number(order.shippingCost),
        grandTotal: Number(order.grandTotal),
        alreadyRefundedAmount: alreadyRefunded,
        includeShipping: parsed.data.includeShipping,
      });

      if (calc.itemsSnapshot.length === 0) {
        return {
          status: 400,
          body: { success: false, error: 'Selected items were not found in this order.' },
        };
      }

      const now = new Date();
      const slaDeadlineAt = new Date(now.getTime() + RETURN_REVIEW_SLA_HOURS * 60 * 60 * 1000);
      const refundChannel =
        calc.requestedAmount <= 0
          ? RefundChannel.FREE_ORDER_NO_REFUND
          : order.paymentGateway !== 'ipaymu' && supportsMidtransDirectRefund(order.paymentMethod)
            ? RefundChannel.MIDTRANS_DIRECT
            : RefundChannel.MANUAL_BANK_TRANSFER;

      const resolution = await prisma.$transaction(async (tx) => {
        await tx.order.update({
          where: { id: order.id },
          data: {
            previousStatus: order.status,
            status: OrderStatus.RETURN_REQUESTED,
          },
        });

        const createdRes = await tx.orderResolution.create({
          data: {
            resolutionNumber: generateResolutionNumber(),
            orderId: order.id,
            userId: order.userId,
            type: parsed.data.type as ResolutionType,
            status: ResolutionStatus.PENDING_REVIEW,
            refundScope: calc.refundScope,
            reasonCode: parsed.data.reasonCode,
            reasonNote: parsed.data.reasonNote.trim(),
            evidenceUrls: parsed.data.evidenceUrls as unknown as Prisma.InputJsonValue,
            itemsJson: calc.itemsSnapshot as unknown as Prisma.InputJsonValue,
            requestedAmount: calc.requestedAmount,
            refundShipping: parsed.data.includeShipping,
            refundChannel,
            bankRefundInfo: parsed.data.bankRefundInfo
              ? (parsed.data.bankRefundInfo as unknown as Prisma.InputJsonValue)
              : undefined,
            slaDeadlineAt,
          },
        });

        await appendOrderStatusLog(tx, {
          orderId: order.id,
          fromStatus: order.status,
          toStatus: OrderStatus.RETURN_REQUESTED,
          actorRole: 'USER',
          actorId: authUser.id,
          note: `Return/refund requested (${parsed.data.reasonCode}).`,
        });

        return createdRes;
      });

      void createUserNotification({
        userId: order.userId,
        category: 'ORDER',
        title: `Refund Request ${resolution.resolutionNumber} Submitted`,
        message: `We have received your request for order ${order.orderNumber} and will review it within 72 hours.`,
        ctaLabel: 'View Order',
        ctaUrl: `/account/orders/${encodeURIComponent(order.orderNumber)}`,
      }).catch(() => null);

      return {
        status: 201,
        body: {
          success: true,
          data: {
            ...resolution,
            requestedAmount: Number(resolution.requestedAmount),
            approvedAmount: null,
          },
          message: 'Return/refund request submitted for review.',
        },
      };
    },
    { required: true, inFlightTtlSeconds: 60, ttlSeconds: 86400 }
  );
});

ordersRouter.patch('/:orderNumber/refund-requests/:id/return-waybill', requireAuth, async (c) => {
  try {
    const authUser = c.get('user');
    const orderNumber = c.req.param('orderNumber');
    const id = c.req.param('id');
    const body = await c.req.json();
    const parsed = customerReturnWaybillSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Invalid return waybill.' },
        400
      );
    }

    const resolution = await prisma.orderResolution.findUnique({
      where: { id },
      include: { order: true },
    });
    if (
      !resolution ||
      (resolution.order.orderNumber !== orderNumber && resolution.order.id !== orderNumber) ||
      (resolution.userId !== authUser.id && authUser.role !== Role.ADMIN)
    ) {
      return c.json({ success: false, error: 'Return request not found.' }, 404);
    }

    if (resolution.status !== ResolutionStatus.APPROVED_AWAITING_RETURN) {
      return c.json(
        { success: false, error: 'Return waybill can only be submitted after return approval.' },
        409
      );
    }

    const now = new Date();
    const updated = await prisma.$transaction(async (tx) => {
      const res = await tx.orderResolution.update({
        where: { id },
        data: {
          returnCourier: parsed.data.returnCourier.trim(),
          returnWaybill: parsed.data.returnWaybill.trim().toUpperCase(),
          returnShippedAt: now,
          status: ResolutionStatus.RETURN_SHIPPED,
        },
      });
      await appendOrderStatusLog(tx, {
        orderId: resolution.orderId,
        fromStatus: resolution.order.status,
        toStatus: resolution.order.status,
        actorRole: 'USER',
        actorId: authUser.id,
        note: `Return package shipped via ${parsed.data.returnCourier.trim()} (${parsed.data.returnWaybill.trim().toUpperCase()}).`,
      });
      return res;
    });

    return c.json({
      success: true,
      data: {
        ...updated,
        requestedAmount: Number(updated.requestedAmount),
        approvedAmount: updated.approvedAmount ? Number(updated.approvedAmount) : null,
      },
      message: 'Return waybill submitted.',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to submit return waybill.';
    return c.json({ success: false, error: message }, 500);
  }
});

ordersRouter.post('/:orderNumber/confirm-delivery', requireAuth, async (c) => {
  try {
    const authUser = c.get('user');
    const orderNumber = c.req.param('orderNumber');
    const order = await prisma.order.findFirst({
      where: { OR: [{ orderNumber }, { id: orderNumber }] },
    });

    if (!order || (order.userId !== authUser.id && authUser.role !== Role.ADMIN)) {
      return c.json({ success: false, error: 'Order not found.' }, 404);
    }
    if (order.status !== OrderStatus.SHIPPED) {
      return c.json(
        { success: false, error: 'Only shipped orders can be confirmed as received.' },
        400
      );
    }

    const now = new Date();
    const updated = await prisma.$transaction(async (tx) => {
      const ord = await tx.order.update({
        where: { id: order.id },
        data: {
          status: OrderStatus.COMPLETED,
          deliveredAt: order.deliveredAt ?? now,
          completedAt: now,
        },
      });
      await appendOrderStatusLog(tx, {
        orderId: order.id,
        fromStatus: OrderStatus.SHIPPED,
        toStatus: OrderStatus.COMPLETED,
        actorRole: 'USER',
        actorId: authUser.id,
        note: 'Customer confirmed package receipt.',
      });
      return ord;
    });

    void createUserNotification({
      userId: order.userId,
      category: 'ORDER',
      title: `Order ${order.orderNumber} Completed`,
      message: 'Thank you for confirming delivery! We hope your little one enjoys our curated picks.',
      ctaLabel: 'View Order',
      ctaUrl: `/account/orders/${encodeURIComponent(order.orderNumber)}`,
    }).catch(() => null);

    return c.json({ success: true, data: updated, message: 'Order marked as completed.' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to confirm order receipt.';
    return c.json({ success: false, error: message }, 500);
  }
});

ordersRouter.post('/ipaymu-webhook', async (c) => {
  try {
    const rawBody = await c.req.text();
    const contentType = c.req.header('content-type') || '';
    const parsed = parseIpaymuWebhookPayload(contentType, rawBody);

    if (!parsed.referenceId) {
      return c.json(
        { success: false, error: 'Incomplete iPaymu webhook payload (missing reference_id).' },
        400
      );
    }

    const config = getIpaymuConfig();
    const signatureHeader = c.req.header('x-signature') || c.req.header('signature');
    let effectiveStatus = parsed.status;
    let effectiveStatusCode = parsed.statusCode;
    let effectiveReferenceId = parsed.referenceId;
    let effectiveAmount = parsed.total ?? parsed.paidOff;
    let effectiveVia = parsed.via;
    let effectiveChannel = parsed.channel;

    if (config.isConfigured) {
      const sigValid = signatureHeader
        ? verifyIpaymuWebhookSignature(rawBody, signatureHeader, config.va)
        : false;

      if (parsed.trxId) {
        try {
          const lookup = await getIpaymuTransaction(parsed.trxId);
          if (lookup.Status !== 200 || !lookup.Data) {
            return c.json(
              { success: false, error: 'Unable to verify iPaymu transaction status.' },
              403
            );
          }
          const txRef = lookup.Data.ReferenceId ? String(lookup.Data.ReferenceId).trim() : '';
          if (txRef && txRef !== parsed.referenceId) {
            return c.json(
              { success: false, error: 'iPaymu transaction reference mismatch.' },
              403
            );
          }
          effectiveReferenceId = txRef || parsed.referenceId;
          if (typeof lookup.Data.Status === 'number') {
            effectiveStatusCode = lookup.Data.Status;
          }
          const desc = String(lookup.Data.PaidStatus || lookup.Data.StatusDesc || '')
            .trim()
            .toLowerCase();
          if (desc) effectiveStatus = desc;
          const lookupSub = lookup.Data.SubTotal ?? lookup.Data.Amount;
          const numAmount = lookupSub !== undefined ? Number(lookupSub) : NaN;
          if (Number.isFinite(numAmount) && numAmount > 0) {
            effectiveAmount = numAmount;
          }
          if (lookup.Data.Via) effectiveVia = String(lookup.Data.Via).trim();
          if (lookup.Data.Channel || lookup.Data.PaymentChannel) {
            effectiveChannel = String(lookup.Data.Channel || lookup.Data.PaymentChannel).trim();
          }
        } catch (verifyErr) {
          console.warn('⚠️ iPaymu server-to-server verification failed:', verifyErr);
          if (!sigValid) {
            return c.json(
              { success: false, error: 'Invalid iPaymu webhook signature or transaction check.' },
              403
            );
          }
        }
      } else if (!sigValid) {
        return c.json(
          { success: false, error: 'Invalid iPaymu webhook signature.' },
          403
        );
      }
    }

    const isPaid =
      effectiveStatusCode === 1 ||
      effectiveStatus === 'berhasil' ||
      effectiveStatus === 'paid' ||
      effectiveStatus === 'success';
    const isCancelledOrExpired =
      effectiveStatusCode === -2 ||
      effectiveStatus === 'expired' ||
      effectiveStatus === 'cancel' ||
      effectiveStatus === 'cancelled' ||
      effectiveStatus === 'gagal' ||
      effectiveStatus === 'failed';

    const paymentMethodLabel =
      effectiveVia && effectiveChannel
        ? `iPaymu (${effectiveVia.toUpperCase()} - ${effectiveChannel.toUpperCase()})`
        : effectiveVia
          ? `iPaymu (${effectiveVia.toUpperCase()})`
          : 'iPaymu';

    let paidOrderNumberForEmail: string | null = null;
    let amountMismatch = false;

    await prisma.$transaction(async (tx) => {
      if (effectiveReferenceId.startsWith('BS-EVT-PAY-')) {
        const evtReg = await tx.eventRegistration.findFirst({
          where: { midtransOrderId: effectiveReferenceId },
        });
        if (!evtReg) return;

        if (isPaid) {
          await tx.eventRegistration.updateMany({
            where: {
              id: evtReg.id,
              status: 'PENDING_PAYMENT',
            },
            data: { paymentStatus: 'PAID', status: 'CONFIRMED', paymentGateway: 'ipaymu' },
          });
        } else if (isCancelledOrExpired) {
          const cancelledEvt = await tx.eventRegistration.updateMany({
            where: {
              id: evtReg.id,
              status: 'PENDING_PAYMENT',
            },
            data: { paymentStatus: 'FAILED', status: 'CANCELLED', paymentGateway: 'ipaymu' },
          });
          if (cancelledEvt.count === 1) {
            await tx.event.update({
              where: { id: evtReg.eventId },
              data: { quota: { increment: evtReg.ticketQuantity } },
            });
          }
        }
        return;
      }

      const order = await tx.order.findUnique({
        where: { orderNumber: effectiveReferenceId },
        select: {
          id: true,
          userId: true,
          orderNumber: true,
          status: true,
          grandTotal: true,
          paymentMethod: true,
          paidAt: true,
        },
      });
      if (!order) return;

      if (effectiveAmount !== null && effectiveAmount !== undefined) {
        const expectedTotal = Math.round(Number(order.grandTotal));
        if (Math.round(effectiveAmount) < expectedTotal) {
          console.warn(
            `⚠️ iPaymu webhook amount mismatch for ${order.orderNumber}: webhook=${effectiveAmount}, order=${expectedTotal}`
          );
          amountMismatch = true;
          return;
        }
      }

      if (isPaid) {
        if (order.status === OrderStatus.CANCELLED) {
          console.error(
            `[CRITICAL] LATE_PAYMENT_ON_CANCELLED_ORDER: order=${order.orderNumber}, gateway=ipaymu, status=${effectiveStatus}`
          );
          const existingAuto = await tx.orderResolution.findFirst({
            where: { orderId: order.id, status: ResolutionStatus.AUTO_REFUND_NEEDED },
          });
          if (!existingAuto) {
            await tx.orderResolution.create({
              data: {
                resolutionNumber: generateResolutionNumber(),
                orderId: order.id,
                userId: order.userId,
                type: ResolutionType.REFUND_ONLY,
                status: ResolutionStatus.AUTO_REFUND_NEEDED,
                refundScope: RefundScope.FULL,
                reasonCode: 'LATE_PAYMENT_AFTER_CANCEL',
                reasonNote: `Customer payment (${paymentMethodLabel}) settled after order was cancelled.`,
                itemsJson: [] as unknown as Prisma.InputJsonValue,
                requestedAmount: order.grandTotal,
                refundShipping: true,
                refundChannel: RefundChannel.MANUAL_BANK_TRANSFER,
              },
            });
            void createUserNotification({
              userId: order.userId,
              category: 'ORDER',
              title: `Refund Queued for ${order.orderNumber}`,
              message:
                'Your payment arrived after this order was cancelled. Our Malang team has opened an automatic refund case.',
              ctaLabel: 'View Order',
              ctaUrl: `/account/orders/${encodeURIComponent(order.orderNumber)}`,
            }).catch(() => null);
          }
          return;
        }

        const updated = await tx.order.updateMany({
          where: { id: order.id, status: OrderStatus.PENDING_PAYMENT },
          data: {
            status: OrderStatus.PAID,
            paymentGateway: 'ipaymu',
            paymentMethod: paymentMethodLabel,
            paidAt: order.paidAt ?? new Date(),
          },
        });

        if (updated.count === 1) {
          paidOrderNumberForEmail = order.orderNumber;
          await appendOrderStatusLog(tx, {
            orderId: order.id,
            fromStatus: OrderStatus.PENDING_PAYMENT,
            toStatus: OrderStatus.PAID,
            actorRole: 'WEBHOOK',
            note: `Payment settled via ${paymentMethodLabel}.`,
          });
        }
      } else if (isCancelledOrExpired) {
        const cancelled = await cancelOrderAndRestoreInventory(tx, order.id, [
          OrderStatus.PENDING_PAYMENT,
        ]);
        if (cancelled) {
          await tx.order.update({
            where: { id: order.id },
            data: {
              cancelledAt: new Date(),
              cancelReason: `IPAYMU_${(effectiveStatus || 'EXPIRED').toUpperCase()}`,
            },
          });
          await appendOrderStatusLog(tx, {
            orderId: order.id,
            fromStatus: OrderStatus.PENDING_PAYMENT,
            toStatus: OrderStatus.CANCELLED,
            actorRole: 'WEBHOOK',
            note: `iPaymu status: ${effectiveStatus || effectiveStatusCode}.`,
          });
        }
      }
    });

    if (amountMismatch) {
      return c.json(
        {
          success: false,
          error: 'Webhook amount does not match order total.',
          code: 'AMOUNT_MISMATCH',
        },
        400
      );
    }

    if (paidOrderNumberForEmail) {
      const paidOrder = await prisma.order.findUnique({
        where: { orderNumber: paidOrderNumberForEmail },
        include: {
          user: { select: { email: true, name: true, phone: true } },
          items: {
            include: {
              product: { select: { name: true, sku: true, condition: true, prelovedGrade: true } },
            },
          },
        },
      });
      if (paidOrder) {
        const addr = (paidOrder.shippingAddress || {}) as Record<string, unknown>;
        const recipientName = String(addr.recipientName || paidOrder.user.name);
        const formattedAddress = [addr.address, addr.city, addr.postalCode]
          .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
          .join(', ');
        const safeEmail =
          paidOrder.user?.email && !paidOrder.user.email.endsWith('@guest.babyshalls.local')
            ? paidOrder.user.email
            : null;

        void createUserNotification({
          userId: paidOrder.userId,
          category: 'ORDER',
          title: `Payment Confirmed for ${paidOrder.orderNumber}`,
          message: 'We have received your payment and are preparing your curated order in Malang.',
          ctaLabel: 'View Order',
          ctaUrl: `/account/orders/${encodeURIComponent(paidOrder.orderNumber)}`,
        }).catch(() => null);

        if (safeEmail) {
          await sendOrderReceiptEmail({
            to: safeEmail,
            customerName: recipientName,
            orderNumber: paidOrder.orderNumber,
            statusLabel: 'Payment Confirmed',
            items: paidOrder.items.map((it) => ({
              name: it.product.name,
              quantity: it.quantity,
              price: Number(it.price),
            })),
            subtotal: Number(paidOrder.totalAmount),
            discountAmount: Number(paidOrder.discountAmount),
            couponCode: paidOrder.couponCode,
            shippingCost: Number(paidOrder.shippingCost),
            totalAmount: Number(paidOrder.grandTotal),
            shippingCourier: paidOrder.courierCode,
            shippingService: paidOrder.courierService,
            paymentMethod: paidOrder.paymentMethod || 'iPaymu Payment Gateway',
            orderDate: paidOrder.paidAt || paidOrder.createdAt,
            shippingAddress: formattedAddress,
          });
        }

        void notifySellerPaidOrder({
          orderNumber: paidOrder.orderNumber,
          customerName: recipientName,
          customerEmail: safeEmail,
          customerPhone:
            (typeof addr.phone === 'string' && addr.phone) || paidOrder.user.phone || null,
          shippingAddress: formattedAddress || 'Malang Boutique Pickup',
          shippingCourier: paidOrder.courierCode,
          shippingService: paidOrder.courierService,
          paymentMethod: paidOrder.paymentMethod || 'iPaymu Payment Gateway',
          paidAt: paidOrder.paidAt || paidOrder.createdAt,
          subtotal: Number(paidOrder.totalAmount),
          discountAmount: Number(paidOrder.discountAmount),
          couponCode: paidOrder.couponCode,
          shippingCost: Number(paidOrder.shippingCost),
          totalAmount: Number(paidOrder.grandTotal),
          isGift: Boolean(addr.isGift),
          giftNote: typeof addr.giftNote === 'string' ? addr.giftNote : null,
          orderNotes: typeof addr.orderNotes === 'string' ? addr.orderNotes : null,
          items: paidOrder.items.map((it) => ({
            name: it.product.name,
            sku: it.product.sku,
            condition: it.product.condition,
            prelovedGrade: it.product.prelovedGrade,
            quantity: it.quantity,
            price: Number(it.price),
          })),
        }).catch(() => null);
      }
    }

    return c.json({ success: true, message: 'OK' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to process iPaymu webhook.';
    return c.json({ success: false, error: message }, 500);
  }
});

ordersRouter.post('/midtrans-webhook', async (c) => {
  try {
    const body = (await c.req.json()) as Record<string, string | undefined>;
    const {
      order_id: orderId,
      status_code: statusCode,
      gross_amount: grossAmount,
      signature_key: signatureKey,
      transaction_status: transactionStatus,
      fraud_status: fraudStatus,
      payment_type: paymentType,
    } = body;

    if (!orderId || !transactionStatus) {
      return c.json(
        { success: false, error: 'Incomplete Midtrans webhook payload.' },
        400
      );
    }

    const serverKey = process.env.MIDTRANS_SERVER_KEY || '';
    const isRealKey =
      Boolean(serverKey) && !serverKey.includes('xxxx') && !serverKey.includes('sample');

    if (isRealKey) {
      if (!signatureKey || !statusCode || !grossAmount) {
        return c.json(
          { success: false, error: 'Missing Midtrans signature fields.' },
          403
        );
      }
      const validSig = await verifyMidtransSignature({
        orderId,
        statusCode,
        grossAmount,
        signatureKey,
      });
      if (!validSig) {
        return c.json(
          { success: false, error: 'Invalid Midtrans signature key.' },
          403
        );
      }
    }

    const isPaid =
      (transactionStatus === 'capture' && (fraudStatus === 'accept' || !fraudStatus)) ||
      transactionStatus === 'settlement';
    const isCancelledOrExpired =
      transactionStatus === 'cancel' ||
      transactionStatus === 'expire' ||
      transactionStatus === 'deny';

    let paidOrderNumberForEmail: string | null = null;
    let amountMismatch = false;

    await prisma.$transaction(async (tx) => {
      if (orderId.startsWith('BS-EVT-PAY-')) {
        const evtReg = await tx.eventRegistration.findFirst({
          where: { midtransOrderId: orderId },
        });
        if (!evtReg) return;

        if (isPaid) {
          await tx.eventRegistration.updateMany({
            where: {
              id: evtReg.id,
              status: 'PENDING_PAYMENT',
            },
            data: { paymentStatus: 'PAID', status: 'CONFIRMED' },
          });
        } else if (isCancelledOrExpired) {
          const cancelledEvt = await tx.eventRegistration.updateMany({
            where: {
              id: evtReg.id,
              status: 'PENDING_PAYMENT',
            },
            data: { paymentStatus: 'FAILED', status: 'CANCELLED' },
          });
          if (cancelledEvt.count === 1) {
            await tx.event.update({
              where: { id: evtReg.eventId },
              data: { quota: { increment: evtReg.ticketQuantity } },
            });
          }
        }
        return;
      }

      const order = await tx.order.findUnique({
        where: { orderNumber: orderId },
        select: {
          id: true,
          userId: true,
          orderNumber: true,
          status: true,
          grandTotal: true,
          paymentMethod: true,
          paidAt: true,
        },
      });
      if (!order) return;

      if (grossAmount !== undefined) {
        const parsedGross = Number(grossAmount);
        if (
          !Number.isFinite(parsedGross) ||
          Math.round(parsedGross) !== Math.round(Number(order.grandTotal))
        ) {
          console.warn(
            `⚠️ Midtrans webhook amount mismatch for ${order.orderNumber}: webhook=${grossAmount}, order=${String(order.grandTotal)}`
          );
          amountMismatch = true;
          return;
        }
      }

      if (transactionStatus === 'refund' || transactionStatus === 'partial_refund') {
        const processingRes = await tx.orderResolution.findFirst({
          where: { orderId: order.id, status: ResolutionStatus.REFUND_PROCESSING },
          orderBy: { createdAt: 'desc' },
        });
        if (processingRes) {
          await tx.orderResolution.update({
            where: { id: processingRes.id },
            data: { status: ResolutionStatus.REFUNDED, resolvedAt: new Date() },
          });
          await tx.order.update({
            where: { id: order.id },
            data: { status: OrderStatus.REFUNDED },
          });
          await appendOrderStatusLog(tx, {
            orderId: order.id,
            fromStatus: order.status,
            toStatus: OrderStatus.REFUNDED,
            actorRole: 'WEBHOOK',
            note: `Midtrans ${transactionStatus} confirmed.`,
          });
        }
        return;
      }

      if (isPaid) {
        if (order.status === OrderStatus.CANCELLED) {
          console.error(
            `[CRITICAL] LATE_PAYMENT_ON_CANCELLED_ORDER: order=${order.orderNumber}, status=${transactionStatus}, gross=${grossAmount || ''}`
          );
          const existingAuto = await tx.orderResolution.findFirst({
            where: { orderId: order.id, status: ResolutionStatus.AUTO_REFUND_NEEDED },
          });
          if (!existingAuto) {
            await tx.orderResolution.create({
              data: {
                resolutionNumber: generateResolutionNumber(),
                orderId: order.id,
                userId: order.userId,
                type: ResolutionType.REFUND_ONLY,
                status: ResolutionStatus.AUTO_REFUND_NEEDED,
                refundScope: RefundScope.FULL,
                reasonCode: 'LATE_PAYMENT_AFTER_CANCEL',
                reasonNote: `Customer payment (${paymentType || 'Midtrans'}) settled after order was cancelled.`,
                itemsJson: [] as unknown as Prisma.InputJsonValue,
                requestedAmount: order.grandTotal,
                refundShipping: true,
                refundChannel: supportsMidtransDirectRefund(paymentType)
                  ? RefundChannel.MIDTRANS_DIRECT
                  : RefundChannel.MANUAL_BANK_TRANSFER,
              },
            });
            void createUserNotification({
              userId: order.userId,
              category: 'ORDER',
              title: `Refund Queued for ${order.orderNumber}`,
              message:
                'Your payment arrived after this order was cancelled. Our Malang team has opened an automatic refund case.',
              ctaLabel: 'View Order',
              ctaUrl: `/account/orders/${encodeURIComponent(order.orderNumber)}`,
            }).catch(() => null);
          }
          return;
        }

        const updated = await tx.order.updateMany({
          where: { id: order.id, status: OrderStatus.PENDING_PAYMENT },
          data: {
            status: OrderStatus.PAID,
            paymentMethod: paymentType || order.paymentMethod,
            paidAt: order.paidAt ?? new Date(),
          },
        });

        if (updated.count === 1) {
          paidOrderNumberForEmail = order.orderNumber;
          await appendOrderStatusLog(tx, {
            orderId: order.id,
            fromStatus: OrderStatus.PENDING_PAYMENT,
            toStatus: OrderStatus.PAID,
            actorRole: 'WEBHOOK',
            note: `Payment settled via ${paymentType || 'Midtrans'}.`,
          });
        }
      } else if (isCancelledOrExpired) {
        const cancelled = await cancelOrderAndRestoreInventory(tx, order.id, [
          OrderStatus.PENDING_PAYMENT,
        ]);
        if (cancelled) {
          await tx.order.update({
            where: { id: order.id },
            data: { cancelledAt: new Date(), cancelReason: `MIDTRANS_${transactionStatus.toUpperCase()}` },
          });
          await appendOrderStatusLog(tx, {
            orderId: order.id,
            fromStatus: OrderStatus.PENDING_PAYMENT,
            toStatus: OrderStatus.CANCELLED,
            actorRole: 'WEBHOOK',
            note: `Midtrans status: ${transactionStatus}.`,
          });
        }
      }
    });

    if (amountMismatch) {
      return c.json(
        {
          success: false,
          error: 'Webhook gross amount does not match order total.',
          code: 'AMOUNT_MISMATCH',
        },
        400
      );
    }

    if (paidOrderNumberForEmail) {
      const paidOrder = await prisma.order.findUnique({
        where: { orderNumber: paidOrderNumberForEmail },
        include: {
          user: { select: { email: true, name: true, phone: true } },
          items: {
            include: {
              product: { select: { name: true, sku: true, condition: true, prelovedGrade: true } },
            },
          },
        },
      });
      if (paidOrder) {
        const addr = (paidOrder.shippingAddress || {}) as Record<string, unknown>;
        const recipientName = String(addr.recipientName || paidOrder.user.name);
        const formattedAddress = [addr.address, addr.city, addr.postalCode]
          .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
          .join(', ');
        const safeEmail =
          paidOrder.user?.email && !paidOrder.user.email.endsWith('@guest.babyshalls.local')
            ? paidOrder.user.email
            : null;

        void createUserNotification({
          userId: paidOrder.userId,
          category: 'ORDER',
          title: `Payment Confirmed for ${paidOrder.orderNumber}`,
          message: 'We have received your payment and are preparing your curated order in Malang.',
          ctaLabel: 'View Order',
          ctaUrl: `/account/orders/${encodeURIComponent(paidOrder.orderNumber)}`,
        }).catch(() => null);

        if (safeEmail) {
          await sendOrderReceiptEmail({
            to: safeEmail,
            customerName: recipientName,
            orderNumber: paidOrder.orderNumber,
            statusLabel: 'Payment Confirmed',
            items: paidOrder.items.map((it) => ({
              name: it.product.name,
              quantity: it.quantity,
              price: Number(it.price),
            })),
            subtotal: Number(paidOrder.totalAmount),
            discountAmount: Number(paidOrder.discountAmount),
            couponCode: paidOrder.couponCode,
            shippingCost: Number(paidOrder.shippingCost),
            totalAmount: Number(paidOrder.grandTotal),
            shippingCourier: paidOrder.courierCode,
            shippingService: paidOrder.courierService,
            paymentMethod: paidOrder.paymentMethod || 'Midtrans Payment Gateway',
            orderDate: paidOrder.paidAt || paidOrder.createdAt,
            shippingAddress: formattedAddress,
          });
        }

        void notifySellerPaidOrder({
          orderNumber: paidOrder.orderNumber,
          customerName: recipientName,
          customerEmail: safeEmail,
          customerPhone:
            (typeof addr.phone === 'string' && addr.phone) || paidOrder.user.phone || null,
          shippingAddress: formattedAddress || 'Malang Boutique Pickup',
          shippingCourier: paidOrder.courierCode,
          shippingService: paidOrder.courierService,
          paymentMethod: paidOrder.paymentMethod || 'Midtrans Payment Gateway',
          paidAt: paidOrder.paidAt || paidOrder.createdAt,
          subtotal: Number(paidOrder.totalAmount),
          discountAmount: Number(paidOrder.discountAmount),
          couponCode: paidOrder.couponCode,
          shippingCost: Number(paidOrder.shippingCost),
          totalAmount: Number(paidOrder.grandTotal),
          isGift: Boolean(addr.isGift),
          giftNote: typeof addr.giftNote === 'string' ? addr.giftNote : null,
          orderNotes: typeof addr.orderNotes === 'string' ? addr.orderNotes : null,
          items: paidOrder.items.map((it) => ({
            name: it.product.name,
            sku: it.product.sku,
            condition: it.product.condition,
            prelovedGrade: it.product.prelovedGrade,
            quantity: it.quantity,
            price: Number(it.price),
          })),
        }).catch(() => null);
      }
    }

    return c.json({ success: true, message: 'OK' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to process Midtrans webhook.';
    return c.json({ success: false, error: message }, 500);
  }
});

/**
 * Cron helper endpoint: auto-cancel PENDING_PAYMENT orders older than 24 hours and restore inventory.
 */
ordersRouter.post('/cron-cleanup', async (c) => {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (process.env.NODE_ENV === 'production' && !cronSecret) {
    return c.json({ success: false, error: 'CRON_SECRET is not configured.' }, 503);
  }
  if (cronSecret && c.req.header('x-cron-secret') !== cronSecret) {
    return c.json({ success: false, error: 'Unauthorized' }, 401);
  }

  const cutoff = new Date(Date.now() - ORDER_EXPIRY_MS);
  const expiredOrders = await prisma.order.findMany({
    where: {
      status: OrderStatus.PENDING_PAYMENT,
      createdAt: { lt: cutoff },
    },
    select: { id: true },
    take: 100,
  });

  let cancelledCount = 0;
  for (const ord of expiredOrders) {
    const cancelled = await prisma.$transaction(async (tx) => {
      const ok = await cancelOrderAndRestoreInventory(tx, ord.id, [OrderStatus.PENDING_PAYMENT]);
      if (ok) {
        await tx.order.update({
          where: { id: ord.id },
          data: { cancelledAt: new Date(), cancelReason: 'PAYMENT_WINDOW_EXPIRED' },
        });
        await appendOrderStatusLog(tx, {
          orderId: ord.id,
          fromStatus: OrderStatus.PENDING_PAYMENT,
          toStatus: OrderStatus.CANCELLED,
          actorRole: 'SYSTEM',
          note: 'Auto-cancelled after 24-hour payment window expired.',
        });
      }
      return ok;
    });
    if (cancelled) cancelledCount += 1;
  }

  // 48h SLA Auto-Approve for PAID Cancel Requests
  const now = new Date();
  const overdueCancelRequests = await prisma.orderResolution.findMany({
    where: {
      type: ResolutionType.CANCEL_REQUEST,
      status: ResolutionStatus.PENDING_REVIEW,
      slaDeadlineAt: { lt: now },
      order: { previousStatus: OrderStatus.PAID },
    },
    include: { order: true },
    take: 50,
  });

  let autoApprovedCancelCount = 0;
  for (const reqItem of overdueCancelRequests) {
    await prisma.$transaction(async (tx) => {
      const items = Array.isArray(reqItem.itemsJson)
        ? (reqItem.itemsJson as unknown as ResolutionItemSnapshot[])
        : [];
      await restoreOrderItemsStock(tx, items);
      if (reqItem.order.couponCode) {
        await tx.coupon.updateMany({
          where: { code: reqItem.order.couponCode, usedCount: { gt: 0 } },
          data: { usedCount: { decrement: 1 } },
        });
      }

      const isFree = Number(reqItem.order.grandTotal) <= 0;
      await tx.orderResolution.update({
        where: { id: reqItem.id },
        data: {
          status: isFree ? ResolutionStatus.REFUNDED : ResolutionStatus.RETURN_RECEIVED,
          approvedAmount: reqItem.requestedAmount,
          adminNotes: 'Auto-approved after 48-hour SLA window elapsed.',
          ...(isFree ? { resolvedAt: now } : {}),
        },
      });
      await tx.order.update({
        where: { id: reqItem.orderId },
        data: {
          status: isFree ? OrderStatus.REFUNDED : OrderStatus.REFUND_PENDING,
          cancelledAt: now,
        },
      });
      await appendOrderStatusLog(tx, {
        orderId: reqItem.orderId,
        fromStatus: reqItem.order.status,
        toStatus: isFree ? OrderStatus.REFUNDED : OrderStatus.REFUND_PENDING,
        actorRole: 'SYSTEM',
        note: `Cancel request ${reqItem.resolutionNumber} auto-approved after 48h SLA.`,
      });
    });

    void createUserNotification({
      userId: reqItem.userId,
      category: 'ORDER',
      title: `Cancel Request Auto-Approved (${reqItem.order.orderNumber})`,
      message: 'Your cancellation request has been approved automatically and queued for refund.',
      ctaLabel: 'View Order',
      ctaUrl: `/account/orders/${encodeURIComponent(reqItem.order.orderNumber)}`,
    }).catch(() => null);

    autoApprovedCancelCount += 1;
  }

  return c.json({ success: true, cancelledCount, autoApprovedCancelCount });
});

export default ordersRouter;
