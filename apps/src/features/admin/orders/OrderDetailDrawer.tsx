'use client';

import React, { useState } from 'react';
import { Printer } from 'lucide-react';
import toast from 'react-hot-toast';
import { type AdminOrder, useUpdateAdminOrderStatus } from '@/hooks/useAdminDashboard';
import { extractApiError, extractApiFieldErrors } from '@/lib/axios';
import { ORDER_STATUS_OPTIONS } from '@/lib/domain/order-status';
import { formatIDR } from '@/lib/utils';
import { AdminDrawer } from '@/components/admin/ui/AdminDrawer';
import { AdminField } from '@/components/admin/ui/AdminField';
import { getOrderCustomerName } from './constants';

interface OrderDetailDrawerProps {
  order: AdminOrder | null;
  onClose: () => void;
  onOpenReceipt: (order: AdminOrder) => void;
}

export function OrderDetailDrawer({ order, onClose, onOpenReceipt }: OrderDetailDrawerProps) {
  return (
    <OrderDetailDrawerForm
      key={order?.id ?? 'closed'}
      order={order}
      onClose={onClose}
      onOpenReceipt={onOpenReceipt}
    />
  );
}

function OrderDetailDrawerForm({ order, onClose, onOpenReceipt }: OrderDetailDrawerProps) {
  const updateOrderMutation = useUpdateAdminOrderStatus();
  const [draftStatus, setDraftStatus] = useState<AdminOrder['status']>(order?.status ?? 'PAID');
  const [draftWaybill, setDraftWaybill] = useState(order?.waybillNumber || '');
  const [statusErrors, setStatusErrors] = useState<Record<string, string>>({});

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order || order.status === 'CANCELLED' || order.status === 'REFUNDED') return;

    const cleanWaybill = draftWaybill.trim().toUpperCase();
    if (cleanWaybill && /\s/.test(cleanWaybill)) {
      setStatusErrors({ waybillNumber: 'Waybill number cannot contain spaces.' });
      return;
    }

    try {
      await updateOrderMutation.mutateAsync({
        id: order.id,
        status: draftStatus,
        waybillNumber: cleanWaybill || null,
      });
      toast.success(`Order ${order.orderNumber} updated.`);
      onClose();
    } catch (err) {
      const apiFields = extractApiFieldErrors(err);
      if (Object.keys(apiFields).length > 0) setStatusErrors(apiFields);
      toast.error(extractApiError(err, 'Failed to update order status.'));
    }
  };

  return (
    <AdminDrawer
      isOpen={Boolean(order)}
      onClose={onClose}
      title={`Order Details ${order?.orderNumber || ''}`}
      subtitle={order ? new Date(order.createdAt).toLocaleString('en-US') : ''}
      width="lg"
    >
      {order && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#FFFBF5] border border-[#E6D2C0] rounded-md p-4">
            <div>
              <div className="font-bold text-[#4A2A1C] mb-1">Recipient &amp; Address</div>
              <div className="font-semibold text-[#4A2A1C]">{getOrderCustomerName(order)}</div>
              <div className="text-[#7A5644]">
                {order.shippingAddress?.address || order.shippingAddress?.streetAddress || '-'}
              </div>
              <div className="text-[#7A5644]">
                {[
                  order.shippingAddress?.subdistrict,
                  order.shippingAddress?.city,
                  order.shippingAddress?.postalCode,
                ]
                  .filter(Boolean)
                  .join(', ')}
              </div>
            </div>
            <div>
              <div className="font-bold text-[#4A2A1C] mb-1">Payment Summary</div>
              <div className="text-[#7A5644]">Subtotal: {formatIDR(order.totalAmount)}</div>
              <div className="text-[#7A5644]">Discount: -{formatIDR(order.discountAmount)}</div>
              <div className="text-[#7A5644]">Shipping: {formatIDR(order.shippingCost)}</div>
              <div className="font-bold text-[#2A6E37] mt-1">
                Grand Total: {formatIDR(order.grandTotal)}
              </div>
            </div>
          </div>

          {order.items && order.items.length > 0 && (
            <div className="border border-[#E6D2C0] rounded-md overflow-hidden">
              <div className="px-4 py-2 bg-[#FFFBF5] border-b border-[#F2E4D6] font-bold text-[#4A2A1C]">
                Order Items
              </div>
              <div className="divide-y divide-[#F2E4D6]">
                {order.items.map((it) => (
                  <div key={it.id} className="px-4 py-2.5 flex justify-between text-[#4A2A1C]">
                    <span>
                      {it.product?.name || 'Product'} × {it.quantity}
                    </span>
                    <span className="font-bold tabular-nums">
                      {formatIDR(it.price * it.quantity)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => onOpenReceipt(order)}
              className="h-9 px-4 rounded-md border border-[#E6D2C0] bg-[#FFFBF5] hover:bg-[#FFF6EA] text-[#4A2A1C] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-[#B05A26]" />
              <span>Preview &amp; Print Receipt</span>
            </button>
          </div>

          {order.status === 'CANCELLED' || order.status === 'REFUNDED' ? (
            <div className="p-3 rounded-md bg-[#FDF0ED] border border-[#F5C2B8] text-[#C0392B] font-medium">
              This order has reached a terminal status ({order.status}) and cannot be transitioned
              back to an active status.
            </div>
          ) : (
            <form
              onSubmit={(e) => void handleSave(e)}
              className="space-y-3 pt-2 border-t border-[#F2E4D6]"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <AdminField label="Order Status" error={statusErrors.status}>
                  <select
                    value={draftStatus}
                    onChange={(e) => setDraftStatus(e.target.value as AdminOrder['status'])}
                    className="w-full h-10 px-3 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
                  >
                    {ORDER_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </AdminField>
                <AdminField label="Waybill Number" error={statusErrors.waybillNumber}>
                  <input
                    type="text"
                    value={draftWaybill}
                    onChange={(e) => {
                      setDraftWaybill(e.target.value.toUpperCase());
                      setStatusErrors((prev) => ({ ...prev, waybillNumber: '' }));
                    }}
                    placeholder="e.g. 12345678"
                    className="w-full h-10 px-3.5 font-mono uppercase bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
                  />
                </AdminField>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-10 px-4 rounded-md border border-[#E6D2C0] font-semibold text-[#7A5644] hover:text-[#4A2A1C] cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={updateOrderMutation.isPending}
                  className="h-10 px-5 rounded-md bg-[#B05A26] hover:bg-[#8E431A] text-white font-semibold cursor-pointer disabled:opacity-60"
                >
                  {updateOrderMutation.isPending ? 'Saving...' : 'Save Status'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </AdminDrawer>
  );
}

