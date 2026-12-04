'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CartItem } from '@/types';
import {
  useAccountAddresses,
  useAccountProfile,
  type AccountAddress,
} from '@/hooks/useAccount';
import { RegionOption, useSearchRegions, useShippingRates } from '@/hooks/useShipping';
import type { CheckoutAddressMode } from '../components/CheckoutAddressSection';
import {
  type CheckoutCourierOption,
  mapShippingRatesToCouriers,
  normalizeCityKeyword,
  pickBestRegionMatch,
} from './checkout-address-utils';

export type { CheckoutCourierOption };

export function useCheckoutAddress({
  hasUserToken,
  items,
}: {
  hasUserToken: boolean;
  items: CartItem[];
}) {
  const { data: accountProfile } = useAccountProfile(hasUserToken);
  const {
    data: savedAddresses = [],
    isLoading: isAddressesLoading,
    isFetched: isAddressesFetched,
  } = useAccountAddresses(hasUserToken);

  const [addressMode, setAddressMode] = useState<CheckoutAddressMode>('manual');
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const hasInitializedAddressesRef = useRef(false);

  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('Kota Malang');
  const [postalCode, setPostalCode] = useState('65146');

  const [regionQuery, setRegionQuery] = useState('Malang');
  const [selectedRegion, setSelectedRegion] = useState<RegionOption | null>(null);
  const [isRegionDropdownOpen, setIsRegionDropdownOpen] = useState(false);
  const [pendingAddressMatch, setPendingAddressMatch] = useState<{
    address: AccountAddress;
    stage: 'subdistrict' | 'city';
  } | null>(null);
  const [selectedCourier, setSelectedCourier] = useState('pickup');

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
    if (!accountProfile) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setRecipientEmail((prev) => prev || accountProfile.email || '');
      if (addressMode === 'manual') {
        setRecipientName((prev) => prev || accountProfile.name || '');
        setRecipientPhone((prev) => prev || accountProfile.phone || '');
      }
    });
    return () => { cancelled = true; };
  }, [accountProfile, addressMode]);

  useEffect(() => {
    if (!isAddressesFetched || hasInitializedAddressesRef.current) return;
    hasInitializedAddressesRef.current = true;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      if (savedAddresses.length > 0) {
        const primary = savedAddresses.find((a) => a.isDefault) || savedAddresses[0];
        applySavedAddress(primary);
      } else {
        setAddressMode('manual');
      }
    });
    return () => { cancelled = true; };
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
    if (pendingAddressMatch && isRegionsLoading) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      if (pendingAddressMatch) {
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
          regionOptions.find((r) => r.searchLabel.toLowerCase().includes('malang')) ||
          regionOptions[0];
        setSelectedRegion(defaultRegion);
        setRegionQuery(defaultRegion.searchLabel);
        setCity(defaultRegion.cityName);
        if (defaultRegion.postalCode) setPostalCode(defaultRegion.postalCode);
      }
    });
    return () => { cancelled = true; };
  }, [regionOptions, isRegionsLoading, pendingAddressMatch, selectedRegion, addressMode, regionQuery]);

  const totalWeightGrams = useMemo(() => {
    const sum = items.reduce((acc, item) => acc + (item.product.weightInGrams || 300) * item.quantity, 0);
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

  const courierOptions = useMemo<CheckoutCourierOption[]>(
    () => mapShippingRatesToCouriers(shippingRatesData?.rates, shippingRatesData?.origin),
    [shippingRatesData]
  );

  useEffect(() => {
    if (isRatesLoading) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled && courierOptions.length > 0 && !courierOptions.some((c) => c.id === selectedCourier)) {
        setSelectedCourier(courierOptions[0].id);
      }
    });
    return () => { cancelled = true; };
  }, [courierOptions, selectedCourier, isRatesLoading]);

  const currentCourier = courierOptions.find((c) => c.id === selectedCourier) || courierOptions[0];

  return {
    savedAddresses, isAddressesLoading, addressMode, selectedAddressId,
    recipientName, setRecipientName, recipientPhone, setRecipientPhone,
    recipientEmail, setRecipientEmail, addressLine, setAddressLine,
    city, setCity, postalCode, setPostalCode, regionQuery,
    handleRegionQueryChange: (val: string) => {
      setPendingAddressMatch(null);
      setRegionQuery(val);
    },
    selectedRegion, regionOptions, isRegionsLoading, isRegionDropdownOpen, setIsRegionDropdownOpen,
    handleSelectRegion: (reg: RegionOption) => {
      setPendingAddressMatch(null);
      setSelectedRegion(reg);
      setRegionQuery(reg.searchLabel);
      if (addressMode === 'manual') {
        setCity(reg.cityName);
        if (reg.postalCode) setPostalCode(reg.postalCode);
      }
    },
    applySavedAddress, handleSwitchToManual, handleSwitchToSaved,
    totalWeightGrams, shippingRatesData, isRatesLoading, isRatesError, refetchRates,
    courierOptions, selectedCourier, setSelectedCourier, currentCourier,
    shippingFee: currentCourier ? currentCourier.price : 0,
  };
}
