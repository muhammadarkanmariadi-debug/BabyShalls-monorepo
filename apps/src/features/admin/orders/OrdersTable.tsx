'use client';

import React from 'react';
import { Eye, Printer, Search } from 'lucide-react';
import type { AdminOrder } from '@/hooks/useAdminDashboard';
import {
  ORDER_STATUS_BADGE_CLASSES,
  ORDER_STATUS_LABELS,
} from '@/lib/domain/order-status';
import { formatIDR } from '@/lib/utils';
import { useAdminI18n } from '@/features/admin/i18n/AdminPreferencesContext';
import { getOrderCustomerName } from './constants';

interface OrdersTableProps {
  orders: AdminOrder[];
  onOpenWaybill: (order: AdminOrder) => void;
  onTrackWaybill: (target: { courier: string; waybill: string }) => void;
  onOpenReceipt: (order: AdminOrder) => void;
  onOpenDetail: (order: AdminOrder) => void;
}

export function OrdersTable({
  orders,
  onOpenWaybill,
  onTrackWaybill,
  onOpenReceipt,
  onOpenDetail,
}: OrdersTableProps) {
  const { t, dateLocale } = useAdminI18n();

  return (
    <div className="overflow-x-auto rounded-md border border-[#E6D2C0]">
      <table className="w-full text-left text-xs">
        <thead className="bg-[#FFFBF5] text-[#4A2A1C] font-semibold border-b border-[#E6D2C0]">
          <tr>
            <th className="py-3 px-3.5">{t('orders.col.orderId')}</th>
            <th className="py-3 px-3.5">{t('orders.col.customer')}</th>
            <th className="py-3 px-3.5">{t('orders.col.status')}</th>
            <th className="py-3 px-3.5">{t('orders.col.shipping')}</th>
            <th className="py-3 px-3.5">{t('orders.col.total')}</th>
            <th className="py-3 px-3.5 text-right">{t('orders.col.actions')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F2E4D6]">
          {orders.map((ord) => {
            const customerName = getOrderCustomerName(ord);
            return (
              <tr key={ord.id} className="hover:bg-[#FFFBF5] transition-colors">
                <td className="py-3 px-3.5 font-bold text-[#4A2A1C]">
                  <div>{ord.orderNumber}</div>
                  <div className="text-[10px] font-normal text-[#7A5644]">
                    {new Date(ord.createdAt).toLocaleDateString(dateLocale, {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </div>
                </td>
                <td className="py-3 px-3.5">
                  <div className="font-semibold text-[#4A2A1C]">{customerName}</div>
                  <div className="text-[11px] text-[#7A5644]">
                    {ord.shippingAddress?.city || '-'}
                  </div>
                </td>
                <td className="py-3 px-3.5">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap ${ORDER_STATUS_BADGE_CLASSES[ord.status]}`}
                  >
                    {ORDER_STATUS_LABELS[ord.status]}
                  </span>
                </td>
                <td className="py-3 px-3.5">
                  <div className="font-semibold uppercase text-[#4A2A1C]">
                    {ord.courierCode || '-'} {ord.courierService || ''}
                  </div>
                  {ord.waybillNumber && (
                    <div className="text-[11px] font-mono text-[#2A6E37] font-bold">
                      {ord.waybillNumber}
                    </div>
                  )}
                </td>
                <td className="py-3 px-3.5 font-bold text-[#4A2A1C] tabular-nums">
                  {formatIDR(ord.grandTotal)}
                </td>
                <td className="py-3 px-3.5 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    {ord.status !== 'CANCELLED' && (
                      <button
                        type="button"
                        onClick={() => onOpenWaybill(ord)}
                        className="px-2.5 py-1 rounded-md bg-[#FFF1C7] text-[#8A5A00] border border-[#F7C94B] font-semibold hover:bg-[#F9E0C8] cursor-pointer transition-colors"
                      >
                        {ord.waybillNumber ? t('orders.action.waybill') : t('orders.action.addWaybill')}
                      </button>
                    )}
                    {ord.waybillNumber && (
                      <button
                        type="button"
                        onClick={() =>
                          onTrackWaybill({
                            courier: ord.courierCode || 'jne',
                            waybill: ord.waybillNumber || '',
                          })
                        }
                        className="px-2.5 py-1 rounded-md bg-[#DDF1E5] text-[#2A6E37] border border-[#82BC85] font-semibold hover:bg-[#A7DBB8]/40 inline-flex items-center gap-1 cursor-pointer transition-colors"
                        title="Track Waybill"
                      >
                        <Search className="w-3 h-3" /> {t('orders.action.track')}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenReceipt(ord)}
                      aria-label={`Print receipt for ${ord.orderNumber}`}
                      className="p-1.5 rounded-md border border-[#E6D2C0] text-[#4A2A1C] hover:bg-[#FFF6EA] cursor-pointer transition-colors"
                      title="Preview & Print Receipt"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenDetail(ord)}
                      aria-label={`View details for ${ord.orderNumber}`}
                      className="p-1.5 rounded-md border border-[#92B2F3] text-[#3F5FA0] hover:bg-[#E4ECFB] cursor-pointer transition-colors"
                      title="Order Details & Status"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

