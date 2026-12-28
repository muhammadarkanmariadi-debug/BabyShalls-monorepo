'use client';

import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import type { AdminOrder } from '@/hooks/useAdminDashboard';
import { useSetOrderWaybill } from '@/hooks/useShipping';
import { extractApiError, extractApiFieldErrors } from '@/lib/axios';
import { AdminDrawer } from '@/components/admin/ui/AdminDrawer';
import { AdminField } from '@/components/admin/ui/AdminField';
import { useAdminI18n } from '@/features/admin/i18n/AdminPreferencesContext';
import {
  COURIER_SERVICE_OPTIONS,
  WAYBILL_COURIER_OPTIONS,
  getDefaultServiceForCourier,
} from './constants';

const CUSTOM_SERVICE_VALUE = '__CUSTOM__';

interface OrderWaybillDrawerProps {
  order: AdminOrder | null;
  onClose: () => void;
}

export function OrderWaybillDrawer({ order, onClose }: OrderWaybillDrawerProps) {
  return <OrderWaybillDrawerForm key={order?.id ?? 'closed'} order={order} onClose={onClose} />;
}

function resolveInitialCourier(raw?: string | null): string {
  const normalized = (raw || '').trim().toLowerCase();
  if (!normalized || normalized === 'pickup') return 'jnt';
  return normalized;
}

function OrderWaybillDrawerForm({ order, onClose }: OrderWaybillDrawerProps) {
  const { t } = useAdminI18n();
  const setWaybillMutation = useSetOrderWaybill();

  const initialCourier = resolveInitialCourier(order?.courierCode);
  const initialServiceOptions = COURIER_SERVICE_OPTIONS[initialCourier] || [];
  const rawInitialService = (order?.courierService || '').trim();
  const matchedPreset = initialServiceOptions.find(
    (opt) => opt.value.toLowerCase() === rawInitialService.toLowerCase()
  );

  const [courier, setCourier] = useState(initialCourier);
  const [selectedService, setSelectedService] = useState(
    matchedPreset
      ? matchedPreset.value
      : rawInitialService
        ? CUSTOM_SERVICE_VALUE
        : getDefaultServiceForCourier(initialCourier)
  );
  const [customService, setCustomService] = useState(matchedPreset ? '' : rawInitialService);
  const [waybillInput, setWaybillInput] = useState(order?.waybillNumber || '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const courierOptions = useMemo(() => {
    const exists = WAYBILL_COURIER_OPTIONS.some((c) => c.value === initialCourier);
    if (exists) return WAYBILL_COURIER_OPTIONS;
    return [
      ...WAYBILL_COURIER_OPTIONS,
      { label: `${initialCourier.toUpperCase()} (${initialCourier})`, value: initialCourier },
    ];
  }, [initialCourier]);

  const serviceOptions = COURIER_SERVICE_OPTIONS[courier] || [];
  const effectiveService =
    selectedService === CUSTOM_SERVICE_VALUE ? customService.trim() : selectedService.trim();

  const handleCourierChange = (nextCourier: string) => {
    setCourier(nextCourier);
    const nextDefault = getDefaultServiceForCourier(nextCourier);
    setSelectedService(nextDefault || CUSTOM_SERVICE_VALUE);
    setCustomService('');
    setErrors((prev) => ({ ...prev, courierCode: '', waybillNumber: '' }));
  };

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
        courierService: effectiveService || undefined,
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
      title={`${t('orders.drawer.waybillTitle')} ${order?.orderNumber || ''}`}
      subtitle="Select courier & service tier, then enter the tracking waybill number."
      width="md"
    >
      {order && (
        <form onSubmit={(e) => void handleSave(e)} className="space-y-4 text-xs">
          <AdminField label="Shipping Courier" required error={errors.courierCode}>
            <select
              value={courier}
              onChange={(e) => handleCourierChange(e.target.value)}
              className="w-full h-10 px-3 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
            >
              {courierOptions.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </AdminField>

          <AdminField
            label="Courier Service"
            hint="Auto-populated based on the selected courier."
          >
            <select
              value={selectedService}
              onChange={(e) => setSelectedService(e.target.value)}
              className="w-full h-10 px-3 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
            >
              {serviceOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
              <option value={CUSTOM_SERVICE_VALUE}>Other / Custom...</option>
            </select>
          </AdminField>

          {selectedService === CUSTOM_SERVICE_VALUE && (
            <AdminField label="Custom Service Name">
              <input
                type="text"
                value={customService}
                onChange={(e) => setCustomService(e.target.value)}
                placeholder="e.g. Special Service"
                className="w-full h-10 px-3.5 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
              />
            </AdminField>
          )}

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
              placeholder={t('orders.drawer.waybillPlaceholder')}
              className={`w-full h-10 px-3.5 font-mono uppercase bg-white border rounded-md text-[#4A2A1C] focus:outline-none ${
                errors.waybillNumber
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
