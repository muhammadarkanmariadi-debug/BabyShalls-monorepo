'use client';

import React, { useState } from 'react';
import {
  Plus,
  MapPin,
  Edit2,
  Trash2,
  Loader2,
  Check,
} from 'lucide-react';
import {
  useUpdateAccountAddress,
  type AccountAddress,
} from '@/hooks/useAccount';
import type { ToastState } from './ToastNotification';

interface AddressesTabProps {
  addresses: AccountAddress[];
  isLoading: boolean;
  onAddNew: () => void;
  onEdit: (addr: AccountAddress) => void;
  onDelete: (addr: AccountAddress) => void;
  onToast: (toast: ToastState) => void;
}

export const AddressesTab: React.FC<AddressesTabProps> = ({
  addresses,
  isLoading,
  onAddNew,
  onEdit,
  onDelete,
  onToast,
}) => {
  const updateAddressMutation = useUpdateAccountAddress();
  const [settingDefaultId, setSettingDefaultId] = useState<string | null>(null);

  const handleSetDefault = async (addr: AccountAddress) => {
    setSettingDefaultId(addr.id);
    try {
      await updateAddressMutation.mutateAsync({
        id: addr.id,
        isDefault: true,
      });
      onToast({
        type: 'success',
        message: `"${addr.label === 'Rumah' ? 'Home' : addr.label}" set as your default delivery address.`,
      });
    } catch {
      onToast({
        type: 'error',
        message: 'Failed to set default address. Please try again.',
      });
    } finally {
      setSettingDefaultId(null);
    }
  };

  return (
    <div className="bg-white border border-[#F2E4D6] rounded-md shadow-xs overflow-hidden">
      {/* Shopee-Style Header */}
      <div className="px-6 py-5 border-b border-[#F2E4D6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-lg font-bold text-[#4A2A1C]">
            My Addresses
          </h1>
          <p className="text-xs text-[#7A5644] mt-0.5">
            Manage delivery addresses for books, educational toys, and gift hampers
          </p>
        </div>

        <button
          type="button"
          onClick={onAddNew}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold rounded-md transition-colors cursor-pointer shadow-xs self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Address</span>
        </button>
      </div>

      {/* Address Rows */}
      <div className="px-6 py-2">
        {isLoading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-[#7A5644]">
            <Loader2 className="w-6 h-6 text-[#B05A26] animate-spin" />
            <span>Loading saved addresses...</span>
          </div>
        ) : addresses.length > 0 ? (
          <div className="divide-y divide-[#F2E4D6]">
            {addresses.map((addr) => {
              const displayLabel = addr.label === 'Rumah' ? 'Home' : addr.label;
              const isUpdatingThis = settingDefaultId === addr.id;

              return (
                <div
                  key={addr.id}
                  className="py-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                >
                  {/* Left: Recipient & Full Address */}
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-[#4A2A1C]">
                        {addr.receiverName}
                      </span>
                      <span className="text-[#E6D2C0]">|</span>
                      <span className="text-xs text-[#7A5644]">
                        {addr.receiverPhone}
                      </span>
                    </div>

                    <p className="text-xs text-[#4A2A1C] leading-relaxed max-w-xl">
                      {addr.streetAddress}
                    </p>
                    <p className="text-xs text-[#7A5644]">
                      {addr.subdistrict}, {addr.city}, {addr.postalCode}
                    </p>

                    <div className="pt-1 flex flex-wrap items-center gap-2">
                      {addr.isDefault && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#DDF1E5] text-[#2A6E37] border border-[#A7DBB8] text-[11px] font-semibold">
                          <Check className="w-3 h-3" />
                          <span>Default</span>
                        </span>
                      )}
                      <span className="px-2.5 py-0.5 rounded bg-[#FFF6EA] text-[#B05A26] border border-[#E6D2C0] text-[11px] font-medium">
                        {displayLabel}
                      </span>
                    </div>
                  </div>

                  {/* Right: Shopee-Style Actions */}
                  <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2.5 shrink-0">
                    <div className="flex items-center gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => onEdit(addr)}
                        className="inline-flex items-center gap-1 text-[#B05A26] hover:text-[#8E431A] hover:underline font-medium cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>

                      {!addr.isDefault && (
                        <button
                          type="button"
                          onClick={() => onDelete(addr)}
                          className="inline-flex items-center gap-1 text-[#C0392B] hover:underline font-medium cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={addr.isDefault || isUpdatingThis}
                      onClick={() => handleSetDefault(addr)}
                      className={`px-3.5 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                        addr.isDefault
                          ? 'border-[#F2E4D6] text-[#C9B3A5] bg-[#FFFBF5] cursor-not-allowed'
                          : 'border-[#E6D2C0] text-[#4A2A1C] hover:border-[#B05A26] hover:text-[#B05A26] hover:bg-[#FFFBF5] cursor-pointer'
                      }`}
                    >
                      {isUpdatingThis ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Loader2 className="w-3 h-3 animate-spin" />
                          <span>Updating...</span>
                        </span>
                      ) : (
                        'Set as Default'
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-12 text-center">
            <div className="w-12 h-12 rounded-full bg-[#FFF6EA] border border-[#E6D2C0] text-[#B05A26] flex items-center justify-center mx-auto mb-3">
              <MapPin className="w-5 h-5" />
            </div>
            <h3 className="font-heading text-sm font-bold text-[#4A2A1C] mb-1">
              No Saved Addresses Yet
            </h3>
            <p className="text-xs text-[#7A5644] mb-4 max-w-sm mx-auto">
              Add your home or gift delivery address so checkout is faster next time.
            </p>
            <button
              type="button"
              onClick={onAddNew}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold rounded-md transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Your First Address</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
