-- CreateEnum
CREATE TYPE "ResolutionType" AS ENUM ('INSTANT_CANCEL', 'CANCEL_REQUEST', 'REFUND_ONLY', 'RETURN_AND_REFUND');

-- CreateEnum
CREATE TYPE "ResolutionStatus" AS ENUM ('PENDING_REVIEW', 'APPROVED_AWAITING_RETURN', 'RETURN_SHIPPED', 'RETURN_RECEIVED', 'REFUND_PROCESSING', 'REFUNDED', 'REJECTED', 'EXPIRED', 'AUTO_REFUND_NEEDED');

-- CreateEnum
CREATE TYPE "RefundScope" AS ENUM ('FULL', 'PARTIAL');

-- CreateEnum
CREATE TYPE "RefundChannel" AS ENUM ('MIDTRANS_DIRECT', 'MANUAL_BANK_TRANSFER', 'FREE_ORDER_NO_REFUND');

-- CreateEnum
CREATE TYPE "NotificationCategory" AS ENUM ('ORDER', 'PROMO', 'EVENT', 'INFO', 'SYSTEM');

-- CreateEnum
CREATE TYPE "BroadcastAudience" AS ENUM ('ALL_USERS', 'OPTED_IN_USERS', 'CUSTOMERS_WITH_ORDERS');

-- CreateEnum
CREATE TYPE "BroadcastStatus" AS ENUM ('DRAFT', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "OrderStatus" ADD VALUE 'CANCEL_REQUESTED';
ALTER TYPE "OrderStatus" ADD VALUE 'RETURN_REQUESTED';
ALTER TYPE "OrderStatus" ADD VALUE 'REFUND_PENDING';
ALTER TYPE "OrderStatus" ADD VALUE 'REFUNDED';

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "cancelReason" TEXT,
ADD COLUMN     "cancelledAt" TIMESTAMP(3),
ADD COLUMN     "completedAt" TIMESTAMP(3),
ADD COLUMN     "deliveredAt" TIMESTAMP(3),
ADD COLUMN     "previousStatus" "OrderStatus",
ADD COLUMN     "shippedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "notificationsReadBefore" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "NotificationBroadcast" (
    "id" TEXT NOT NULL,
    "category" "NotificationCategory" NOT NULL DEFAULT 'PROMO',
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "bodyHtml" TEXT,
    "badgeText" TEXT,
    "highlightCode" TEXT,
    "ctaLabel" TEXT,
    "ctaUrl" TEXT,
    "audience" "BroadcastAudience" NOT NULL DEFAULT 'ALL_USERS',
    "status" "BroadcastStatus" NOT NULL DEFAULT 'PUBLISHED',
    "scheduledAt" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3),
    "referenceId" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NotificationBroadcast_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotificationBroadcastReceipt" (
    "id" TEXT NOT NULL,
    "broadcastId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "readAt" TIMESTAMP(3),
    "dismissedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NotificationBroadcastReceipt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserNotification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "category" "NotificationCategory" NOT NULL DEFAULT 'ORDER',
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "ctaLabel" TEXT,
    "ctaUrl" TEXT,
    "metadata" JSONB,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserNotification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderResolution" (
    "id" TEXT NOT NULL,
    "resolutionNumber" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "ResolutionType" NOT NULL,
    "status" "ResolutionStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
    "refundScope" "RefundScope" NOT NULL DEFAULT 'FULL',
    "reasonCode" TEXT NOT NULL,
    "reasonNote" TEXT,
    "evidenceUrls" JSONB,
    "itemsJson" JSONB NOT NULL,
    "requestedAmount" DECIMAL(12,2) NOT NULL,
    "approvedAmount" DECIMAL(12,2),
    "refundShipping" BOOLEAN NOT NULL DEFAULT false,
    "refundChannel" "RefundChannel",
    "bankRefundInfo" JSONB,
    "returnCourier" TEXT,
    "returnWaybill" TEXT,
    "returnShippedAt" TIMESTAMP(3),
    "returnReceivedAt" TIMESTAMP(3),
    "midtransRefundKey" TEXT,
    "midtransRefundResponse" JSONB,
    "manualTransferRef" TEXT,
    "manualTransferProofUrl" TEXT,
    "adminNotes" TEXT,
    "resolvedById" TEXT,
    "slaDeadlineAt" TIMESTAMP(3),
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrderResolution_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderStatusLog" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "fromStatus" "OrderStatus",
    "toStatus" "OrderStatus" NOT NULL,
    "actorRole" TEXT NOT NULL,
    "actorId" TEXT,
    "note" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrderStatusLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "NotificationBroadcast_status_publishedAt_idx" ON "NotificationBroadcast"("status", "publishedAt");

-- CreateIndex
CREATE INDEX "NotificationBroadcast_category_publishedAt_idx" ON "NotificationBroadcast"("category", "publishedAt");

-- CreateIndex
CREATE INDEX "NotificationBroadcastReceipt_userId_readAt_idx" ON "NotificationBroadcastReceipt"("userId", "readAt");

-- CreateIndex
CREATE UNIQUE INDEX "NotificationBroadcastReceipt_broadcastId_userId_key" ON "NotificationBroadcastReceipt"("broadcastId", "userId");

-- CreateIndex
CREATE INDEX "UserNotification_userId_isRead_createdAt_idx" ON "UserNotification"("userId", "isRead", "createdAt");

-- CreateIndex
CREATE INDEX "UserNotification_userId_category_createdAt_idx" ON "UserNotification"("userId", "category", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "OrderResolution_resolutionNumber_key" ON "OrderResolution"("resolutionNumber");

-- CreateIndex
CREATE UNIQUE INDEX "OrderResolution_midtransRefundKey_key" ON "OrderResolution"("midtransRefundKey");

-- CreateIndex
CREATE INDEX "OrderResolution_orderId_status_idx" ON "OrderResolution"("orderId", "status");

-- CreateIndex
CREATE INDEX "OrderResolution_userId_createdAt_idx" ON "OrderResolution"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "OrderResolution_status_slaDeadlineAt_idx" ON "OrderResolution"("status", "slaDeadlineAt");

-- CreateIndex
CREATE INDEX "OrderStatusLog_orderId_createdAt_idx" ON "OrderStatusLog"("orderId", "createdAt");

-- AddForeignKey
ALTER TABLE "NotificationBroadcastReceipt" ADD CONSTRAINT "NotificationBroadcastReceipt_broadcastId_fkey" FOREIGN KEY ("broadcastId") REFERENCES "NotificationBroadcast"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotificationBroadcastReceipt" ADD CONSTRAINT "NotificationBroadcastReceipt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserNotification" ADD CONSTRAINT "UserNotification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderResolution" ADD CONSTRAINT "OrderResolution_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderResolution" ADD CONSTRAINT "OrderResolution_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderStatusLog" ADD CONSTRAINT "OrderStatusLog_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
