import { apiClient } from '../lib/axios';
import type { OrderStatus } from '../lib/domain/order-status';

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
    images: unknown;
  };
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
  snapToken: string | null;
  paymentMethod: string | null;
  paidAt: string | null;
  courierCode: string | null;
  courierService: string | null;
  waybillNumber: string | null;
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
  createdAt: string;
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

