'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { useOrderSnapToken, type AccountOrder } from '@/hooks/useAccount';
import { useCart } from '@/context/CartContext';
import { launchPayment } from '@/lib/payment-launcher';
import type { Product } from '@/types';
import type { OrderFilterKey } from '../components/OrdersTab';

export const ORDERS_PER_PAGE = 5;

export function useOrdersTab({
  orders,
  storefrontProducts,
  initialStatusFilter,
  onRefetchOrders,
}: {
  orders: AccountOrder[];
  storefrontProducts: Product[];
  initialStatusFilter: OrderFilterKey;
  onRefetchOrders: () => void;
}) {
  const router = useRouter();
  const { addToCart } = useCart();
  const snapTokenMutation = useOrderSnapToken();

  const [statusFilter, setStatusFilter] = useState<OrderFilterKey>(initialStatusFilter);
  const [searchQuery, setSearchQuery] = useState('');
  const [orderPage, setOrderPage] = useState(1);
  const [payingOrderNumber, setPayingOrderNumber] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) setStatusFilter(initialStatusFilter);
    });
    return () => {
      cancelled = true;
    };
  }, [initialStatusFilter]);

  const counts = useMemo(
    () => ({
      all: orders.length,
      to_pay: orders.filter((o) => o.status === 'PENDING_PAYMENT').length,
      to_ship: orders.filter((o) => o.status === 'PAID' || o.status === 'PROCESSING').length,
      shipping: orders.filter((o) => o.status === 'SHIPPED').length,
      completed: orders.filter((o) => o.status === 'COMPLETED').length,
      return_refund: orders.filter((o) =>
        ['CANCEL_REQUESTED', 'RETURN_REQUESTED', 'REFUND_PENDING', 'REFUNDED'].includes(o.status)
      ).length,
      cancelled: orders.filter((o) => o.status === 'CANCELLED').length,
    }),
    [orders]
  );

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((ord) => {
      if (statusFilter === 'to_pay' && ord.status !== 'PENDING_PAYMENT') return false;
      if (statusFilter === 'to_ship' && ord.status !== 'PAID' && ord.status !== 'PROCESSING') {
        return false;
      }
      if (statusFilter === 'shipping' && ord.status !== 'SHIPPED') return false;
      if (statusFilter === 'completed' && ord.status !== 'COMPLETED') return false;
      if (
        statusFilter === 'return_refund' &&
        !['CANCEL_REQUESTED', 'RETURN_REQUESTED', 'REFUND_PENDING', 'REFUNDED'].includes(ord.status)
      ) {
        return false;
      }
      if (statusFilter === 'cancelled' && ord.status !== 'CANCELLED') return false;

      if (!q) return true;
      const matchesOrderNumber = ord.orderNumber.toLowerCase().includes(q);
      const matchesItem = ord.items.some((item) =>
        (item.product?.name || '').toLowerCase().includes(q)
      );
      return matchesOrderNumber || matchesItem;
    });
  }, [orders, statusFilter, searchQuery]);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) setOrderPage(1);
    });
    return () => {
      cancelled = true;
    };
  }, [statusFilter, searchQuery]);

  const totalOrderPages = Math.ceil(filteredOrders.length / ORDERS_PER_PAGE) || 1;
  const paginatedOrders = useMemo(() => {
    const start = (orderPage - 1) * ORDERS_PER_PAGE;
    return filteredOrders.slice(start, start + ORDERS_PER_PAGE);
  }, [filteredOrders, orderPage]);

  const handlePayNow = async (orderNumber: string) => {
    setPayingOrderNumber(orderNumber);
    try {
      const res = await snapTokenMutation.mutateAsync(orderNumber);
      const mode = launchPayment({
        gateway: res.paymentGateway,
        snapToken: res.snapToken,
        redirectUrl: res.redirectUrl,
        callbacks: {
          onSuccess: () => {
            toast.success(`Payment received for order ${orderNumber}!`);
            onRefetchOrders();
          },
          onPending: () => {
            toast(`Payment is awaiting completion for order ${orderNumber}.`);
            onRefetchOrders();
          },
          onError: () => {
            toast.error('Payment could not be completed. Please try again.');
          },
          onClose: () => onRefetchOrders(),
        },
      });

      if (mode === 'dev') {
        toast('Payment gateway development placeholder active. Order status refreshed.');
        onRefetchOrders();
      } else if (mode === 'unavailable') {
        toast.error('Payment gateway is unavailable right now.');
      }
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } }; message?: string };
      toast.error(apiErr?.response?.data?.error || 'Unable to initiate payment for this order.');
    } finally {
      setPayingOrderNumber(null);
    }
  };

  const handleBuyAgain = (order: AccountOrder) => {
    let addedCount = 0;
    for (const item of order.items) {
      const matched = storefrontProducts.find(
        (p) =>
          p.id === item.productId ||
          p.id === item.product?.id ||
          (item.product?.slug && p.slug === item.product.slug)
      );
      if (matched && (matched.stock === undefined || matched.stock > 0)) {
        addToCart(matched, item.quantity);
        addedCount += item.quantity;
      }
    }

    if (addedCount > 0) {
      toast.success(
        `Added ${addedCount} item${addedCount > 1 ? 's' : ''} from ${order.orderNumber} to your shopping bag.`
      );
    } else {
      toast('Some items are currently out of stock. Explore similar curated picks in our shop!');
      router.push('/shop');
    }
  };

  return {
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    orderPage,
    setOrderPage,
    payingOrderNumber,
    counts,
    filteredOrders,
    totalOrderPages,
    paginatedOrders,
    handlePayNow,
    handleBuyAgain,
  };
}

