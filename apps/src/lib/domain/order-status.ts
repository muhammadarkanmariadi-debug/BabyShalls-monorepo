export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'CANCEL_REQUESTED'
  | 'RETURN_REQUESTED'
  | 'REFUND_PENDING'
  | 'REFUNDED';

export const ORDER_STATUS_OPTIONS: Array<{ label: string; value: OrderStatus }> = [
  { label: 'Awaiting Payment', value: 'PENDING_PAYMENT' },
  { label: 'Paid', value: 'PAID' },
  { label: 'Processing', value: 'PROCESSING' },
  { label: 'Shipped', value: 'SHIPPED' },
  { label: 'Completed', value: 'COMPLETED' },
  { label: 'Cancelled', value: 'CANCELLED' },
  { label: 'Cancel Requested', value: 'CANCEL_REQUESTED' },
  { label: 'Return Requested', value: 'RETURN_REQUESTED' },
  { label: 'Refund Pending', value: 'REFUND_PENDING' },
  { label: 'Refunded', value: 'REFUNDED' },
];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'Awaiting Payment',
  PAID: 'Paid',
  PROCESSING: 'Processing',
  SHIPPED: 'Shipped',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  CANCEL_REQUESTED: 'Cancel Requested',
  RETURN_REQUESTED: 'Return Requested',
  REFUND_PENDING: 'Refund Pending',
  REFUNDED: 'Refunded',
};

export const ORDER_STATUS_BADGE_CLASSES: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'bg-[#FFF1C7] text-[#8A5A00] border border-[#F7C94B]',
  PAID: 'bg-[#DDF1E5] text-[#2A6E37] border border-[#82BC85]',
  PROCESSING: 'bg-[#E4ECFB] text-[#3F5FA0] border border-[#92B2F3]',
  SHIPPED: 'bg-[#DDF6F9] text-[#1F6B76] border border-[#8DDBE6]',
  COMPLETED: 'bg-[#DDF1E5] text-[#2A6E37] border border-[#A7DBB8]',
  CANCELLED: 'bg-[#FDF0ED] text-[#C0392B] border border-[#F5C2B8]',
  CANCEL_REQUESTED: 'bg-[#FFF1C7] text-[#8A5A00] border border-[#F7C94B]',
  RETURN_REQUESTED: 'bg-[#F3E6F2] text-[#7E4A84] border border-[#BA7EB8]',
  REFUND_PENDING: 'bg-[#FFF1C7] text-[#8A5A00] border border-[#F7C94B]',
  REFUNDED: 'bg-[#DDF6F9] text-[#1F6B76] border border-[#8DDBE6]',
};

export function getOrderStatusMeta(status: OrderStatus | string): {
  label: string;
  subLabel: string;
  badgeClass: string;
} {
  switch (status) {
    case 'PENDING_PAYMENT':
      return {
        label: 'To Pay',
        subLabel: 'Awaiting payment',
        badgeClass: 'bg-[#FFF1C7] text-[#8A5A00] border border-[#F7C94B]/50',
      };
    case 'PAID':
      return {
        label: 'Paid',
        subLabel: 'Order confirmed',
        badgeClass: 'bg-[#E4ECFB] text-[#3F5FA0] border border-[#92B2F3]/50',
      };
    case 'PROCESSING':
      return {
        label: 'To Ship',
        subLabel: 'Being packed in Malang',
        badgeClass: 'bg-[#FBE6D8] text-[#B05A26] border border-[#EFA27A]/50',
      };
    case 'SHIPPED':
      return {
        label: 'In Transit',
        subLabel: 'On the way to you',
        badgeClass: 'bg-[#E4ECFB] text-[#3F5FA0] border border-[#92B2F3]/50',
      };
    case 'COMPLETED':
      return {
        label: 'Completed',
        subLabel: 'Order delivered',
        badgeClass: 'bg-[#DDF1E5] text-[#2A6E37] border border-[#A7DBB8]',
      };
    case 'CANCELLED':
      return {
        label: 'Cancelled',
        subLabel: 'Order cancelled',
        badgeClass: 'bg-[#FDF0ED] text-[#C0392B] border border-[#F5C2B8]',
      };
    case 'CANCEL_REQUESTED':
      return {
        label: 'Cancel Requested',
        subLabel: 'Awaiting boutique review',
        badgeClass: 'bg-[#FFF1C7] text-[#8A5A00] border border-[#F7C94B]',
      };
    case 'RETURN_REQUESTED':
      return {
        label: 'Return Requested',
        subLabel: 'Dispute under review',
        badgeClass: 'bg-[#F3E6F2] text-[#7E4A84] border border-[#BA7EB8]',
      };
    case 'REFUND_PENDING':
      return {
        label: 'Refund Pending',
        subLabel: 'Refund disbursement in progress',
        badgeClass: 'bg-[#FFF1C7] text-[#8A5A00] border border-[#F7C94B]',
      };
    case 'REFUNDED':
      return {
        label: 'Refunded',
        subLabel: 'Refund completed',
        badgeClass: 'bg-[#DDF6F9] text-[#1F6B76] border border-[#8DDBE6]',
      };
    default:
      return {
        label: status,
        subLabel: '',
        badgeClass: 'bg-[#FFF6EA] text-[#B05A26] border border-[#E6D2C0]',
      };
  }
}
