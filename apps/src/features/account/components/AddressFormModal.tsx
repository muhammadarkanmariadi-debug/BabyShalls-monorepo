'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, Loader2, MapPin, X } from 'lucide-react';
import {
  AccountAddress,
  useCreateAccountAddress,
  useUpdateAccountAddress,
} from '@/hooks/useAccount';
import { AddressFormFields } from './AddressFormFields';

interface AddressFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  addressToEdit: AccountAddress | null;
  defaultReceiverName?: string;
  defaultPhone?: string;
  onSuccess?: (message: string) => void;
}

export const AddressFormModal: React.FC<AddressFormModalProps> = ({
  isOpen,
  onClose,
  addressToEdit,
  defaultReceiverName = '',
  defaultPhone = '',
  onSuccess,
}) => {
  const [label, setLabel] = useState('Home');
  const [receiverName, setReceiverName] = useState('');
  const [receiverPhone, setReceiverPhone] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [city, setCity] = useState('Kota Malang');
  const [subdistrict, setSubdistrict] = useState('Klojen');
  const [postalCode, setPostalCode] = useState('65111');
  const [isDefault, setIsDefault] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const createMutation = useCreateAccountAddress();
  const updateMutation = useUpdateAccountAddress();

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      if (addressToEdit) {
        const normalizedLabel =
          addressToEdit.label === 'Rumah' ? 'Home' : addressToEdit.label || 'Home';
        setLabel(normalizedLabel);
        setReceiverName(addressToEdit.receiverName || '');
        setReceiverPhone(addressToEdit.receiverPhone || '');
        setStreetAddress(addressToEdit.streetAddress || '');
        setCity(addressToEdit.city || 'Kota Malang');
        setSubdistrict(addressToEdit.subdistrict || 'Klojen');
        setPostalCode(addressToEdit.postalCode || '65111');
        setIsDefault(Boolean(addressToEdit.isDefault));
      } else {
        setLabel('Home');
        setReceiverName(defaultReceiverName);
        setReceiverPhone(defaultPhone);
        setStreetAddress('');
        setCity('Kota Malang');
        setSubdistrict('Klojen');
        setPostalCode('65111');
        setIsDefault(false);
      }
      setErrorMsg('');
    });
    return () => {
      cancelled = true;
    };
  }, [addressToEdit, defaultReceiverName, defaultPhone, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!receiverName.trim()) {
      setErrorMsg('Recipient name is required.');
      return;
    }
    if (!receiverPhone.trim() || receiverPhone.trim().length < 8) {
      setErrorMsg('Recipient phone number must be at least 8 digits.');
      return;
    }
    if (!streetAddress.trim() || streetAddress.trim().length < 5) {
      setErrorMsg('Complete street address must be at least 5 characters.');
      return;
    }
    if (!city.trim() || !subdistrict.trim()) {
      setErrorMsg('City and district are required.');
      return;
    }

    const payload = {
      label: label.trim() || 'Home',
      receiverName: receiverName.trim(),
      receiverPhone: receiverPhone.trim(),
      streetAddress: streetAddress.trim(),
      city: city.trim(),
      subdistrict: subdistrict.trim(),
      postalCode: postalCode.trim(),
      isDefault,
    };

    try {
      if (addressToEdit) {
        await updateMutation.mutateAsync({ id: addressToEdit.id, ...payload });
        onSuccess?.('Shipping address updated successfully!');
      } else {
        await createMutation.mutateAsync(payload);
        onSuccess?.('New shipping address added successfully!');
      }
      onClose();
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } }; message?: string };
      setErrorMsg(apiErr?.response?.data?.error || apiErr?.message || 'Failed to save address.');
    }
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#4A2A1C]/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white border border-[#E6D2C0] rounded-md p-6 sm:p-7 max-w-lg w-full shadow-2xl relative text-left">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-[#7A5644] hover:text-[#4A2A1C] p-1 cursor-pointer transition-colors"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 mb-2">
          <MapPin className="w-5 h-5 text-[#B05A26]" />
          <h3 className="text-base font-semibold text-[#4A2A1C]">
            {addressToEdit ? 'Edit Shipping Address' : 'Add New Shipping Address'}
          </h3>
        </div>
        <p className="text-xs text-[#7A5644] mb-4">
          Please provide complete address details and an active phone number to ensure smooth book delivery.
        </p>

        {errorMsg && (
          <div className="mb-4 p-3 bg-[#FDF0ED] border border-[#F5C2B8] text-[#C0392B] text-xs rounded-[2px] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <AddressFormFields
            label={label}
            onLabelChange={setLabel}
            receiverName={receiverName}
            onReceiverNameChange={setReceiverName}
            receiverPhone={receiverPhone}
            onReceiverPhoneChange={setReceiverPhone}
            streetAddress={streetAddress}
            onStreetAddressChange={setStreetAddress}
            city={city}
            onCityChange={setCity}
            subdistrict={subdistrict}
            onSubdistrictChange={setSubdistrict}
            postalCode={postalCode}
            onPostalCodeChange={setPostalCode}
            isDefault={isDefault}
            onIsDefaultChange={setIsDefault}
          />

          <div className="pt-3 flex items-center justify-end gap-2 border-t border-[#F2E4D6]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-[#E6D2C0] text-[#7A5644] hover:bg-[#FFF6EA] font-medium rounded-[2px] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#B05A26] hover:bg-[#8E431A] text-white font-medium rounded-[2px] transition-colors cursor-pointer disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>{addressToEdit ? 'Save Changes' : 'Add Address'}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
