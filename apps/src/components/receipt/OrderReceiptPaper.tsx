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

  const courierDisplay = order.courierCode
    ? `${order.courierCode.toUpperCase()}${order.courierService ? ` ${order.courierService}` : ''}`
    : 'BabyShalls Malang Delivery';

  const totalUnits = order.items.reduce((sum, item) => sum + (item.quantity || 1), 0);

  return (
    <div className="p-4 sm:p-6 overflow-y-auto flex-1 min-h-0" data-lenis-prevent>
      <div className="bg-white border border-[#E6D2C0] border-t-4 border-t-[#B05A26] rounded-md p-6 sm:p-8 space-y-6 shadow-xs text-xs text-[#4A2A1C]">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#E6D2C0]">
          <div className="flex items-start gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/brand/babyshalls-logo.webp"
              alt="BabyShalls"
              className="w-12 h-11 object-contain shrink-0"
            />
            <div>
              <h3 className="font-heading text-lg font-bold text-[#4A2A1C] leading-tight">
                BabyShalls Boutique
              </h3>
              <p className="text-[11px] text-[#7A5644] leading-relaxed mt-1">
                Curated Children&apos;s Books &amp; Educational Wooden Toys
                <br />
                Citraland Puncak Tidar Blok HH-26, Malang City, East Java
                <br />
                halo@babyshalls.com · +62 812-3456-7890
              </p>
            </div>
          </div>

          <div className="sm:text-right">
            <div className="text-[10px] font-bold tracking-[0.08em] uppercase text-[#B05A26]">
              Official Purchase Receipt
            </div>
            <div className="font-mono text-sm font-bold text-[#4A2A1C] mt-1">
              {order.orderNumber}
            </div>
            <div className="text-[11px] text-[#7A5644] mt-0.5">Issued: {issuedDate}</div>
            <span
              className={`inline-block mt-2 px-3 py-0.5 rounded-full border text-[10px] font-bold ${statusMeta.badgeClass}`}
            >
              {statusMeta.label}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-3.5 rounded-md bg-[#FFFBF5] border border-[#F2E4D6] space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#7A5644]">
              Billed &amp; Shipped To
            </div>
            <p className="font-bold text-[#4A2A1C]">
              {order.customerName || 'BabyShalls Customer'}
            </p>
            {(order.customerPhone || order.customerEmail) && (
              <p className="text-[#7A5644]">
                {[order.customerPhone, order.customerEmail].filter(Boolean).join(' · ')}
              </p>
            )}
            <p className="text-[#7A5644] leading-relaxed">
              {order.shippingAddress || 'Malang Boutique Pickup'}
            </p>
          </div>

          <div className="p-3.5 rounded-md bg-[#FFFBF5] border border-[#F2E4D6] space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#7A5644]">
              Logistics &amp; Payment Details
            </div>
            <p>
              <span className="text-[#7A5644]">Origin: </span>
              <strong className="text-[#4A2A1C]">Kota Malang Boutique Hub</strong>
            </p>
            <p>
              <span className="text-[#7A5644]">Courier: </span>
              <strong className="text-[#4A2A1C]">{courierDisplay}</strong>
            </p>
            <p>
              <span className="text-[#7A5644]">Waybill: </span>
              <strong className="font-mono text-[#B05A26]">
                {order.waybillNumber || 'Pending Courier Handover'}
              </strong>
            </p>
            <p>
              <span className="text-[#7A5644]">Payment: </span>
              <strong className="text-[#4A2A1C]">
                {order.paymentMethod || 'Midtrans Payment Gateway'}
              </strong>
            </p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-md border border-[#E6D2C0]">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#FFFBF5] border-b border-[#E6D2C0] text-[11px] font-bold uppercase tracking-wider text-[#4A2A1C]">
              <tr>
                <th className="py-2.5 px-3 w-8">#</th>
                <th className="py-2.5 px-3">Item Description</th>
                <th className="py-2.5 px-3 text-center">Qty</th>
                <th className="py-2.5 px-3 text-right">Unit Price</th>
                <th className="py-2.5 px-3 text-right">Amount</th>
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
                      <td className="py-3 px-3 text-[#7A5644]">{idx + 1}</td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-[#4A2A1C]">{item.name}</div>
                        {subMeta && <div className="text-[11px] text-[#7A5644] mt-0.5">{subMeta}</div>}
                      </td>
                      <td className="py-3 px-3 text-center tabular-nums">{item.quantity}</td>
                      <td className="py-3 px-3 text-right tabular-nums">
                        {formatIDR(item.unitPrice)}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold tabular-nums">
                        {formatIDR(item.unitPrice * item.quantity)}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td className="py-3 px-3 text-[#7A5644]">1</td>
                  <td className="py-3 px-3 font-semibold text-[#4A2A1C]">
                    BabyShalls Curated Order ({order.orderNumber})
                  </td>
                  <td className="py-3 px-3 text-center">1</td>
                  <td className="py-3 px-3 text-right tabular-nums">
                    {formatIDR(order.grandTotal)}
                  </td>
                  <td className="py-3 px-3 text-right font-semibold tabular-nums">
                    {formatIDR(order.grandTotal)}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          <div className="md:col-span-7 p-3.5 rounded-md bg-[#FFFBF5] border border-[#F2E4D6] border-l-[3px] border-l-[#B05A26] text-[11px] leading-relaxed text-[#7A5644]">
            <strong className="block text-[#4A2A1C] text-xs mb-1">
              Curation &amp; Quality Assurance Note
            </strong>
            Every order is carefully hand-packed with protective wrap at our Malang boutique. All
            preloved books undergo page-by-page inspection and UV-C sterilization prior to
            dispatch. Keep this receipt as your proof of purchase for support inquiries.
          </div>

          <div className="md:col-span-5 p-3.5 rounded-md bg-[#FFFBF5] border border-[#E6D2C0] space-y-1.5">
            <div className="flex justify-between text-[#7A5644]">
              <span>
                Items Subtotal ({totalUnits || 1} {(totalUnits || 1) === 1 ? 'item' : 'items'})
              </span>
              <span className="font-semibold text-[#4A2A1C] tabular-nums">
                {formatIDR(order.subtotal)}
              </span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-[#2A6E37] font-semibold">
                <span>Promo Voucher{order.couponCode ? ` (${order.couponCode})` : ''}</span>
                <span className="tabular-nums">-{formatIDR(order.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#7A5644]">
              <span>Shipping Fee ({courierDisplay})</span>
              <span className="font-semibold text-[#4A2A1C] tabular-nums">
                {formatIDR(order.shippingCost)}
              </span>
            </div>
            <div className="pt-2 border-t border-[#E6D2C0] flex justify-between items-center font-heading text-sm font-bold">
              <span className="text-[#4A2A1C]">Total Amount</span>
              <span className="text-base text-[#B05A26] tabular-nums">
                {formatIDR(order.grandTotal)}
              </span>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-dashed border-[#E6D2C0] flex flex-wrap justify-between gap-2 text-[11px] text-[#7A5644]">
          <span>Official computer-generated receipt from BabyShalls Boutique Malang</span>
          <span className="font-semibold text-[#4A2A1C]">babyshalls.com</span>
        </div>
      </div>
    </div>
  );
}

