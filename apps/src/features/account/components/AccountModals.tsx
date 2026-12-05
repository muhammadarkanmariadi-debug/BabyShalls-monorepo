'use client';

import React from 'react';
import toast from 'react-hot-toast';
import type { AccountAddress, AccountProfile } from '@/hooks/useAccount';
import { AddressFormModal } from './AddressFormModal';
import { DeleteAddressModal } from './DeleteAddressModal';
import { EmailChangeModal } from './EmailChangeModal';
import { LogoutConfirmModal } from './LogoutConfirmModal';
import { OrderTrackingModal } from './OrderTrackingModal';

interface AccountModalsProps {
  profileData: AccountProfile | undefined;
  isEmailModalOpen: boolean;
  onCloseEmailModal: () => void;
  isAddressModalOpen: boolean;
  onCloseAddressModal: () => void;
  addressToEdit: AccountAddress | null;
  addressToDelete: AccountAddress | null;
  onCloseDeleteAddress: () => void;
  isDeletingAddress: boolean;
  onConfirmDeleteAddress: () => Promise<void>;
  isLogoutModalOpen: boolean;
  onCloseLogoutModal: () => void;
  onConfirmLogout: () => void;
  selectedTrackingOrder: string | null;
  onCloseTrackingOrder: () => void;
}

export function AccountModals({
  profileData,
  isEmailModalOpen,
  onCloseEmailModal,
  isAddressModalOpen,
  onCloseAddressModal,
  addressToEdit,
  addressToDelete,
  onCloseDeleteAddress,
  isDeletingAddress,
  onConfirmDeleteAddress,
  isLogoutModalOpen,
  onCloseLogoutModal,
  onConfirmLogout,
  selectedTrackingOrder,
  onCloseTrackingOrder,
}: AccountModalsProps) {
  return (
    <>
      <EmailChangeModal
        isOpen={isEmailModalOpen}
        onClose={onCloseEmailModal}
        currentEmail={profileData?.email || ''}
        onSuccess={(newEmail) => {
          toast.success(`Account email updated to ${newEmail}`);
        }}
      />

      <AddressFormModal
        isOpen={isAddressModalOpen}
        onClose={onCloseAddressModal}
        addressToEdit={addressToEdit}
        defaultReceiverName={profileData?.name || ''}
        defaultPhone={profileData?.phone || ''}
        onSuccess={(msg) => toast.success(msg)}
      />

      <DeleteAddressModal
        isOpen={Boolean(addressToDelete)}
        onClose={onCloseDeleteAddress}
        address={addressToDelete}
        isDeleting={isDeletingAddress}
        onConfirm={onConfirmDeleteAddress}
      />

      <LogoutConfirmModal
        isOpen={isLogoutModalOpen}
        onClose={onCloseLogoutModal}
        onConfirm={onConfirmLogout}
      />

      <OrderTrackingModal
        isOpen={Boolean(selectedTrackingOrder)}
        onClose={onCloseTrackingOrder}
        orderNumber={selectedTrackingOrder}
      />
    </>
  );
}

