'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  Gift,
  MessageCircle,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { TombolKembali } from '@/components/common/TombolKembali';
import { useCart } from '@/context/CartContext';
import { formatIDR } from '@/lib/utils';
import { CheckoutSummaryCard } from '@/features/checkout/components/CheckoutSummaryCard';
import {
  CheckoutAddressSection,
  type CheckoutAddressMode,
} from '@/features/checkout/components/CheckoutAddressSection';
import { RegionOption, useSearchRegions, useShippingRates } from '@/hooks/useShipping';
import { useCreateOrder, type CreateOrderPayload } from '@/hooks/useOrders';
import { useValidateCoupon, type ValidateCouponResult } from '@/hooks/useCoupons';
import {
  useAccountProfile,
  useAccountAddresses,
  type AccountAddress,
} from '@/hooks/useAccount';
import { openMidtransSnap } from '@/lib/midtrans-snap';
import { apiClient, extractApiError, USER_TOKEN_STORAGE_KEY } from '@/lib/axios';
import {
  CHECKOUT_IDEM_STORAGE_KEY,
  canonicalFingerprint,
  clearScopedIdempotencyKey,
  getOrCreateScopedIdempotencyKey,
  rotateScopedIdempotencyKey,
} from '@/lib/idempotency';

function normalizeCityKeyword(cityName: string): string {
  return cityName.replace(/^(kota|kabupaten|kab\.?)\s+/i, '').trim();
}

function pickBestRegionMatch(options: RegionOption[], addr: AccountAddress): RegionOption {
  const postal = (addr.postalCode || '').trim();
  const sub = (addr.subdistrict || '').trim().toLowerCase();
  const cityKey = normalizeCityKeyword(addr.city || '').toLowerCase();

  if (postal) {
    const byPostal = options.find((r) => (r.postalCode || '').trim() === postal);
    if (byPostal) return byPostal;
  }
  if (sub && cityKey) {
    const byBoth = options.find(
      (r) =>
        (r.districtName.toLowerCase().includes(sub) || r.searchLabel.toLowerCase().includes(sub)) &&
        (r.cityName.toLowerCase().includes(cityKey) || r.searchLabel.toLowerCase().includes(cityKey))
    );
    if (byBoth) return byBoth;
  }
  if (sub) {
    const bySub = options.find(
      (r) => r.districtName.toLowerCase().includes(sub) || r.searchLabel.toLowerCase().includes(sub)
    );
    if (bySub) return bySub;
  }
  if (cityKey) {
    const byCity = options.find(
      (r) => r.cityName.toLowerCase().includes(cityKey) || r.searchLabel.toLowerCase().includes(cityKey)
    );
    if (byCity) return byCity;
  }
  return options[0];
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractErrorMeta(err: unknown): { status?: number; code?: string; message: string } {
  const anyErr = err as {
    response?: { status?: number; data?: { code?: string; error?: string; message?: string } };
  };
  return {
    status: anyErr?.response?.status,
    code: anyErr?.response?.data?.code,
    message: extractApiError(err, 'Failed to create order. Please check your details.'),
  };
}

export default function CheckoutPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { items, subtotal, clearCart } = useCart();

  const [hasUserToken, setHasUserToken] = useState(false);
  const [isAuthChecked, setIsAuthChecked] = useState(false);
  useEffect(() => {
    try {
      const token = window.localStorage.getItem(USER_TOKEN_STORAGE_KEY);
      if (!token) {
        router.replace('/login?redirect=/checkout');
        return;
      }
      setHasUserToken(true);
      setIsAuthChecked(true);
    } catch {
      router.replace('/login?redirect=/checkout');
    }
  }, [router]);

  const { data: accountProfile } = useAccountProfile(hasUserToken);
  const {
    data: savedAddresses = [],
    isLoading: isAddressesLoading,
    isFetched: isAddressesFetched,
  } = useAccountAddresses(hasUserToken);
  const createOrderMutation = useCreateOrder();
  const validateCouponMutation = useValidateCoupon();

  // Saved address vs manual form mode
  const [addressMode, setAddressMode] = useState<CheckoutAddressMode>('manual');
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const hasInitializedAddressesRef = useRef(false);

  // Form states (prefilled from saved address or account profile when logged in)
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('Kota Malang');
  const [postalCode, setPostalCode] = useState('65146');

  // Shipping region & live rates (Malang Origin)
  const [regionQuery, setRegionQuery] = useState<string>('Malang');
  const [selectedRegion, setSelectedRegion] = useState<RegionOption | null>(null);
  const [isRegionDropdownOpen, setIsRegionDropdownOpen] = useState<boolean>(false);
  const [pendingAddressMatch, setPendingAddressMatch] = useState<{
    address: AccountAddress;
    stage: 'subdistrict' | 'city';
  } | null>(null);
  const [selectedCourier, setSelectedCourier] = useState<string>('pickup');

  const applySavedAddress = useCallback((addr: AccountAddress) => {
    setAddressMode('saved');
    setSelectedAddressId(addr.id);
    setRecipientName(addr.receiverName || '');
    setRecipientPhone(addr.receiverPhone || '');
    setAddressLine(
      addr.subdistrict
        ? `${addr.streetAddress}, ${addr.subdistrict}`
        : addr.streetAddress || ''
    );
    setCity(addr.city || 'Kota Malang');
    setPostalCode(addr.postalCode || '');

    setSelectedRegion(null);
    setIsRegionDropdownOpen(false);
    const subQuery = (addr.subdistrict || '').trim();
    const cityQuery = normalizeCityKeyword(addr.city || '') || 'Malang';
    if (subQuery.length >= 2) {
      setRegionQuery(subQuery);
      setPendingAddressMatch({ address: addr, stage: 'subdistrict' });
    } else {
      setRegionQuery(cityQuery);
      setPendingAddressMatch({ address: addr, stage: 'city' });
    }
  }, []);

  useEffect(() => {
    if (accountProfile) {
      setRecipientEmail((prev) => prev || accountProfile.email || '');
      if (addressMode === 'manual') {
        setRecipientName((prev) => prev || accountProfile.name || '');
        setRecipientPhone((prev) => prev || accountProfile.phone || '');
      }
    }
  }, [accountProfile, addressMode]);

  useEffect(() => {
    if (!isAddressesFetched || hasInitializedAddressesRef.current) return;
    hasInitializedAddressesRef.current = true;

    if (savedAddresses.length > 0) {
      const primary = savedAddresses.find((a) => a.isDefault) || savedAddresses[0];
      applySavedAddress(primary);
    } else {
      setAddressMode('manual');
    }
  }, [isAddressesFetched, savedAddresses, applySavedAddress]);

  const handleSwitchToManual = () => {
    setAddressMode('manual');
    setPendingAddressMatch(null);
    setRecipientName(accountProfile?.name || '');
    setRecipientPhone(accountProfile?.phone || '');
    setAddressLine('');
  };

  const handleSwitchToSaved = () => {
    if (savedAddresses.length === 0) return;
    const target =
      savedAddresses.find((a) => a.id === selectedAddressId) ||
      savedAddresses.find((a) => a.isDefault) ||
      savedAddresses[0];
    applySavedAddress(target);
  };

  const { data: regionOptions = [], isLoading: isRegionsLoading } = useSearchRegions(regionQuery);

  useEffect(() => {
    if (pendingAddressMatch) {
      if (isRegionsLoading) return;
      if (regionOptions.length > 0) {
        const best = pickBestRegionMatch(regionOptions, pendingAddressMatch.address);
        setSelectedRegion(best);
        setRegionQuery(best.searchLabel);
        setPendingAddressMatch(null);
        return;
      }
      if (pendingAddressMatch.stage === 'subdistrict') {
        const cityKeyword = normalizeCityKeyword(pendingAddressMatch.address.city || '');
        if (cityKeyword && cityKeyword.toLowerCase() !== regionQuery.trim().toLowerCase()) {
          setRegionQuery(cityKeyword);
          setPendingAddressMatch({ ...pendingAddressMatch, stage: 'city' });
          return;
        }
      }
      setPendingAddressMatch(null);
      return;
    }

    if (!selectedRegion && regionOptions.length > 0 && addressMode === 'manual') {
      const defaultRegion =
        regionOptions.find((r) => r.searchLabel.toLowerCase().includes('malang')) || regionOptions[0];
      setSelectedRegion(defaultRegion);
      setRegionQuery(defaultRegion.searchLabel);
      setCity(defaultRegion.cityName);
      if (defaultRegion.postalCode) setPostalCode(defaultRegion.postalCode);
    }
  }, [regionOptions, isRegionsLoading, pendingAddressMatch, selectedRegion, addressMode, regionQuery]);

  const totalWeightGrams = useMemo(() => {
    const sum = items.reduce(
      (acc, item) => acc + (item.product.weightInGrams || 300) * item.quantity,
      0
    );
    return sum > 0 ? sum : 300;
  }, [items]);

  const {
    data: shippingRatesData,
    isLoading: isRatesLoading,
    isError: isRatesError,
    refetch: refetchRates,
  } = useShippingRates(
    selectedRegion?.rajaongkirId || '',
    totalWeightGrams,
    Boolean(selectedRegion?.rajaongkirId)
  );

  // Gift options (clean opt-in defaults)
  const [isGift, setIsGift] = useState<boolean>(false);
  const [giftNote, setGiftNote] = useState<string>('');
  const [orderNotes, setOrderNotes] = useState<string>('');

  // Coupon & Payment states
  const [couponInput, setCouponInput] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [couponStatusMsg, setCouponStatusMsg] = useState<string>('');
  const [couponErrorMsg, setCouponErrorMsg] = useState<string>('');

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const submitLockRef = useRef<boolean>(false);

  const courierOptions = useMemo(() => {
    const apiRates = (shippingRatesData?.rates || []).map((r) => ({
      id: `${r.courierCode}-${r.service}`.toLowerCase().replace(/\s+/g, '-'),
      courierCode: r.courierCode,
      courierService: r.service,
      name: `${r.courierName} (${r.service})`,
      etd: r.etd || '1-3 business days',
      price: r.cost,
      description:
        r.description || `Shipped from ${shippingRatesData?.origin || 'Malang City'}`,
    }));

    return [
      ...apiRates,
      {
        id: 'pickup',
        courierCode: 'pickup',
        courierService: 'SELF_PICKUP',
        name: 'Self Pick-up at Boutique',
        etd: 'Ready in 1 hour',
        price: 0,
        description: 'BabyShalls Boutique, Citraland Puncak Tidar Blok HH-26 Malang',
      },
    ];
  }, [shippingRatesData]);

  useEffect(() => {
    if (isRatesLoading) return;
    if (courierOptions.length > 0 && !courierOptions.some((c) => c.id === selectedCourier)) {
      setSelectedCourier(courierOptions[0].id);
    }
  }, [courierOptions, selectedCourier, isRatesLoading]);

  const currentCourier = courierOptions.find((c) => c.id === selectedCourier) || courierOptions[0];
  const shippingFee = currentCourier ? currentCourier.price : 0;
  const calculatedGrandTotal = Math.max(0, subtotal + shippingFee - discountAmount);

  // Re-validate applied coupon whenever subtotal or shippingFee changes
  useEffect(() => {
    if (!appliedCouponCode) return;
    let cancelled = false;

    const revalidate = async () => {
      try {
        const res = await apiClient.post<{ success: boolean; data: ValidateCouponResult }>(
          '/coupons/validate',
          {
            code: appliedCouponCode,
            subtotal,
            shippingCost: shippingFee,
          }
        );
        if (cancelled) return;
        const result = res.data.data;
        setDiscountAmount(result.discountAmount);
        setCouponStatusMsg(
          `Coupon ${result.coupon.code} applied (-${formatIDR(result.discountAmount)}).`
        );
        setCouponErrorMsg('');
      } catch (err: unknown) {
        if (cancelled) return;
        setAppliedCouponCode(null);
        setDiscountAmount(0);
        setCouponStatusMsg('');
        setCouponErrorMsg(extractApiError(err, 'Coupon is no longer valid for this order.'));
      }
    };

    void revalidate();
    return () => {
      cancelled = true;
    };
  }, [appliedCouponCode, subtotal, shippingFee]);

  const handleApplyCoupon = async () => {
    setCouponErrorMsg('');
    setCouponStatusMsg('');
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setCouponErrorMsg('Please enter a coupon code.');
      return;
    }
    try {
      const res = await validateCouponMutation.mutateAsync({
        code,
        subtotal,
        shippingCost: shippingFee,
      });
      setAppliedCouponCode(res.coupon.code);
      setDiscountAmount(res.discountAmount);
      setCouponStatusMsg(`Coupon ${res.coupon.code} applied (-${formatIDR(res.discountAmount)}).`);
    } catch (err: unknown) {
      setAppliedCouponCode(null);
      setDiscountAmount(0);
      setCouponErrorMsg(extractApiError(err, 'Invalid coupon code.'));
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCouponCode(null);
    setDiscountAmount(0);
    setCouponStatusMsg('');
    setCouponErrorMsg('');
    setCouponInput('');
  };

  const handlePayOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthChecked || submitLockRef.current || isSubmitting || createOrderMutation.isPending) {
      return;
    }
    setErrorMsg('');

    if (items.length === 0) {
      setErrorMsg('Your shopping bag is empty.');
      return;
    }

    if (isRatesLoading) {
      setErrorMsg('Please wait while we finish calculating shipping rates.');
      return;
    }

    if (!recipientName.trim() || !recipientPhone.trim()) {
      setErrorMsg('Please complete recipient name and WhatsApp phone number.');
      return;
    }

    if (currentCourier.courierCode !== 'pickup') {
      if (addressLine.trim().length < 5) {
        setErrorMsg('Please provide a complete shipping address (at least 5 characters).');
        return;
      }
      if (!selectedRegion?.rajaongkirId) {
        setErrorMsg('Please select a shipping destination district from the dropdown.');
        return;
      }
    }

    submitLockRef.current = true;
    setIsSubmitting(true);

    try {
      const deliveryAddress =
        currentCourier.courierCode === 'pickup'
          ? 'BabyShalls Boutique Citraland Puncak Tidar Blok HH-26 Malang'
          : `${addressLine.trim()}, ${city.trim()} ${postalCode.trim()}`.trim();

      const destinationId =
        currentCourier.courierCode === 'pickup'
          ? undefined
          : selectedRegion?.rajaongkirId || undefined;

      const orderPayload: CreateOrderPayload = {
        items: items.map((i) => ({
          productId: i.product.id,
          quantity: i.quantity,
        })),
        shippingAddress: {
          recipientName: recipientName.trim(),
          phone: recipientPhone.trim(),
          email: recipientEmail.trim() || undefined,
          address: deliveryAddress,
          city: city.trim() || 'Kota Malang',
          postalCode: postalCode.trim() || undefined,
          destinationId,
          isGift,
          giftNote: isGift && giftNote.trim() ? giftNote.trim() : undefined,
          orderNotes: orderNotes.trim() || undefined,
        },
        destinationId,
        courierCode: currentCourier.courierCode,
        courierService: currentCourier.courierService,
        shippingCost: shippingFee,
        couponCode: appliedCouponCode,
        isGift,
        giftNote: isGift && giftNote.trim() ? giftNote.trim() : undefined,
        orderNotes: orderNotes.trim() || undefined,
      };

      const fingerprint = canonicalFingerprint(orderPayload);
      let idempotencyKey = getOrCreateScopedIdempotencyKey(
        CHECKOUT_IDEM_STORAGE_KEY,
        'order',
        fingerprint
      );

      let created: Awaited<ReturnType<typeof createOrderMutation.mutateAsync>> | null = null;
      const retryDelays = [1200, 2500];

      for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
        try {
          created = await createOrderMutation.mutateAsync({
            ...orderPayload,
            idempotencyKey,
          });
          break;
        } catch (err: unknown) {
          const meta = extractErrorMeta(err);
          if (meta.status === 409 && meta.code === 'IDEMPOTENCY_IN_PROGRESS' && attempt < retryDelays.length) {
            await sleep(retryDelays[attempt]);
            continue;
          }
          if (meta.status === 422 && meta.code === 'IDEMPOTENCY_CONFLICT') {
            idempotencyKey = rotateScopedIdempotencyKey(
              CHECKOUT_IDEM_STORAGE_KEY,
              'order',
              fingerprint
            );
          }
          throw err;
        }
      }

      if (!created) {
        throw new Error('Failed to create order. Please try again.');
      }

      clearScopedIdempotencyKey(CHECKOUT_IDEM_STORAGE_KEY);
      void queryClient.invalidateQueries({ queryKey: ['account-orders'] });

      const isAlreadyPaid = created.grandTotal === 0 || created.status === 'PAID';

      const snapshotOrder = {
        orderId: created.orderNumber,
        customerName: recipientName.trim(),
        customerPhone: recipientPhone.trim(),
        customerEmail: recipientEmail.trim(),
        deliveryMethod: currentCourier.name,
        deliveryAddress,
        paymentMethod: created.grandTotal === 0 ? 'Free Promo' : 'Midtrans Snap',
        status: isAlreadyPaid ? 'PAID' : 'PENDING',
        courier: currentCourier.name,
        items: items.map((i) => ({
          productId: i.product.id,
          title: i.product.title,
          price: i.product.price,
          quantity: i.quantity,
          coverImage: i.product.coverImage,
        })),
        subtotal,
        shippingFee: created.shippingCost,
        discountAmount: created.discountAmount,
        totalAmount: created.grandTotal,
        createdAt: new Date().toISOString(),
      };

      if (typeof window !== 'undefined') {
        try {
          const existing = localStorage.getItem('babyshalls_orders');
          const parsed = existing ? JSON.parse(existing) : [];
          parsed.unshift(snapshotOrder);
          localStorage.setItem('babyshalls_orders', JSON.stringify(parsed));
        } catch {
          // ignore local snapshot write error
        }
      }

      clearCart();

      if (isAlreadyPaid) {
        router.push(`/order-success/${encodeURIComponent(created.orderNumber)}?status=paid`);
        return;
      }

      const snapMode = openMidtransSnap(created.snapToken, created.redirectUrl, {
        onSuccess: () => {
          router.push(`/order-success/${encodeURIComponent(created.orderNumber)}?status=paid`);
        },
        onPending: () => {
          router.push(`/order-success/${encodeURIComponent(created.orderNumber)}?status=pending`);
        },
        onClose: () => {
          router.push(`/order-success/${encodeURIComponent(created.orderNumber)}?status=pending`);
        },
        onError: () => {
          setErrorMsg(
            'Midtrans payment processing failed. Your order has been saved as PENDING in Order History.'
          );
        },
      });

      if (snapMode === 'redirect' || snapMode === 'unavailable') {
        router.push(`/order-success/${encodeURIComponent(created.orderNumber)}?status=pending`);
      }
    } catch (err: unknown) {
      setErrorMsg(extractErrorMeta(err).message);
    } finally {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  if (!isAuthChecked) {
    return (
      <div className="min-h-screen bg-[#FFF6EA] flex items-center justify-center font-sans">
        <div className="flex items-center gap-2 text-xs text-[#7A5644]">
          <Loader2 className="w-4 h-4 animate-spin text-[#B05A26]" />
          <span>Verifying account session...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFF6EA] flex flex-col font-sans">
      {/* Checkout Header */}
      <header className="bg-white border-b border-[#F2E4D6] py-4 px-6 sm:px-12 sticky top-0 z-40">
        <div className="max-w-[1200px] mx-auto flex items-center justify-between">
          {/* Brand Logo */}
          <Link href="/" className="inline-block relative py-0.5" aria-label="BabyShalls Home">
            <div className="relative w-[105px] sm:w-[125px] h-[38px] sm:h-[44px]">
              <Image
                src="/images/brand/babyshalls-logo.webp"
                alt="Baby Shall's"
                fill
                sizes="(max-width: 640px) 105px, 125px"
                priority
                className="object-contain object-left"
              />
            </div>
          </Link>

          {/* Steps Stepper */}
          <div className="hidden md:flex items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5 text-[#2A6E37] font-medium">
              <span className="w-5 h-5 rounded-full bg-[#DDF1E5] text-[#2A6E37] flex items-center justify-center text-[10px]">
                ✓
              </span>
              <span>Cart</span>
            </div>
            <div className="w-10 h-0.5 bg-[#B05A26]"></div>
            <div className="flex items-center gap-1.5 text-[#B05A26] font-semibold">
              <span className="w-5 h-5 rounded-full bg-[#B05A26] text-white flex items-center justify-center text-[10px]">
                2
              </span>
              <span>Checkout</span>
            </div>
            <div className="w-10 h-0.5 bg-[#E6D2C0]"></div>
            <div className="flex items-center gap-1.5 text-[#7A5644]">
              <span className="w-5 h-5 rounded-full bg-[#FFF6EA] border border-[#E6D2C0] text-[#7A5644] flex items-center justify-center text-[10px]">
                3
              </span>
              <span>Payment</span>
            </div>
          </div>

          {/* Need help WA link */}
          <a
            href="https://wa.me/6281234567890?text=Hello%20BabyShalls%20Admin,%20I%20need%20assistance%20with%20checkout"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B05A26] hover:underline"
          >
            <MessageCircle className="w-4 h-4 text-[#2A6E37]" />
            <span>Need help?</span>
          </a>
        </div>
      </header>

      <TombolKembali fallbackUrl="/shop" label="Back to Shopping" />

      {/* Main Content */}
      <main className="py-8 sm:py-12 flex-1">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8">

          {errorMsg && (
            <div className="mb-6 p-4 bg-[#FDF0ED] border border-[#C0392B] rounded-[2px] text-xs text-[#C0392B] font-medium">
              {errorMsg}
            </div>
          )}

          <div className="flex flex-col lg:flex-row gap-8 lg:gap-10 items-start">

            {/* Left Column (Forms) */}
            <div className="flex-1 w-full flex flex-col gap-6">

              {/* 1. Shipping Address (Saved Profile Addresses + Manual Fallback) */}
              <CheckoutAddressSection
                savedAddresses={savedAddresses}
                isAddressesLoading={isAddressesLoading}
                addressMode={addressMode}
                selectedAddressId={selectedAddressId}
                onSelectSavedAddress={applySavedAddress}
                onSwitchToManual={handleSwitchToManual}
                onSwitchToSaved={handleSwitchToSaved}
                recipientName={recipientName}
                onRecipientNameChange={setRecipientName}
                recipientPhone={recipientPhone}
                onRecipientPhoneChange={setRecipientPhone}
                recipientEmail={recipientEmail}
                onRecipientEmailChange={setRecipientEmail}
                addressLine={addressLine}
                onAddressLineChange={setAddressLine}
                city={city}
                onCityChange={setCity}
                postalCode={postalCode}
                onPostalCodeChange={setPostalCode}
                regionQuery={regionQuery}
                onRegionQueryChange={(val) => {
                  setPendingAddressMatch(null);
                  setRegionQuery(val);
                }}
                selectedRegion={selectedRegion}
                regionOptions={regionOptions}
                isRegionsLoading={isRegionsLoading}
                isRegionDropdownOpen={isRegionDropdownOpen}
                onRegionDropdownOpenChange={setIsRegionDropdownOpen}
                onSelectRegion={(reg) => {
                  setPendingAddressMatch(null);
                  setSelectedRegion(reg);
                  setRegionQuery(reg.searchLabel);
                  if (addressMode === 'manual') {
                    setCity(reg.cityName);
                    if (reg.postalCode) setPostalCode(reg.postalCode);
                  }
                }}
              />

              {/* 2. Shipping Option (Malang Origin Multi-Courier) */}
              <div className="bg-white p-6 sm:p-7 border border-[#F2E4D6] rounded-[2px]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                  <h2 className="text-lg font-medium text-[#4A2A1C] flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#FFF6EA] text-[#B05A26] text-xs font-bold flex items-center justify-center">
                      2
                    </span>
                    <span>Shipping Option</span>
                  </h2>
                  <span className="text-[11px] text-[#7A5644] bg-[#FFF6EA] border border-[#E6D2C0] px-2.5 py-1 rounded-[2px]">
                    Origin: <strong>{shippingRatesData?.origin || 'Malang City'}</strong> · Weight: <strong>{totalWeightGrams}g</strong>
                  </span>
                </div>

                {isRatesLoading && (
                  <div className="mb-3 p-3 bg-[#FFFBF5] border border-[#E6D2C0] rounded-[2px] text-xs text-[#7A5644] flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-[#B05A26]" />
                    <span>Calculating shipping rates from Malang...</span>
                  </div>
                )}

                {isRatesError && (
                  <div className="mb-3 p-3 bg-[#FDF0ED] border border-[#F5C2B8] rounded-[2px] text-xs text-[#C0392B] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>Could not load automated courier rates. You can still choose Self Pick-up or retry.</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => refetchRates()}
                      className="px-2.5 py-1 bg-white border border-[#C0392B] text-[#C0392B] font-semibold rounded-[2px] hover:bg-[#C0392B] hover:text-white transition-colors shrink-0 cursor-pointer"
                    >
                      Retry
                    </button>
                  </div>
                )}

                <div className="flex flex-col gap-3">
                  {courierOptions.map((courier) => {
                    const isSelected = selectedCourier === courier.id;
                    return (
                      <label
                        key={courier.id}
                        className={`p-4 border rounded-[2px] flex items-start justify-between gap-4 cursor-pointer transition-all ${
                          isSelected
                            ? 'border-[#B05A26] bg-[#FFFBF5]'
                            : 'border-[#E6D2C0] bg-white hover:border-[#B05A26]'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <input
                            type="radio"
                            name="courier_option"
                            checked={isSelected}
                            onChange={() => setSelectedCourier(courier.id)}
                            className="mt-1 w-4 h-4 text-[#B05A26] border-[#C9B3A5] focus:ring-[#B05A26]"
                          />
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-sm text-[#4A2A1C]">
                                {courier.name}
                              </span>
                              <span className="text-[11px] text-[#7A5644] bg-[#FFF6EA] px-2 py-0.5 rounded-[2px]">
                                {courier.etd}
                              </span>
                            </div>
                            <p className="text-xs text-[#7A5644] mt-1">
                              {courier.description}
                            </p>
                          </div>
                        </div>

                        <span className="font-semibold text-sm text-[#4A2A1C] shrink-0">
                          {courier.price === 0 ? 'FREE' : formatIDR(courier.price)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* 3. Gift Wrapping & Order Notes */}
              <div className="bg-white p-6 sm:p-7 border border-[#F2E4D6] rounded-[2px]">
                <h2 className="text-lg font-medium text-[#4A2A1C] flex items-center gap-2 mb-5">
                  <span className="w-6 h-6 rounded-full bg-[#FFF6EA] text-[#B05A26] text-xs font-bold flex items-center justify-center">
                    3
                  </span>
                  <span>Gift Wrapping &amp; Order Notes</span>
                </h2>

                {/* Gift Wrap Toggle */}
                <div className="flex items-center justify-between pb-4 border-b border-[#F2E4D6] mb-4">
                  <div className="flex items-center gap-3">
                    <Gift className="w-5 h-5 text-[#B05A26]" />
                    <div>
                      <p className="text-sm font-semibold text-[#4A2A1C]">
                        Complimentary Gift Wrapping &amp; Greeting Card
                      </p>
                      <p className="text-xs text-[#7A5644]">
                        Wrapped in aesthetic kraft paper &amp; signature BabyShalls ribbon (Free Promo)
                      </p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isGift}
                      onChange={(e) => setIsGift(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-[#E6D2C0] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-[#E6D2C0] after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#B05A26]"></div>
                  </label>
                </div>

                {isGift && (
                  <div className="mb-4">
                    <label className="block text-xs text-[#7A5644] font-medium mb-1">
                      Personalized Message for Gift Card
                    </label>
                    <textarea
                      rows={3}
                      value={giftNote}
                      onChange={(e) => setGiftNote(e.target.value)}
                      placeholder="e.g. Happy 3rd Birthday Kenzo! Wishing you joyful learning and big smiles."
                      className="w-full text-xs px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs text-[#7A5644] font-medium mb-1">
                    Special Instructions for Seller (Optional)
                  </label>
                  <input
                    type="text"
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder="e.g. Please include a BabyShalls bookmark or deliver before 4:00 PM"
                    className="w-full text-xs px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
                  />
                </div>
              </div>

            </div>

            {/* Right Column: Order Summary */}
            <CheckoutSummaryCard
              items={items}
              couponInput={couponInput}
              onCouponInputChange={setCouponInput}
              onApplyCoupon={handleApplyCoupon}
              onRemoveCoupon={handleRemoveCoupon}
              isCouponPending={validateCouponMutation.isPending}
              couponStatusMsg={couponStatusMsg}
              couponErrorMsg={couponErrorMsg}
              subtotal={subtotal}
              courierName={currentCourier.name}
              shippingFee={shippingFee}
              discountAmount={discountAmount}
              appliedCouponCode={appliedCouponCode}
              isGift={isGift}
              calculatedGrandTotal={calculatedGrandTotal}
              isRatesLoading={isRatesLoading}
              isSubmitting={isSubmitting || createOrderMutation.isPending}
              onPayOrder={handlePayOrder}
            />

          </div>
        </div>
      </main>
    </div>
  );
}
