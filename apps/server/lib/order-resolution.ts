import {
  OrderStatus,
  Prisma,
  ProductCondition,
  RefundScope,
  ResolutionStatus,
} from '@/server/generated/prisma/client';
import { z } from 'zod';
import { isSafeShortlinkTargetUrl } from './admin-validation';

export const REFUND_WINDOW_DAYS = Math.max(
  1,
  Number.parseInt(process.env.REFUND_WINDOW_DAYS || '3', 10) || 3
);
export const CANCEL_REQUEST_SLA_HOURS = 48;
export const RETURN_REVIEW_SLA_HOURS = 72;
export const MALANG_RETURN_ADDRESS =
  'BabyShalls Boutique, Jl. Cempaka No. 12, Kota Malang, Jawa Timur';

export const ACTIVE_RESOLUTION_STATUSES: ResolutionStatus[] = [
  ResolutionStatus.PENDING_REVIEW,
  ResolutionStatus.APPROVED_AWAITING_RETURN,
  ResolutionStatus.RETURN_SHIPPED,
  ResolutionStatus.RETURN_RECEIVED,
  ResolutionStatus.REFUND_PROCESSING,
  ResolutionStatus.AUTO_REFUND_NEEDED,
];

export interface ResolutionItemSnapshot {
  orderItemId: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  proratedDiscount: number;
  refundableAmount: number;
  restock: boolean;
}

export function generateResolutionNumber(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const bytes = crypto.getRandomValues(new Uint8Array(3));
  const hexPart = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
  return `RF-${datePart}-${hexPart}`;
}

export function canUserRequestCancel(
  status: OrderStatus,
  waybillNumber?: string | null
): 'INSTANT' | 'REQUEST' | 'NONE' {
  if (status === OrderStatus.PENDING_PAYMENT) return 'INSTANT';
  if (status === OrderStatus.PAID) return 'REQUEST';
  if (status === OrderStatus.PROCESSING && !waybillNumber?.trim()) return 'REQUEST';
  return 'NONE';
}

export function isWithinRefundWindow(params: {
  completedAt?: Date | null;
  deliveredAt?: Date | null;
  updatedAt?: Date | null;
  now?: Date;
  windowDays?: number;
}): boolean {
  const anchor = params.completedAt ?? params.deliveredAt ?? params.updatedAt;
  if (!anchor) return false;
  const now = params.now ?? new Date();
  const days = params.windowDays ?? REFUND_WINDOW_DAYS;
  const deadlineMs = anchor.getTime() + days * 24 * 60 * 60 * 1000;
  return now.getTime() <= deadlineMs;
}

export function canUserRequestRefund(
  order: {
    status: OrderStatus;
    completedAt?: Date | null;
    deliveredAt?: Date | null;
    updatedAt?: Date | null;
  },
  hasActiveResolution: boolean,
  now?: Date
): boolean {
  if (hasActiveResolution) return false;
  if (order.status === OrderStatus.SHIPPED) return true;
  if (order.status === OrderStatus.COMPLETED) {
    return isWithinRefundWindow({
      completedAt: order.completedAt,
      deliveredAt: order.deliveredAt,
      updatedAt: order.updatedAt,
      now,
    });
  }
  return false;
}

export function calculateProRataRefund(params: {
  orderItems: Array<{
    id: string;
    productId: string;
    productName: string;
    price: number;
    quantity: number;
  }>;
  requestedItems: Array<{ orderItemId: string; quantity: number }>;
  totalAmount: number;
  discountAmount: number;
  shippingCost: number;
  grandTotal: number;
  alreadyRefundedAmount?: number;
  includeShipping?: boolean;
}): {
  itemsSnapshot: ResolutionItemSnapshot[];
  requestedAmount: number;
  refundScope: RefundScope;
} {
  const {
    orderItems,
    requestedItems,
    totalAmount,
    discountAmount,
    shippingCost,
    grandTotal,
    alreadyRefundedAmount = 0,
    includeShipping = false,
  } = params;

  const qtyByOrderItem = new Map<string, number>();
  for (const req of requestedItems) {
    qtyByOrderItem.set(req.orderItemId, (qtyByOrderItem.get(req.orderItemId) || 0) + req.quantity);
  }

  let totalOrderQty = 0;
  let totalRequestedQty = 0;
  let itemsRefundSum = 0;
  const itemsSnapshot: ResolutionItemSnapshot[] = [];

  for (const item of orderItems) {
    totalOrderQty += item.quantity;
    const reqQty = qtyByOrderItem.get(item.id) ?? 0;
    if (reqQty <= 0) continue;

    const boundedQty = Math.min(reqQty, item.quantity);
    totalRequestedQty += boundedQty;
    const itemGross = item.price * boundedQty;
    const proratedDiscount =
      totalAmount > 0 && discountAmount > 0
        ? Math.round(discountAmount * (itemGross / totalAmount))
        : 0;
    const refundableAmount = Math.max(0, itemGross - proratedDiscount);
    itemsRefundSum += refundableAmount;

    itemsSnapshot.push({
      orderItemId: item.id,
      productId: item.productId,
      productName: item.productName,
      quantity: boundedQty,
      unitPrice: item.price,
      proratedDiscount,
      refundableAmount,
      restock: true,
    });
  }

  const shippingPart = includeShipping ? Math.max(0, shippingCost) : 0;
  const remainingCap = Math.max(0, grandTotal - alreadyRefundedAmount);
  const requestedAmount = Math.min(remainingCap, Math.max(0, itemsRefundSum + shippingPart));
  const refundScope =
    totalRequestedQty >= totalOrderQty && itemsSnapshot.length === orderItems.length
      ? RefundScope.FULL
      : RefundScope.PARTIAL;

  return { itemsSnapshot, requestedAmount, refundScope };
}

export async function restoreOrderItemsStock(
  tx: Prisma.TransactionClient,
  items: Array<{ productId: string; quantity: number; restock?: boolean }>
): Promise<void> {
  const restockable = items
    .filter((it) => it.restock !== false && it.quantity > 0)
    .sort((a, b) => a.productId.localeCompare(b.productId));

  for (const item of restockable) {
    const prod = await tx.product.findUnique({
      where: { id: item.productId },
      select: { id: true, condition: true, stock: true },
    });
    if (!prod) continue;

    if (prod.condition === ProductCondition.PRELOVED) {
      if (prod.stock < 1) {
        await tx.product.update({
          where: { id: prod.id },
          data: { stock: 1 },
        });
      }
    } else {
      await tx.product.update({
        where: { id: prod.id },
        data: { stock: { increment: item.quantity } },
      });
    }
  }
}

export async function appendOrderStatusLog(
  tx: Prisma.TransactionClient,
  params: {
    orderId: string;
    fromStatus?: OrderStatus | null;
    toStatus: OrderStatus;
    actorRole: 'USER' | 'ADMIN' | 'SYSTEM' | 'WEBHOOK';
    actorId?: string | null;
    note?: string | null;
    metadata?: Prisma.InputJsonValue;
  }
) {
  return tx.orderStatusLog.create({
    data: {
      orderId: params.orderId,
      fromStatus: params.fromStatus ?? null,
      toStatus: params.toStatus,
      actorRole: params.actorRole,
      actorId: params.actorId ?? null,
      note: params.note ?? null,
      metadata: params.metadata,
    },
  });
}

const bankRefundInfoSchema = z.object({
  bankName: z.string().trim().min(2, 'Bank name is required.').max(80),
  accountNumber: z
    .string()
    .trim()
    .min(5, 'Account number must be at least 5 digits.')
    .max(40)
    .regex(/^[0-9\s-]+$/, 'Account number must contain digits only.'),
  accountHolder: z.string().trim().min(2, 'Account holder name is required.').max(100),
});

export const customerCancelOrderSchema = z.object({
  reasonCode: z.string().trim().min(2, 'Cancellation reason is required.').max(80),
  reasonNote: z.string().trim().max(1000).optional().nullable(),
  bankRefundInfo: bankRefundInfoSchema.optional().nullable(),
});

export const customerCreateRefundSchema = z.object({
  type: z.enum(['REFUND_ONLY', 'RETURN_AND_REFUND']),
  reasonCode: z.string().trim().min(2, 'Refund reason is required.').max(80),
  reasonNote: z.string().trim().min(5, 'Please describe the issue (min 5 characters).').max(2000),
  items: z
    .array(
      z.object({
        orderItemId: z.string().trim().min(1),
        quantity: z.coerce.number().int().min(1).max(999),
      })
    )
    .min(1, 'Select at least one item to refund.'),
  evidenceUrls: z
    .array(
      z
        .string()
        .trim()
        .min(1)
        .max(1000)
        .refine(
          (val) => isSafeShortlinkTargetUrl(val),
          'Evidence URL must be a valid uploaded path or https:// URL.'
        )
    )
    .min(1, 'Please upload at least 1 photo or video evidence.')
    .max(6, 'Maximum 6 evidence files allowed.'),
  includeShipping: z.boolean().optional().default(false),
  bankRefundInfo: bankRefundInfoSchema.optional().nullable(),
});

export const customerReturnWaybillSchema = z.object({
  returnCourier: z.string().trim().min(2, 'Courier name is required.').max(60),
  returnWaybill: z
    .string()
    .trim()
    .min(4, 'Return waybill number must be at least 4 characters.')
    .max(80)
    .refine((v) => !/\s/.test(v), 'Waybill number cannot contain spaces.'),
});

export const adminReviewResolutionSchema = z
  .object({
    decision: z.enum(['APPROVE_REFUND', 'APPROVE_RETURN', 'REJECT']),
    approvedAmount: z.coerce.number().min(0).optional(),
    adminNotes: z.string().trim().max(2000).optional().nullable(),
  })
  .superRefine((data, ctx) => {
    if (data.decision === 'REJECT' && (!data.adminNotes || data.adminNotes.trim().length < 3)) {
      ctx.addIssue({
        code: 'custom',
        path: ['adminNotes'],
        message: 'Please provide a rejection reason (min 3 characters).',
      });
    }
  });

export const adminConfirmReturnSchema = z.object({
  restockItems: z
    .array(
      z.object({
        productId: z.string().trim().min(1),
        restock: z.boolean(),
      })
    )
    .optional(),
  adminNotes: z.string().trim().max(2000).optional().nullable(),
});

export const adminExecuteRefundSchema = z
  .object({
    channel: z.enum(['MIDTRANS_DIRECT', 'MANUAL_BANK_TRANSFER', 'FREE_ORDER_NO_REFUND']),
    approvedAmount: z.coerce.number().min(0).optional(),
    manualTransferRef: z.string().trim().max(120).optional().nullable(),
    manualTransferProofUrl: z
      .string()
      .trim()
      .max(1000)
      .refine((v) => !v || isSafeShortlinkTargetUrl(v), 'Invalid transfer proof URL.')
      .optional()
      .nullable(),
    adminNotes: z.string().trim().max(2000).optional().nullable(),
  })
  .superRefine((data, ctx) => {
    if (
      data.channel === 'MANUAL_BANK_TRANSFER' &&
      (!data.manualTransferRef || data.manualTransferRef.trim().length < 3)
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['manualTransferRef'],
        message: 'Bank transfer reference number is required for manual refunds.',
      });
    }
  });

