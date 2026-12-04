import type { AdminOrder } from '@/hooks/useAdminDashboard';

export const COURIER_OPTIONS = [
  { label: 'Wahana Express (wahana)', value: 'wahana' },
  { label: 'JNE (jne)', value: 'jne' },
  { label: 'J&T Express (jnt)', value: 'jnt' },
  { label: 'SiCepat (sicepat)', value: 'sicepat' },
  { label: 'POS Indonesia (pos)', value: 'pos' },
  { label: 'AnterAja (anteraja)', value: 'anteraja' },
  { label: 'Lion Parcel (lion)', value: 'lion' },
  { label: 'Self Pickup (pickup)', value: 'pickup' },
];

export function getOrderCustomerName(ord: AdminOrder): string {
  return (
    ord.shippingAddress?.recipientName ||
    ord.shippingAddress?.receiverName ||
    ord.user?.name ||
    '-'
  );
}

