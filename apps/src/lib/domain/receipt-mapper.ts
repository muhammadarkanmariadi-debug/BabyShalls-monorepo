import type { ReceiptOrderData } from '../print-receipt';
import type { AccountOrder } from '../../services/account.service';
import type { AdminOrder } from '../../services/admin/dashboard.service';
import type { OrderDetailResult } from '../../services/orders.service';

export function mapAdminOrderToReceiptData(ord: AdminOrder): ReceiptOrderData {
  const customerName =
    ord.shippingAddress?.recipientName ||
    ord.shippingAddress?.receiverName ||
    ord.user?.name ||
    'Customer';
  const fullAddress = [
    ord.shippingAddress?.address || ord.shippingAddress?.streetAddress,
    ord.shippingAddress?.subdistrict,
    ord.shippingAddress?.city,
    ord.shippingAddress?.postalCode,
  ]
    .filter(Boolean)
    .join(', ');

  return {
    orderNumber: ord.orderNumber,
    createdAt: ord.createdAt,
    status: ord.status,
    customerName,
    customerEmail: ord.user?.email || null,
    customerPhone:
      ord.shippingAddress?.receiverPhone ||
      ord.shippingAddress?.phone ||
      ord.user?.phone ||
      null,
    shippingAddress: fullAddress || 'Malang Boutique Pickup',
    courierCode: ord.courierCode,
    courierService: ord.courierService,
    waybillNumber: ord.waybillNumber,
    paymentMethod: ord.paymentMethod || 'Midtrans Payment Gateway',
    paidAt: ord.paidAt || null,
    couponCode: ord.couponCode,
    subtotal: ord.totalAmount,
    discountAmount: ord.discountAmount,
    shippingCost: ord.shippingCost,
    grandTotal: ord.grandTotal,
    items: (ord.items || []).map((it) => ({
      name: it.product?.name || 'Curated BabyShalls Item',
      sku: it.product?.sku ?? null,
      condition: it.product?.condition ?? null,
      prelovedGrade: it.product?.prelovedGrade ?? null,
      quantity: it.quantity,
      unitPrice: it.price,
    })),
  };
}

export function mapOrderDetailToReceiptData(
  order: OrderDetailResult,
  fallback?: {
    customerName?: string;
    customerPhone?: string;
    deliveryAddress?: string;
  }
): ReceiptOrderData {
  const displayAddress = order.shippingAddress?.address
    ? [
        order.shippingAddress.address,
        order.shippingAddress.city,
        order.shippingAddress.postalCode,
      ]
        .filter(Boolean)
        .join(', ')
    : fallback?.deliveryAddress;

  return {
    orderNumber: order.orderNumber,
    createdAt: order.createdAt,
    status: order.status,
    customerName: order.shippingAddress?.recipientName || fallback?.customerName || 'Customer',
    customerEmail: order.shippingAddress?.email || null,
    customerPhone: order.shippingAddress?.phone || fallback?.customerPhone || null,
    shippingAddress: displayAddress || 'Malang Boutique Pickup',
    courierCode: order.courierCode,
    courierService: order.courierService,
    waybillNumber: order.waybillNumber,
    paymentMethod: order.paymentMethod,
    paidAt: order.paidAt,
    couponCode: order.couponCode,
    subtotal: order.totalAmount,
    discountAmount: order.discountAmount,
    shippingCost: order.shippingCost,
    grandTotal: order.grandTotal,
    items: order.items.map((it) => ({
      name: it.product?.name || 'Curated BabyShalls Item',
      quantity: it.quantity,
      unitPrice: it.price,
    })),
  };
}

export function mapAccountOrderToReceiptData(order: AccountOrder): ReceiptOrderData {
  return {
    orderNumber: order.orderNumber,
    createdAt: order.createdAt,
    status: order.status,
    customerName: order.shippingAddress?.recipientName || 'Customer',
    customerPhone: order.shippingAddress?.phone || null,
    shippingAddress: [order.shippingAddress?.address, order.shippingAddress?.city]
      .filter(Boolean)
      .join(', '),
    courierCode: order.courierCode,
    courierService: order.courierService,
    waybillNumber: order.waybillNumber,
    couponCode: order.couponCode,
    subtotal: order.totalAmount,
    discountAmount: order.discountAmount,
    shippingCost: order.shippingCost,
    grandTotal: order.grandTotal || order.totalAmount,
    items: order.items.map((it) => ({
      name: it.product?.name || 'Curated Book / Toy',
      quantity: it.quantity,
      unitPrice: it.price,
    })),
  };
}

