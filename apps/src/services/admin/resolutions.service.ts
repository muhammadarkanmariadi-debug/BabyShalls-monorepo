import { apiClient } from '../../lib/axios';
import type { OrderStatus } from '../../lib/domain/order-status';
import { generateIdempotencyKey } from '../../lib/idempotency';
import type {
  BankRefundInfo,
  OrderResolutionRecord,
  RefundChannel,
  ResolutionItemSnapshot,
  ResolutionStatus,
  ResolutionType,
} from '../orders.service';

export interface AdminResolutionItem extends OrderResolutionRecord {
  order: {
    id: string;
    orderNumber: string;
    status: OrderStatus;
    previousStatus: OrderStatus | null;
    paymentMethod: string | null;
    totalAmount: number;
    discountAmount: number;
    shippingCost: number;
    grandTotal: number;
    couponCode: string | null;
    courierCode: string | null;
    courierService: string | null;
    waybillNumber: string | null;
    paidAt: string | null;
    createdAt: string;
  };
  user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
  };
}

export type {
  BankRefundInfo,
  OrderResolutionRecord,
  RefundChannel,
  ResolutionItemSnapshot,
  ResolutionStatus,
  ResolutionType,
};

export async function fetchAdminResolutions(): Promise<AdminResolutionItem[]> {
  const res = await apiClient.get<{ success: boolean; data: AdminResolutionItem[] }>(
    '/admin/refund-requests'
  );
  return res.data.data;
}

export async function reviewAdminResolution(
  id: string,
  payload: {
    decision: 'APPROVE_REFUND' | 'APPROVE_RETURN' | 'REJECT';
    approvedAmount?: number;
    adminNotes?: string | null;
  }
): Promise<OrderResolutionRecord> {
  const res = await apiClient.patch<{ success: boolean; data: OrderResolutionRecord }>(
    `/admin/refund-requests/${encodeURIComponent(id)}/review`,
    payload
  );
  return res.data.data;
}

export async function confirmAdminReturnReceived(
  id: string,
  payload: {
    restockItems?: Array<{ productId: string; restock: boolean }>;
    adminNotes?: string | null;
  }
): Promise<OrderResolutionRecord> {
  const res = await apiClient.patch<{ success: boolean; data: OrderResolutionRecord }>(
    `/admin/refund-requests/${encodeURIComponent(id)}/confirm-return`,
    payload
  );
  return res.data.data;
}

export async function executeAdminRefund(
  id: string,
  payload: {
    channel: RefundChannel;
    approvedAmount?: number;
    manualTransferRef?: string | null;
    manualTransferProofUrl?: string | null;
    adminNotes?: string | null;
  }
): Promise<{ data: OrderResolutionRecord; message?: string }> {
  const res = await apiClient.post<{
    success: boolean;
    data: OrderResolutionRecord;
    message?: string;
  }>(`/admin/refund-requests/${encodeURIComponent(id)}/execute-refund`, payload, {
    headers: { 'Idempotency-Key': generateIdempotencyKey('admin-refund') },
  });
  return { data: res.data.data, message: res.data.message };
}

