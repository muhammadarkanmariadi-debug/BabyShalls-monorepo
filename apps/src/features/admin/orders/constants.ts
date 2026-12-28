import type { AdminOrder } from '@/hooks/useAdminDashboard';

export const WAYBILL_COURIER_OPTIONS = [
  { label: 'J&T Express (jnt)', value: 'jnt' },
  { label: 'JNE (jne)', value: 'jne' },
  { label: 'Wahana Express (wahana)', value: 'wahana' },
  { label: 'Lion Parcel (lion)', value: 'lion' },
];

export const COURIER_OPTIONS = [
  ...WAYBILL_COURIER_OPTIONS,
  { label: 'Self Pickup (pickup)', value: 'pickup' },
];

export interface CourierServiceOption {
  value: string;
  label: string;
}

export const COURIER_SERVICE_OPTIONS: Record<string, CourierServiceOption[]> = {
  jnt: [
    { value: 'EZ', label: 'EZ — Regular' },
    { value: 'ECO', label: 'ECO — Economy' },
    { value: 'J&T Cargo', label: 'J&T Cargo — Cargo' },
  ],
  jne: [
    { value: 'REG', label: 'REG — Regular' },
    { value: 'OKE', label: 'OKE — Economy' },
    { value: 'CTC', label: 'CTC — City Courier' },
    { value: 'JTR', label: 'JTR — Trucking / Cargo' },
  ],
  wahana: [
    { value: 'Ekonomis', label: 'Ekonomis — Economy' },
    { value: 'Express', label: 'Express — Regular' },
    { value: 'Normal', label: 'Normal — Standard' },
    { value: 'Kargo', label: 'Kargo — Cargo' },
  ],
  lion: [
    { value: 'REGPACK', label: 'REGPACK — Regular' },
    { value: 'JAGOPACK', label: 'JAGOPACK — Economy' },
    { value: 'BIGPACK', label: 'BIGPACK — Cargo' },
  ],
};

export function getDefaultServiceForCourier(courierCode: string): string {
  const options = COURIER_SERVICE_OPTIONS[courierCode.trim().toLowerCase()];
  return options?.[0]?.value ?? '';
}

export function getOrderCustomerName(ord: AdminOrder): string {
  return (
    ord.shippingAddress?.recipientName ||
    ord.shippingAddress?.receiverName ||
    ord.user?.name ||
    '-'
  );
}
