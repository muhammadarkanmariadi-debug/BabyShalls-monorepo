'use client';

import React from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, Loader2, PackageX, RefreshCw, ShieldAlert } from 'lucide-react';
import { OrderReceiptModal } from '@/components/receipt/OrderReceiptModal';
import { useOrderDetailPage } from '../hooks/useOrderDetailPage';
import { OrderCancelModal } from './OrderCancelModal';
import { OrderDetailActionBar } from './OrderDetailActionBar';
import { OrderDetailHeader } from './OrderDetailHeader';
import { OrderItemsBreakdownCard } from './OrderItemsBreakdownCard';
import { OrderLogisticsSection } from './OrderLogisticsSection';
import { OrderRefundModal } from './OrderRefundModal';
import { OrderResolutionStatusCard } from './OrderResolutionStatusCard';
import { OrderStatusStepper } from './OrderStatusStepper';

function OrderDetailSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="h-16 bg-white border border-[#F2E4D6] rounded-md p-4 flex items-center justify-between">
        <div className="h-4 w-32 bg-[#F2E4D6] rounded" />
        <div className="h-6 w-40 bg-[#F2E4D6] rounded" />
      </div>
      <div className="h-32 bg-white border border-[#F2E4D6] rounded-md p-6">
        <div className="h-4 w-48 bg-[#F2E4D6] rounded mb-4" />
        <div className="grid grid-cols-5 gap-3">
          <div className="h-12 bg-[#F2E4D6] rounded" />
          <div className="h-12 bg-[#F2E4D6] rounded" />
          <div className="h-12 bg-[#F2E4D6] rounded" />
          <div className="h-12 bg-[#F2E4D6] rounded" />
          <div className="h-12 bg-[#F2E4D6] rounded" />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="h-40 bg-white border border-[#F2E4D6] rounded-md" />
        <div className="h-40 bg-white border border-[#F2E4D6] rounded-md" />
      </div>
      <div className="h-56 bg-white border border-[#F2E4D6] rounded-md" />
    </div>
  );
}

export function OrderDetailPageView({ orderNumber }: { orderNumber: string }) {
  const vm = useOrderDetailPage(orderNumber);

  if (!vm.isAuthenticated) {
    return (
      <div className="min-h-[70vh] bg-white flex flex-col items-center justify-center p-6 font-sans">
        <Loader2 className="w-7 h-7 text-[#B05A26] animate-spin mb-3" />
        <p className="text-xs font-medium text-[#7A5644]">Verifying your BabyShalls session...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white font-sans pb-24 lg:pb-12">
      <main className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-4">
        {vm.isLoading ? (
          <OrderDetailSkeleton />
        ) : vm.isError || !vm.order ? (
          <section className="bg-white border border-[#F2E4D6] rounded-md p-8 sm:p-12 text-center shadow-xs max-w-lg mx-auto space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#FDF0ED] border border-[#F5C2B8] text-[#C0392B] flex items-center justify-center mx-auto">
              {vm.errorStatus === 403 ? (
                <ShieldAlert className="w-6 h-6" />
              ) : vm.errorStatus === 404 ? (
                <PackageX className="w-6 h-6" />
              ) : (
                <AlertCircle className="w-6 h-6" />
              )}
            </div>

            <div className="space-y-1.5">
              <h1 className="font-heading font-bold text-lg text-[#4A2A1C]">
                {vm.errorStatus === 403
                  ? 'Access Restricted'
                  : vm.errorStatus === 404
                    ? 'Order Not Found'
                    : 'Unable to Load Order'}
              </h1>
              <p className="text-xs text-[#7A5644] leading-relaxed">
                {vm.errorStatus === 403
                  ? 'You do not have permission to view this order. Please sign in with the account that placed it.'
                  : vm.errorStatus === 404
                    ? `We could not find order "${orderNumber}". It may belong to a different account or the link may be incorrect.`
                    : vm.errorMessage}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <Link
                href="/account?tab=orders"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold rounded-md transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to My Orders</span>
              </Link>

              {vm.errorStatus === 404 ? (
                <Link
                  href="/shop"
                  className="inline-flex items-center px-4 py-2 border border-[#E6D2C0] bg-[#FFFBF5] hover:bg-[#FFF6EA] text-[#4A2A1C] text-xs font-semibold rounded-md transition-colors"
                >
                  Browse Shop
                </Link>
              ) : (
                vm.errorStatus !== 403 && (
                  <button
                    type="button"
                    onClick={() => void vm.refetchOrder()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#E6D2C0] bg-[#FFFBF5] hover:bg-[#FFF6EA] text-[#4A2A1C] text-xs font-semibold rounded-md transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-[#B05A26]" />
                    <span>Try Again</span>
                  </button>
                )
              )}
            </div>
          </section>
        ) : (
          <>
            <OrderDetailHeader
              order={vm.order}
              copied={vm.copiedField === 'order'}
              onCopyOrderNumber={() =>
                void vm.handleCopyText(vm.order!.orderNumber, 'order', 'Order number')
              }
            />

            <OrderStatusStepper order={vm.order} />

            {vm.latestResolution && (
              <OrderResolutionStatusCard
                resolution={vm.latestResolution}
                isSubmittingWaybill={vm.isSubmittingReturnWaybill}
                onSubmitReturnWaybill={vm.handleSubmitReturnWaybill}
              />
            )}

            <OrderLogisticsSection
              order={vm.order}
              canTrack={vm.canTrack}
              trackingData={vm.trackingData}
              isTrackingLoading={vm.isTrackingLoading}
              isTrackingError={vm.isTrackingError}
              copiedWaybill={vm.copiedField === 'waybill'}
              onCopyWaybill={() =>
                void vm.handleCopyText(vm.order!.waybillNumber || '', 'waybill', 'Waybill number')
              }
            />

            <OrderItemsBreakdownCard order={vm.order} />

            <OrderDetailActionBar
              order={vm.order}
              whatsappHelpUrl={vm.whatsappHelpUrl}
              isPaying={vm.isPaying}
              cancelMode={vm.cancelMode}
              canConfirmDelivery={vm.canConfirmDelivery}
              canRequestRefund={vm.canRequestRefund}
              isConfirmingDelivery={vm.isConfirmingDelivery}
              onPayNow={() => void vm.handlePayNow()}
              onBuyAgain={vm.handleBuyAgain}
              onOpenReceipt={() => vm.setReceiptOpen(true)}
              onOpenCancel={() => vm.setCancelModalOpen(true)}
              onOpenRefund={() => vm.setRefundModalOpen(true)}
              onConfirmDelivery={() => void vm.handleConfirmDelivery()}
            />
          </>
        )}
      </main>

      <OrderReceiptModal
        order={vm.receiptOpen ? vm.receiptData : null}
        onClose={() => vm.setReceiptOpen(false)}
      />

      {vm.order && (
        <>
          <OrderCancelModal
            isOpen={vm.cancelModalOpen}
            mode={vm.cancelMode === 'INSTANT' ? 'INSTANT' : 'REQUEST'}
            orderNumber={vm.order.orderNumber}
            needsBankInfo={vm.needsBankInfo}
            isSubmitting={vm.isCancelling}
            onClose={() => vm.setCancelModalOpen(false)}
            onSubmit={vm.handleCancelSubmit}
          />
          <OrderRefundModal
            isOpen={vm.refundModalOpen}
            order={vm.order}
            needsBankInfo={vm.needsBankInfo}
            isSubmitting={vm.isRequestingRefund}
            onClose={() => vm.setRefundModalOpen(false)}
            onSubmit={vm.handleRefundSubmit}
          />
        </>
      )}
    </div>
  );
}

