'use client';

import React, { useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { BackButton } from '@/components/common/BackButton';
import { useCart } from '@/context/CartContext';
import { useCustomerGuard } from '@/hooks/useAuthGuard';
import { CheckoutAddressSection } from '@/features/checkout/components/CheckoutAddressSection';
import { CheckoutEmptyCart } from '@/features/checkout/components/CheckoutEmptyCart';
import { CheckoutGiftNotesSection } from '@/features/checkout/components/CheckoutGiftNotesSection';
import { CheckoutHeader } from '@/features/checkout/components/CheckoutHeader';
import { CheckoutShippingSection } from '@/features/checkout/components/CheckoutShippingSection';
import { CheckoutSummaryCard } from '@/features/checkout/components/CheckoutSummaryCard';
import { useCheckoutAddress } from '@/features/checkout/hooks/useCheckoutAddress';
import { useCheckoutCoupon } from '@/features/checkout/hooks/useCheckoutCoupon';
import { useCheckoutSubmit } from '@/features/checkout/hooks/useCheckoutSubmit';

export default function CheckoutPage() {
  const { items, isHydrated, subtotal, clearCart } = useCart();
  const { isAuthenticated: hasUserToken, isAuthChecked } = useCustomerGuard({
    redirectTo: '/login?redirect=/checkout',
  });

  const address = useCheckoutAddress({ hasUserToken, items });

  const [isGift, setIsGift] = useState(false);
  const [giftNote, setGiftNote] = useState('');
  const [orderNotes, setOrderNotes] = useState('');

  const normalSubtotal = useMemo(() => {
    return items.reduce((sum, item) => {
      const regularUnitPrice =
        item.product.originalPrice && item.product.originalPrice > item.product.price
          ? item.product.originalPrice
          : item.product.price;
      return sum + regularUnitPrice * item.quantity;
    }, 0);
  }, [items]);

  const coupon = useCheckoutCoupon({
    items,
    subtotal,
    normalSubtotal,
    shippingFee: address.shippingFee,
  });

  const calculatedGrandTotal = Math.max(
    0,
    coupon.effectiveSubtotal + address.shippingFee - coupon.discountAmount
  );

  const submit = useCheckoutSubmit({
    isAuthChecked,
    items,
    isRatesLoading: address.isRatesLoading,
    recipientName: address.recipientName,
    recipientPhone: address.recipientPhone,
    recipientEmail: address.recipientEmail,
    addressLine: address.addressLine,
    city: address.city,
    postalCode: address.postalCode,
    selectedRegion: address.selectedRegion,
    currentCourier: address.currentCourier,
    shippingFee: address.shippingFee,
    appliedCouponCode: coupon.appliedCouponCode,
    isGift,
    giftNote,
    orderNotes,
    clearCart,
  });

  if (!isAuthChecked || !isHydrated) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center font-sans">
        <div className="flex items-center gap-2 text-xs text-[#7A5644]">
          <Loader2 className="w-4 h-4 animate-spin text-[#B05A26]" />
          <span>Verifying account session...</span>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-white flex flex-col font-sans">
        <CheckoutHeader />
        <BackButton fallbackUrl="/shop" label="Back to Shopping" />
        <CheckoutEmptyCart />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans">
      <CheckoutHeader />
      <BackButton fallbackUrl="/shop" label="Back to Shopping" />

      <main className="py-8 sm:py-12 flex-1">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
          {submit.errorMsg && (
            <div className="mb-6 p-4 bg-[#FDF0ED] border border-[#C0392B] rounded-[2px] text-xs text-[#C0392B] font-medium">
              {submit.errorMsg}
            </div>
          )}

          <div className="flex flex-col lg:flex-row gap-8 lg:gap-10 items-start">
            <div className="flex-1 w-full flex flex-col gap-6">
              <CheckoutAddressSection
                savedAddresses={address.savedAddresses}
                isAddressesLoading={address.isAddressesLoading}
                addressMode={address.addressMode}
                selectedAddressId={address.selectedAddressId}
                onSelectSavedAddress={address.applySavedAddress}
                onSwitchToManual={address.handleSwitchToManual}
                onSwitchToSaved={address.handleSwitchToSaved}
                recipientName={address.recipientName}
                onRecipientNameChange={address.setRecipientName}
                recipientPhone={address.recipientPhone}
                onRecipientPhoneChange={address.setRecipientPhone}
                recipientEmail={address.recipientEmail}
                onRecipientEmailChange={address.setRecipientEmail}
                addressLine={address.addressLine}
                onAddressLineChange={address.setAddressLine}
                city={address.city}
                onCityChange={address.setCity}
                postalCode={address.postalCode}
                onPostalCodeChange={address.setPostalCode}
                regionQuery={address.regionQuery}
                onRegionQueryChange={address.handleRegionQueryChange}
                selectedRegion={address.selectedRegion}
                regionOptions={address.regionOptions}
                isRegionsLoading={address.isRegionsLoading}
                isRegionDropdownOpen={address.isRegionDropdownOpen}
                onRegionDropdownOpenChange={address.setIsRegionDropdownOpen}
                onSelectRegion={address.handleSelectRegion}
              />

              <CheckoutShippingSection
                originLabel={address.shippingRatesData?.origin}
                totalWeightGrams={address.totalWeightGrams}
                isRatesLoading={address.isRatesLoading}
                isRatesError={address.isRatesError}
                onRetryRates={() => void address.refetchRates()}
                courierOptions={address.courierOptions}
                selectedCourier={address.selectedCourier}
                onSelectCourier={address.setSelectedCourier}
              />

              <CheckoutGiftNotesSection
                isGift={isGift}
                onIsGiftChange={setIsGift}
                giftNote={giftNote}
                onGiftNoteChange={setGiftNote}
                orderNotes={orderNotes}
                onOrderNotesChange={setOrderNotes}
              />
            </div>

            <CheckoutSummaryCard
              items={items}
              couponInput={coupon.couponInput}
              onCouponInputChange={coupon.setCouponInput}
              onApplyCoupon={coupon.handleApplyCoupon}
              onRemoveCoupon={coupon.handleRemoveCoupon}
              isCouponPending={coupon.isCouponPending}
              couponStatusMsg={coupon.couponStatusMsg}
              couponErrorMsg={coupon.couponErrorMsg}
              subtotal={coupon.effectiveSubtotal}
              productDiscountWaived={coupon.productDiscountWaived}
              courierName={address.currentCourier.name}
              shippingFee={address.shippingFee}
              discountAmount={coupon.discountAmount}
              appliedCouponCode={coupon.appliedCouponCode}
              isGift={isGift}
              calculatedGrandTotal={calculatedGrandTotal}
              isRatesLoading={address.isRatesLoading}
              isSubmitting={submit.isSubmitting}
              onPayOrder={submit.handlePayOrder}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
