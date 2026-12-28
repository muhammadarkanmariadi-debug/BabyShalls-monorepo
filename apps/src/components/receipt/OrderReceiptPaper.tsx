'use client';

import React from 'react';
import { formatIDR } from '@/lib/utils';
import { getReceiptStatusMeta, type ReceiptOrderData } from '@/lib/print-receipt';

export function OrderReceiptPaper({ order }: { order: ReceiptOrderData }) {
  const statusMeta = getReceiptStatusMeta(order.status);
  const issuedDate = (order.createdAt ? new Date(order.createdAt) : new Date()).toLocaleString(
    'en-US',
    {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }
  );
  const paidDate = order.paidAt
    ? new Date(order.paidAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : null;

  const courierDisplay = order.courierCode
    ? `${order.courierCode.toUpperCase()}${order.courierService ? ` ${order.courierService}` : ''}`
    : 'BabyShalls Malang Delivery';

  const totalUnits = order.items.reduce((sum, item) => sum + (item.quantity || 1), 0);
  const customerContact = [order.customerPhone, order.customerEmail].filter(Boolean).join(' · ');

  return (
    <div className="p-4 sm:p-6 overflow-y-auto flex-1 min-h-0" data-lenis-prevent>
      <div className="bg-white border border-[#E6D2C0] rounded-lg p-6 sm:p-10 space-y-6 shadow-xs text-xs text-[#4A2A1C]">
        {/* Boutique Letterhead */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5 pb-6 border-b border-[#E6D2C0]">
          <div className="flex items-start gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/brand/babyshalls-logo.webp"
              alt="BabyShalls"
              className="h-11 sm:h-12 w-auto object-contain shrink-0 mt-0.5"
            />
            <div>
              <h3 className="font-heading text-lg sm:text-xl font-bold text-[#4A2A1C] leading-tight">
                BabyShalls Boutique
              </h3>
              <p className="text-[11px] text-[#7A5644] leading-relaxed mt-1">
                Curated Children&apos;s Books &amp; Educational Wooden Toys
                <br />
                Citraland Puncak Tidar Blok HH-26, Malang City, East Java
                <br />
                halo@babyshalls.com · +62 813-8408-6083
              </p>
            </div>
          </div>

          <div className="sm:text-right shrink-0">
            <div className="text-[10px] font-bold tracking-[0.12em] uppercase text-[#7A5644]">
              Official Receipt
            </div>
            <div className="font-mono text-sm sm:text-base font-bold text-[#4A2A1C] mt-1 tracking-tight">
              {order.orderNumber}
            </div>
            <div className="text-[11px] text-[#7A5644] mt-1 space-y-0.5">
              <div>Issued: {issuedDate}</div>
              {paidDate && <div>Paid: {paidDate}</div>}
            </div>
            <span
              className={`inline-block mt-2.5 px-3 py-0.5 rounded-full border text-[10px] font-bold tracking-wide ${statusMeta.badgeClass}`}
            >
              {statusMeta.label}
            </span>
          </div>
        </div>

        {/* Unboxed Two-Column Metadata */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pb-5 border-b border-[#F2E4D6]">
          <div className="space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#7A5644]">
              Billed &amp; Shipped To
            </div>
            <p className="text-sm font-semibold text-[#4A2A1C]">
              {order.customerName || 'BabyShalls Customer'}
            </p>
            {customerContact && <p className="text-[#7A5644] break-words">{customerContact}</p>}
            <p className="text-[#7A5644] leading-relaxed">
              {order.shippingAddress || 'Malang Boutique Pickup'}
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#7A5644]">
              Shipping &amp; Payment
            </div>
            <dl className="grid grid-cols-[84px_1fr] gap-y-1.5 gap-x-3">
              <dt className="text-[#7A5644]">Origin</dt>
              <dd className="font-medium text-[#4A2A1C]">Kota Malang Boutique Hub</dd>
              <dt className="text-[#7A5644]">Courier</dt>
              <dd className="font-medium text-[#4A2A1C]">{courierDisplay}</dd>
              <dt className="text-[#7A5644]">Waybill</dt>
              <dd className="font-mono font-semibold text-[#B05A26] break-all">
                {order.waybillNumber || 'Pending Courier Handover'}
              </dd>
              <dt className="text-[#7A5644]">Payment</dt>
              <dd className="font-medium text-[#4A2A1C]">
                {order.paymentMethod || 'Online Payment Gateway'}
              </dd>
            </dl>
          </div>
        </div>

        {/* Open Ledger Line-Items Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#FFFBF5] border-y border-[#E6D2C0] text-[10px] font-bold uppercase tracking-[0.08em] text-[#7A5644]">
              <tr>
                <th className="py-2.5 px-3 w-10">#</th>
                <th className="py-2.5 px-3">Item Description</th>
                <th className="py-2.5 px-3 text-center whitespace-nowrap w-16">Qty</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap min-w-[115px]">
                  Unit Price
                </th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap min-w-[115px]">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2E4D6]">
              {order.items.length > 0 ? (
                order.items.map((item, idx) => {
                  const subMeta = [
                    item.sku ? `SKU: ${item.sku}` : null,
                    item.condition
                      ? `Condition: ${
                          item.condition === 'PRELOVED'
                            ? `Preloved${item.prelovedGrade ? ` (${item.prelovedGrade})` : ''}`
                            : 'New'
                        }`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' · ');

                  return (
                    <tr key={`${item.name}-${idx}`}>
                      <td className="py-3.5 px-3 text-[#7A5644] tabular-nums">{idx + 1}</td>
                      <td className="py-3.5 px-3">
                        <div className="font-semibold text-[#4A2A1C] leading-snug">
                          {item.name}
                        </div>
                        {subMeta && (
                          <div className="text-[11px] text-[#7A5644] mt-0.5">{subMeta}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-center tabular-nums whitespace-nowrap">
                        {item.quantity}
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums whitespace-nowrap">
                        {formatIDR(item.unitPrice)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-semibold tabular-nums whitespace-nowrap text-[#4A2A1C]">
                        {formatIDR(item.unitPrice * item.quantity)}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td className="py-3.5 px-3 text-[#7A5644]">1</td>
                  <td className="py-3.5 px-3 font-semibold text-[#4A2A1C]">
                    BabyShalls Curated Order ({order.orderNumber})
                  </td>
                  <td className="py-3.5 px-3 text-center tabular-nums whitespace-nowrap">1</td>
                  <td className="py-3.5 px-3 text-right tabular-nums whitespace-nowrap">
                    {formatIDR(order.grandTotal)}
                  </td>
                  <td className="py-3.5 px-3 text-right font-semibold tabular-nums whitespace-nowrap">
                    {formatIDR(order.grandTotal)}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Asymmetric Summary */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start pt-1">
          <div className="md:col-span-6 space-y-1.5 text-[11px] leading-relaxed text-[#7A5644]">
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#4A2A1C]">
              Curation &amp; Quality Assurance
            </div>
            <p>
              Every order is carefully hand-packed with protective wrap at our Malang boutique. All
              preloved books undergo page-by-page inspection and UV-C sterilization prior to
              dispatch. Keep this receipt as your proof of purchase for support inquiries.
            </p>
          </div>

          <div className="md:col-span-6 space-y-2">
            <div className="flex justify-between gap-4 px-3.5 text-[#7A5644]">
              <span>
                Items Subtotal ({totalUnits || 1} {(totalUnits || 1) === 1 ? 'item' : 'items'})
              </span>
              <span className="font-medium text-[#4A2A1C] tabular-nums whitespace-nowrap">
                {formatIDR(order.subtotal)}
              </span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between gap-4 px-3.5 text-[#2A6E37] font-medium">
                <span>Promo Voucher{order.couponCode ? ` (${order.couponCode})` : ''}</span>
                <span className="tabular-nums whitespace-nowrap">
                  -{formatIDR(order.discountAmount)}
                </span>
              </div>
            )}
            <div className="flex justify-between gap-4 px-3.5 text-[#7A5644]">
              <span>Shipping Fee ({courierDisplay})</span>
              <span className="font-medium text-[#4A2A1C] tabular-nums whitespace-nowrap">
                {formatIDR(order.shippingCost)}
              </span>
            </div>
            <div className="mt-2 px-3.5 py-2.5 rounded-md bg-[#FFFBF5] border border-[#F2E4D6] flex justify-between items-center gap-4 font-heading text-sm font-bold">
              <span className="text-[#4A2A1C]">Total Amount</span>
              <span className="text-base text-[#B05A26] tabular-nums whitespace-nowrap">
                {formatIDR(order.grandTotal)}
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-[#F2E4D6] flex flex-wrap justify-between gap-2 text-[11px] text-[#7A5644]">
          <span>Official computer-generated receipt from BabyShalls Boutique Malang</span>
          <span className="font-semibold text-[#4A2A1C]">babyshalls.com</span>
        </div>
      </div>
    </div>
  );
}
