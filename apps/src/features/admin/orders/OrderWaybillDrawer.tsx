'use client';

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import type { AdminOrder } from '@/hooks/useAdminDashboard';
import { useSetOrderWaybill } from '@/hooks/useShipping';
import { extractApiError, extractApiFieldErrors } from '@/lib/axios';
import { AdminDrawer } from '@/components/admin/ui/AdminDrawer';
import { AdminField } from '@/components/admin/ui/AdminField';
import { useAdminI18n } from '@/features/admin/i18n/AdminPreferencesContext';
import { COURIER_OPTIONS } from './constants';

interface OrderWaybillDrawerProps {
  order: AdminOrder | null;
  onClose: () => void;
}

export function OrderWaybillDrawer({ order, onClose }: OrderWaybillDrawerProps) {
  return <OrderWaybillDrawerForm key={order?.id ?? 'closed'} order={order} onClose={onClose} />;
}

function OrderWaybillDrawerForm({ order, onClose }: OrderWaybillDrawerProps) {
  const { t } = useAdminI18n();
  const setWaybillMutation = useSetOrderWaybill();
  const [courier, setCourier] = useState((order?.courierCode || 'wahana').toLowerCase());
  const [service, setService] = useState(order?.courierService || 'Reguler');
  const [waybillInput, setWaybillInput] = useState(order?.waybillNumber || '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;

    const cleanWaybill = waybillInput.trim().toUpperCase();
    const nextErrors: Record<string, string> = {};
    if (!courier.trim()) {
      nextErrors.courierCode = 'Shipping courier is required.';
    }
    if (!cleanWaybill) {
      nextErrors.waybillNumber = 'Waybill number is required.';
    } else if (/\s/.test(cleanWaybill)) {
      nextErrors.waybillNumber = 'Waybill number cannot contain spaces.';
    } else if (cleanWaybill.length < 4) {
      nextErrors.waybillNumber = 'Waybill number must be at least 4 characters.';
    } else if (courier === 'wahana' && !/^[A-Z0-9]{8,}$/.test(cleanWaybill)) {
      nextErrors.waybillNumber =
        'Wahana Express requires at least 8 alphanumeric characters without spaces.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    try {
      await setWaybillMutation.mutateAsync({
        orderId: order.id,
        courierCode: courier,
        courierService: service.trim() || undefined,
        waybillNumber: cleanWaybill,
      });
      toast.success(t('orders.toast.waybillSaved'));
      onClose();
    } catch (err) {
      const apiFields = extractApiFieldErrors(err);
      if (Object.keys(apiFields).length > 0) setErrors(apiFields);
      toast.error(extractApiError(err, t('orders.toast.waybillFailed')));
    }
  };

  return (
    <AdminDrawer
      isOpen={Boolean(order)}
      onClose={onClose}
      title={`Enter Shipping Waybill ${order?.orderNumber || ''}`}
      subtitle="Save the courier tracking number (Wahana Express requires min. 8 alphanumeric characters)."
      width="md"
    >
      {order && (
        <form onSubmit={(e) => void handleSave(e)} className="space-y-4 text-xs">
          <AdminField label="Shipping Courier" required error={errors.courierCode}>
            <select
              value={courier}
              onChange={(e) => {
                setCourier(e.target.value);
                setErrors((prev) => ({ ...prev, courierCode: '', waybillNumber: '' }));
              }}
              className="w-full h-10 px-3 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
            >
              {COURIER_OPTIONS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </AdminField>

          <AdminField label="Courier Service" hint="Optional service tier (e.g., Normal, REG, EZ)">
            <input
              type="text"
              value={service}
              onChange={(e) => setService(e.target.value)}
              placeholder="Normal / REG / EZ"
              className="w-full h-10 px-3.5 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
            />
          </AdminField>

          <AdminField
            label="Waybill Number"
            required
            error={errors.waybillNumber}
            hint={
              courier === 'wahana'
                ? 'Wahana Express validation: minimum 8 alphanumeric characters without spaces.'
                : 'Minimum 4 characters without spaces.'
            }
          >
            <input
              type="text"
              required
              value={waybillInput}
              onChange={(e) => {
                setWaybillInput(e.target.value.toUpperCase());
                setErrors((prev) => ({ ...prev, waybillNumber: '' }));
              }}
              placeholder={courier === 'wahana' ? 'e.g. 12345678' : 'Enter waybill number'}
              className={`w-full h-10 px-3.5 font-mono uppercase bg-white border rounded-md text-[#4A2A1C] focus:outline-none ${errors.waybillNumber
                  ? 'border-[#C0392B]'
                  : 'border-[#E6D2C0] focus:border-[#B05A26]'
                }`}
            />
          </AdminField>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#F2E4D6]">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-md border border-[#E6D2C0] font-semibold text-[#7A5644] hover:text-[#4A2A1C] cursor-pointer"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={setWaybillMutation.isPending}
              className="h-10 px-5 rounded-md bg-[#B05A26] hover:bg-[#8E431A] text-white font-semibold cursor-pointer disabled:opacity-60"
            >
              {setWaybillMutation.isPending ? t('common.saving') : t('orders.drawer.saveWaybill')}
            </button>
          </div>
        </form>
      )}
    </AdminDrawer>
  );
}

