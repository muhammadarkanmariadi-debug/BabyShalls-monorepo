import { Hono } from 'hono';
import {
  OrderStatus,
  Prisma,
  RefundChannel,
  ResolutionStatus,
  ResolutionType,
} from '@/server/generated/prisma/client';
import { formatZodFieldErrors } from '../lib/admin-validation';
import { createUserNotification } from '../lib/broadcast';
import {
  refundMidtransTransaction,
  supportsMidtransDirectRefund,
} from '../lib/midtrans';
import {
  MALANG_RETURN_ADDRESS,
  type ResolutionItemSnapshot,
  adminConfirmReturnSchema,
  adminExecuteRefundSchema,
  adminReviewResolutionSchema,
  appendOrderStatusLog,
  restoreOrderItemsStock,
} from '../lib/order-resolution';
import { prisma } from '../lib/prisma';
import { requireAdmin, requireAuth, type AuthVariables } from '../middleware/auth';
import { runWithIdempotency } from '../middleware/idempotency';
import { cancelOrderAndRestoreInventory } from './orders';

const adminResolutionsRouter = new Hono<{ Variables: AuthVariables }>();
adminResolutionsRouter.use('*', requireAuth, requireAdmin);

function formatResolution(row: {
  requestedAmount: unknown;
  approvedAmount: unknown;
  order?: {
    totalAmount: unknown;
    discountAmount: unknown;
    shippingCost: unknown;
    grandTotal: unknown;
  };
  [key: string]: unknown;
}) {
  return {
    ...row,
    requestedAmount: Number(row.requestedAmount),
    approvedAmount: row.approvedAmount !== null && row.approvedAmount !== undefined
      ? Number(row.approvedAmount)
      : null,
    ...(row.order
      ? {
          order: {
            ...row.order,
            totalAmount: Number(row.order.totalAmount),
            discountAmount: Number(row.order.discountAmount),
            shippingCost: Number(row.order.shippingCost),
            grandTotal: Number(row.order.grandTotal),
          },
        }
      : {}),
  };
}

adminResolutionsRouter.get('/', async (c) => {
  try {
    const rows = await prisma.orderResolution.findMany({
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            status: true,
            previousStatus: true,
            paymentMethod: true,
            totalAmount: true,
            discountAmount: true,
            shippingCost: true,
            grandTotal: true,
            couponCode: true,
            courierCode: true,
            courierService: true,
            waybillNumber: true,
            paidAt: true,
            createdAt: true,
          },
        },
        user: {
          select: { id: true, name: true, email: true, phone: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 300,
    });

    return c.json({
      success: true,
      data: rows.map((row) => formatResolution(row)),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load refund requests.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminResolutionsRouter.patch('/:id/review', async (c) => {
  try {
    const admin = c.get('user');
    const id = c.req.param('id');
    const body = await c.req.json();
    const parsed = adminReviewResolutionSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Invalid review payload.',
          code: 'VALIDATION_ERROR',
          fieldErrors: formatZodFieldErrors(parsed.error),
        },
        400
      );
    }

    const existing = await prisma.orderResolution.findUnique({
      where: { id },
      include: { order: true },
    });

    if (!existing) {
      return c.json({ success: false, error: 'Resolution request not found.' }, 404);
    }

    if (
      existing.status !== ResolutionStatus.PENDING_REVIEW &&
      existing.status !== ResolutionStatus.AUTO_REFUND_NEEDED
    ) {
      return c.json(
        { success: false, error: 'This request has already been reviewed.' },
        409
      );
    }

    const { decision, approvedAmount, adminNotes } = parsed.data;
    const now = new Date();
    const finalApprovedAmount = Math.min(
      Number(existing.order.grandTotal),
      approvedAmount ?? Number(existing.requestedAmount)
    );

    if (decision === 'REJECT') {
      const restoredStatus = existing.order.previousStatus ?? OrderStatus.PAID;
      const updated = await prisma.$transaction(async (tx) => {
        const res = await tx.orderResolution.update({
          where: { id },
          data: {
            status: ResolutionStatus.REJECTED,
            adminNotes: adminNotes?.trim() || null,
            resolvedById: admin.id,
            resolvedAt: now,
          },
        });
        await tx.order.update({
          where: { id: existing.orderId },
          data: { status: restoredStatus, previousStatus: null },
        });
        await appendOrderStatusLog(tx, {
          orderId: existing.orderId,
          fromStatus: existing.order.status,
          toStatus: restoredStatus,
          actorRole: 'ADMIN',
          actorId: admin.id,
          note: `Request ${existing.resolutionNumber} rejected: ${adminNotes?.trim() || ''}`,
        });
        return res;
      });

      void createUserNotification({
        userId: existing.userId,
        category: 'ORDER',
        title: `Request ${existing.resolutionNumber} Declined`,
        message: `Your request for order ${existing.order.orderNumber} was declined. Reason: ${adminNotes?.trim() || 'Not eligible'}.`,
        ctaLabel: 'View Order',
        ctaUrl: `/account/orders/${encodeURIComponent(existing.order.orderNumber)}`,
      }).catch(() => null);

      return c.json({ success: true, data: formatResolution(updated) });
    }

    if (decision === 'APPROVE_RETURN') {
      if (existing.type === ResolutionType.CANCEL_REQUEST) {
        return c.json(
          { success: false, error: 'Cancel requests cannot require item return.' },
          400
        );
      }

      const updated = await prisma.$transaction(async (tx) => {
        const res = await tx.orderResolution.update({
          where: { id },
          data: {
            type: ResolutionType.RETURN_AND_REFUND,
            status: ResolutionStatus.APPROVED_AWAITING_RETURN,
            approvedAmount: finalApprovedAmount,
            adminNotes: adminNotes?.trim() || null,
            resolvedById: admin.id,
          },
        });
        await appendOrderStatusLog(tx, {
          orderId: existing.orderId,
          fromStatus: existing.order.status,
          toStatus: existing.order.status,
          actorRole: 'ADMIN',
          actorId: admin.id,
          note: `Return approved for ${existing.resolutionNumber}. Awaiting package return to Malang.`,
        });
        return res;
      });

      void createUserNotification({
        userId: existing.userId,
        category: 'ORDER',
        title: `Return Approved for ${existing.order.orderNumber}`,
        message: `Please ship the item(s) back to ${MALANG_RETURN_ADDRESS} and submit your return waybill within 3 days.`,
        ctaLabel: 'Submit Return Waybill',
        ctaUrl: `/account/orders/${encodeURIComponent(existing.order.orderNumber)}`,
      }).catch(() => null);

      return c.json({ success: true, data: formatResolution(updated) });
    }

    // APPROVE_REFUND -> move to RETURN_RECEIVED / REFUND_PENDING ready for payout
    const updated = await prisma.$transaction(async (tx) => {
      if (
        existing.type === ResolutionType.CANCEL_REQUEST &&
        existing.order.status !== OrderStatus.CANCELLED
      ) {
        const items = Array.isArray(existing.itemsJson)
          ? (existing.itemsJson as unknown as ResolutionItemSnapshot[])
          : [];
        await restoreOrderItemsStock(tx, items);
        if (existing.order.couponCode) {
          await tx.coupon.updateMany({
            where: { code: existing.order.couponCode, usedCount: { gt: 0 } },
            data: { usedCount: { decrement: 1 } },
          });
        }
      }

      const res = await tx.orderResolution.update({
        where: { id },
        data: {
          status: ResolutionStatus.RETURN_RECEIVED,
          approvedAmount: finalApprovedAmount,
          adminNotes: adminNotes?.trim() || null,
          resolvedById: admin.id,
        },
      });
      await tx.order.update({
        where: { id: existing.orderId },
        data: { status: OrderStatus.REFUND_PENDING },
      });
      await appendOrderStatusLog(tx, {
        orderId: existing.orderId,
        fromStatus: existing.order.status,
        toStatus: OrderStatus.REFUND_PENDING,
        actorRole: 'ADMIN',
        actorId: admin.id,
        note: `Refund approved for ${existing.resolutionNumber} (IDR ${finalApprovedAmount.toLocaleString('en-US')}).`,
      });
      return res;
    });

    void createUserNotification({
      userId: existing.userId,
      category: 'ORDER',
      title: `Refund Approved for ${existing.order.orderNumber}`,
      message: `Your refund request (${existing.resolutionNumber}) has been approved and is queued for disbursement.`,
      ctaLabel: 'View Order',
      ctaUrl: `/account/orders/${encodeURIComponent(existing.order.orderNumber)}`,
    }).catch(() => null);

    return c.json({ success: true, data: formatResolution(updated) });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to review resolution request.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminResolutionsRouter.patch('/:id/confirm-return', async (c) => {
  try {
    const admin = c.get('user');
    const id = c.req.param('id');
    const body = await c.req.json();
    const parsed = adminConfirmReturnSchema.safeParse(body);
    if (!parsed.success) {
      return c.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Invalid payload.' },
        400
      );
    }

    const existing = await prisma.orderResolution.findUnique({
      where: { id },
      include: { order: true },
    });
    if (!existing) {
      return c.json({ success: false, error: 'Resolution request not found.' }, 404);
    }
    if (
      existing.status !== ResolutionStatus.APPROVED_AWAITING_RETURN &&
      existing.status !== ResolutionStatus.RETURN_SHIPPED
    ) {
      return c.json(
        { success: false, error: 'Return package confirmation is not valid for current status.' },
        409
      );
    }

    const restockFlagByProduct = new Map(
      (parsed.data.restockItems ?? []).map((it) => [it.productId, it.restock])
    );
    const snapshotItems = Array.isArray(existing.itemsJson)
      ? (existing.itemsJson as unknown as ResolutionItemSnapshot[])
      : [];
    const updatedItems = snapshotItems.map((it) => ({
      ...it,
      restock: restockFlagByProduct.has(it.productId)
        ? Boolean(restockFlagByProduct.get(it.productId))
        : it.restock,
    }));

    const now = new Date();
    const updated = await prisma.$transaction(async (tx) => {
      await restoreOrderItemsStock(tx, updatedItems);

      const res = await tx.orderResolution.update({
        where: { id },
        data: {
          status: ResolutionStatus.RETURN_RECEIVED,
          returnReceivedAt: now,
          itemsJson: updatedItems as unknown as Prisma.InputJsonValue,
          adminNotes: parsed.data.adminNotes?.trim() || existing.adminNotes,
          resolvedById: admin.id,
        },
      });
      await tx.order.update({
        where: { id: existing.orderId },
        data: { status: OrderStatus.REFUND_PENDING },
      });
      await appendOrderStatusLog(tx, {
        orderId: existing.orderId,
        fromStatus: existing.order.status,
        toStatus: OrderStatus.REFUND_PENDING,
        actorRole: 'ADMIN',
        actorId: admin.id,
        note: `Returned package received at Malang boutique for ${existing.resolutionNumber}.`,
      });
      return res;
    });

    void createUserNotification({
      userId: existing.userId,
      category: 'ORDER',
      title: `Return Received for ${existing.order.orderNumber}`,
      message:
        'Our Malang team has received and inspected your returned package. Your refund is now being processed.',
      ctaLabel: 'View Order',
      ctaUrl: `/account/orders/${encodeURIComponent(existing.order.orderNumber)}`,
    }).catch(() => null);

    return c.json({ success: true, data: formatResolution(updated) });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to confirm return receipt.';
    return c.json({ success: false, error: message }, 500);
  }
});

adminResolutionsRouter.post('/:id/execute-refund', async (c) => {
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

      const parsed = adminExecuteRefundSchema.safeParse(jsonBody);
      if (!parsed.success) {
        return {
          status: 400,
          body: {
            success: false,
            error: parsed.error.issues[0]?.message || 'Invalid refund execution payload.',
            fieldErrors: formatZodFieldErrors(parsed.error),
          },
        };
      }

      const admin = c.get('user');
      const id = c.req.param('id');
      const existing = await prisma.orderResolution.findUnique({
        where: { id },
        include: { order: true },
      });

      if (!existing) {
        return { status: 404, body: { success: false, error: 'Resolution request not found.' } };
      }
      if (existing.status === ResolutionStatus.REFUNDED) {
        return {
          status: 409,
          body: { success: false, error: 'Refund has already been completed for this request.' },
        };
      }

      const refundKey = existing.midtransRefundKey || `rf-${existing.id}-v1`;
      const amount = Math.min(
        Number(existing.order.grandTotal),
        parsed.data.approvedAmount ??
          (existing.approvedAmount !== null
            ? Number(existing.approvedAmount)
            : Number(existing.requestedAmount))
      );

      // Atomic conditional lock in DB prevents concurrent double refunds
      const locked = await prisma.orderResolution.updateMany({
        where: {
          id,
          status: {
            in: [
              ResolutionStatus.PENDING_REVIEW,
              ResolutionStatus.RETURN_RECEIVED,
              ResolutionStatus.AUTO_REFUND_NEEDED,
              ResolutionStatus.REFUND_PROCESSING,
            ],
          },
        },
        data: {
          status: ResolutionStatus.REFUND_PROCESSING,
          approvedAmount: amount,
          refundChannel: parsed.data.channel as RefundChannel,
          midtransRefundKey: refundKey,
          resolvedById: admin.id,
        },
      });

      if (locked.count !== 1) {
        return {
          status: 409,
          body: {
            success: false,
            error: 'Refund is not ready or is already being processed.',
            code: 'REFUND_STATE_CONFLICT',
          },
        };
      }

      let midtransResponse: Record<string, unknown> | null = null;
      const serverKey = process.env.MIDTRANS_SERVER_KEY || '';
      const isRealKey =
        Boolean(serverKey) && !serverKey.includes('xxxx') && !serverKey.includes('sample');

      if (parsed.data.channel === 'MIDTRANS_DIRECT' && amount > 0 && existing.order.paymentGateway === 'ipaymu') {
        await prisma.orderResolution.update({
          where: { id },
          data: { status: ResolutionStatus.RETURN_RECEIVED },
        });
        return {
          status: 422,
          body: {
            success: false,
            error:
              'iPaymu orders cannot be refunded via Midtrans direct API. Please use Manual Bank Transfer.',
            code: 'UNSUPPORTED_DIRECT_REFUND',
          },
        };
      }

      if (parsed.data.channel === 'MIDTRANS_DIRECT' && amount > 0 && isRealKey) {
        if (!supportsMidtransDirectRefund(existing.order.paymentMethod)) {
          await prisma.orderResolution.update({
            where: { id },
            data: { status: ResolutionStatus.RETURN_RECEIVED },
          });
          return {
            status: 422,
            body: {
              success: false,
              error:
                'Payment method does not support direct Midtrans API refund. Please use Manual Bank Transfer.',
              code: 'UNSUPPORTED_DIRECT_REFUND',
            },
          };
        }

        try {
          const mtRes = await refundMidtransTransaction(existing.order.orderNumber, {
            refund_key: refundKey,
            amount,
            reason: parsed.data.adminNotes || existing.reasonCode,
          });
          midtransResponse = mtRes.data;

          if (mtRes.unsupportedDirectRefund) {
            await prisma.orderResolution.update({
              where: { id },
              data: {
                status: ResolutionStatus.RETURN_RECEIVED,
                midtransRefundResponse: (mtRes.data ?? {}) as Prisma.InputJsonValue,
              },
            });
            return {
              status: 422,
              body: {
                success: false,
                error:
                  'Midtrans rejected direct refund (HTTP 412). Please disburse via Manual Bank Transfer.',
                code: 'MIDTRANS_DIRECT_REFUND_UNSUPPORTED',
              },
            };
          }

          if (!mtRes.ok) {
            await prisma.orderResolution.update({
              where: { id },
              data: {
                midtransRefundResponse: (mtRes.data ?? {}) as Prisma.InputJsonValue,
              },
            });
            return {
              status: 502,
              body: {
                success: false,
                error: 'Midtrans refund API returned an error. Status kept as REFUND_PROCESSING for safe retry.',
              },
            };
          }
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Midtrans refund network error.';
          return {
            status: 502,
            body: {
              success: false,
              error: `${msg} (Status kept as REFUND_PROCESSING; check Midtrans before retrying.)`,
            },
          };
        }
      }

      const now = new Date();
      const nextOrderStatus =
        existing.type === ResolutionType.CANCEL_REQUEST && existing.order.status !== OrderStatus.REFUNDED
          ? OrderStatus.REFUNDED
          : OrderStatus.REFUNDED;

      const completed = await prisma.$transaction(async (tx) => {
        if (
          existing.type === ResolutionType.CANCEL_REQUEST &&
          existing.order.status === OrderStatus.CANCEL_REQUESTED
        ) {
          await cancelOrderAndRestoreInventory(tx, existing.orderId, [
            OrderStatus.CANCEL_REQUESTED,
            OrderStatus.REFUND_PENDING,
          ]);
        }

        const res = await tx.orderResolution.update({
          where: { id },
          data: {
            status: ResolutionStatus.REFUNDED,
            approvedAmount: amount,
            refundChannel: parsed.data.channel as RefundChannel,
            manualTransferRef: parsed.data.manualTransferRef?.trim() || null,
            manualTransferProofUrl: parsed.data.manualTransferProofUrl?.trim() || null,
            midtransRefundResponse: midtransResponse
              ? (midtransResponse as Prisma.InputJsonValue)
              : undefined,
            adminNotes: parsed.data.adminNotes?.trim() || existing.adminNotes,
            resolvedById: admin.id,
            resolvedAt: now,
          },
        });

        await tx.order.update({
          where: { id: existing.orderId },
          data: { status: nextOrderStatus, cancelledAt: existing.order.cancelledAt ?? now },
        });

        await appendOrderStatusLog(tx, {
          orderId: existing.orderId,
          fromStatus: existing.order.status,
          toStatus: nextOrderStatus,
          actorRole: 'ADMIN',
          actorId: admin.id,
          note: `Refund completed (${parsed.data.channel}) for IDR ${amount.toLocaleString('en-US')}.`,
        });

        return res;
      });

      void createUserNotification({
        userId: existing.userId,
        category: 'ORDER',
        title: `Refund Completed for ${existing.order.orderNumber}`,
        message: `Your refund of IDR ${amount.toLocaleString('id-ID')} (${existing.resolutionNumber}) has been processed.`,
        ctaLabel: 'View Order',
        ctaUrl: `/account/orders/${encodeURIComponent(existing.order.orderNumber)}`,
      }).catch(() => null);

      return {
        status: 200,
        body: {
          success: true,
          data: formatResolution(completed),
          message: 'Refund executed successfully.',
        },
      };
    },
    { required: true, inFlightTtlSeconds: 60, ttlSeconds: 86400 }
  );
});

export default adminResolutionsRouter;

