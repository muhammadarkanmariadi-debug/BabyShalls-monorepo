import { apiClient } from '../lib/axios';
import type { OrderStatus } from '../lib/domain/order-status';
import { generateIdempotencyKey } from '../lib/idempotency';

export interface CreateOrderPayload {
  items: Array<{
    productId: string;
    quantity: number;
  }>;
  shippingAddress: {
    recipientName: string;
    phone: string;
    email?: string;
    address: string;
    city: string;
    postalCode?: string;
    destinationId?: string;
    isGift?: boolean;
    giftNote?: string;
    orderNotes?: string;
  };
  destinationId?: string;
  courierCode: string;
  courierService: string;
  shippingCost?: number;
  couponCode?: string | null;
  isGift?: boolean;
  giftNote?: string;
  orderNotes?: string;
}

export interface CreateOrderResult {
  orderId: string;
  orderNumber: string;
  status: OrderStatus;
  totalAmount: number;
  discountAmount: number;
  shippingCost: number;
  grandTotal: number;
  paymentGateway?: 'ipaymu' | 'midtrans' | string | null;
  snapToken: string | null;
  redirectUrl: string | null;
  paymentExpiresAt?: string;
}

export interface OrderDetailItem {
  id: string;
  productId: string;
  price: number;
  quantity: number;
  product?: {
    id: string;
    name: string;
    slug: string;
    sku?: string | null;
    condition?: string | null;
    prelovedGrade?: string | null;
    images: unknown;
  };
}

export type ResolutionType =
  | 'INSTANT_CANCEL'
  | 'CANCEL_REQUEST'
  | 'REFUND_ONLY'
  | 'RETURN_AND_REFUND';

export type ResolutionStatus =
  | 'PENDING_REVIEW'
  | 'APPROVED_AWAITING_RETURN'
  | 'RETURN_SHIPPED'
  | 'RETURN_RECEIVED'
  | 'REFUND_PROCESSING'
  | 'REFUNDED'
  | 'REJECTED'
  | 'EXPIRED'
  | 'AUTO_REFUND_NEEDED';

export type RefundChannel = 'MIDTRANS_DIRECT' | 'MANUAL_BANK_TRANSFER' | 'FREE_ORDER_NO_REFUND';

export interface ResolutionItemSnapshot {
  orderItemId: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  proratedDiscount: number;
  refundableAmount: number;
  restock?: boolean;
}

export interface BankRefundInfo {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}

export interface OrderResolutionRecord {
  id: string;
  resolutionNumber: string;
  orderId: string;
  type: ResolutionType;
  status: ResolutionStatus;
  refundScope: 'FULL' | 'PARTIAL';
  reasonCode: string;
  reasonNote: string | null;
  evidenceUrls: string[] | null;
  itemsJson: ResolutionItemSnapshot[];
  requestedAmount: number;
  approvedAmount: number | null;
  refundShipping: boolean;
  refundChannel: RefundChannel | null;
  bankRefundInfo: BankRefundInfo | null;
  returnCourier: string | null;
  returnWaybill: string | null;
  returnShippedAt: string | null;
  returnReceivedAt: string | null;
  manualTransferRef: string | null;
  adminNotes: string | null;
  slaDeadlineAt: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrderStatusLogRecord {
  id: string;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  actorRole: string;
  note: string | null;
  createdAt: string;
}

export interface OrderDetailResult {
  id: string;
  orderNumber: string;
  totalAmount: number;
  discountAmount: number;
  couponCode: string | null;
  shippingCost: number;
  grandTotal: number;
  status: OrderStatus;
  previousStatus?: OrderStatus | null;
  paymentGateway?: 'ipaymu' | 'midtrans' | string | null;
  snapToken: string | null;
  paymentUrl?: string | null;
  paymentMethod: string | null;
  paidAt: string | null;
  shippedAt?: string | null;
  deliveredAt?: string | null;
  completedAt?: string | null;
  cancelledAt?: string | null;
  cancelReason?: string | null;
  courierCode: string | null;
  courierService: string | null;
  waybillNumber: string | null;
  trackingHistory?: unknown;
  paymentExpiresAt?: string;
  shippingAddress: {
    recipientName?: string;
    phone?: string;
    email?: string;
    address?: string;
    city?: string;
    postalCode?: string;
    destinationId?: string;
    isGift?: boolean;
    giftNote?: string;
    orderNotes?: string;
  };
  items: OrderDetailItem[];
  resolutions?: OrderResolutionRecord[];
  statusLogs?: OrderStatusLogRecord[];
  createdAt: string;
  updatedAt?: string;
}

export async function createOrder(
  payload: CreateOrderPayload,
  idempotencyKey?: string
): Promise<CreateOrderResult> {
  const response = await apiClient.post<{ success: boolean; data: CreateOrderResult }>(
    '/orders',
    payload,
    idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : undefined
  );
  return response.data.data;
}

export async function fetchOrderDetail(orderNumber: string): Promise<OrderDetailResult> {
  const response = await apiClient.get<{ success: boolean; data: OrderDetailResult }>(
    `/orders/${encodeURIComponent(orderNumber)}`
  );
  return response.data.data;
}

export async function cancelCustomerOrder(
  orderNumber: string,
  payload: {
    reasonCode: string;
    reasonNote?: string | null;
    bankRefundInfo?: BankRefundInfo | null;
  }
): Promise<{ data: OrderResolutionRecord; message?: string }> {
  const response = await apiClient.post<{
    success: boolean;
    data: OrderResolutionRecord;
    message?: string;
  }>(`/orders/${encodeURIComponent(orderNumber)}/cancel`, payload, {
    headers: { 'Idempotency-Key': generateIdempotencyKey('cancel') },
  });
  return { data: response.data.data, message: response.data.message };
}

export async function createCustomerRefundRequest(
  orderNumber: string,
  payload: {
    type: 'REFUND_ONLY' | 'RETURN_AND_REFUND';
    reasonCode: string;
    reasonNote: string;
    items: Array<{ orderItemId: string; quantity: number }>;
    evidenceUrls: string[];
    includeShipping?: boolean;
    bankRefundInfo?: BankRefundInfo | null;
  }
): Promise<{ data: OrderResolutionRecord; message?: string }> {
  const response = await apiClient.post<{
    success: boolean;
    data: OrderResolutionRecord;
    message?: string;
  }>(`/orders/${encodeURIComponent(orderNumber)}/refund-requests`, payload, {
    headers: { 'Idempotency-Key': generateIdempotencyKey('refund') },
  });
  return { data: response.data.data, message: response.data.message };
}

export async function submitCustomerReturnWaybill(
  orderNumber: string,
  resolutionId: string,
  payload: { returnCourier: string; returnWaybill: string }
): Promise<OrderResolutionRecord> {
  const response = await apiClient.patch<{ success: boolean; data: OrderResolutionRecord }>(
    `/orders/${encodeURIComponent(orderNumber)}/refund-requests/${encodeURIComponent(resolutionId)}/return-waybill`,
    payload
  );
  return response.data.data;
}

export async function confirmCustomerOrderDelivery(orderNumber: string): Promise<void> {
  await apiClient.post(`/orders/${encodeURIComponent(orderNumber)}/confirm-delivery`);
}

export async function uploadDisputeEvidence(file: File): Promise<{ key: string; url: string }> {
  const formData = new FormData();
  formData.append('file', file);
  const response = await apiClient.post<{
    success: boolean;
    data: { key: string; url: string };
  }>('/account/upload-evidence', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data.data;
}
