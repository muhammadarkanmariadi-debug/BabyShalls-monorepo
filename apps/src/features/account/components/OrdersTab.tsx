'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  Search,
  X,
  Store,
  Truck,
  CreditCard,
  ShoppingBag,
  Star,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Eye,
  Tag,
} from 'lucide-react';
import {
  useOrderSnapToken,
  type AccountOrder,
} from '@/hooks/useAccount';
import { useCart } from '@/context/CartContext';
import { openMidtransSnap } from '@/lib/midtrans-snap';
import { formatIDR } from '@/lib/utils';
import type { Product } from '@/types';
import type { ToastState } from './ToastNotification';
import { getOrderStatusMeta } from './OrderDetailModal';

export type OrderFilterKey =
  | 'all'
  | 'to_pay'
  | 'to_ship'
  | 'shipping'
  | 'completed'
  | 'cancelled';

interface OrdersTabProps {
  orders: AccountOrder[];
  isLoading: boolean;
  storefrontProducts: Product[];
  initialStatusFilter?: OrderFilterKey;
  onTrackOrder: (orderNumber: string) => void;
  onViewOrderDetail: (order: AccountOrder) => void;
  onToast: (toast: ToastState) => void;
  onRefetchOrders: () => void;
}

const ORDERS_PER_PAGE = 5;

export const OrdersTab: React.FC<OrdersTabProps> = ({
  orders,
  isLoading,
  storefrontProducts,
  initialStatusFilter = 'all',
  onTrackOrder,
  onViewOrderDetail,
  onToast,
  onRefetchOrders,
}) => {
  const router = useRouter();
  const { addToCart } = useCart();
  const snapTokenMutation = useOrderSnapToken();

  const [statusFilter, setStatusFilter] = useState<OrderFilterKey>(initialStatusFilter);
  const [searchQuery, setSearchQuery] = useState('');
  const [orderPage, setOrderPage] = useState(1);
  const [payingOrderNumber, setPayingOrderNumber] = useState<string | null>(null);

  useEffect(() => {
    setStatusFilter(initialStatusFilter);
  }, [initialStatusFilter]);

  const counts = useMemo(() => {
    return {
      all: orders.length,
      to_pay: orders.filter((o) => o.status === 'PENDING_PAYMENT').length,
      to_ship: orders.filter((o) => o.status === 'PAID' || o.status === 'PROCESSING').length,
      shipping: orders.filter((o) => o.status === 'SHIPPED').length,
      completed: orders.filter((o) => o.status === 'COMPLETED').length,
      cancelled: orders.filter((o) => o.status === 'CANCELLED').length,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((ord) => {
      if (statusFilter === 'to_pay' && ord.status !== 'PENDING_PAYMENT') return false;
      if (
        statusFilter === 'to_ship' &&
        ord.status !== 'PAID' &&
        ord.status !== 'PROCESSING'
      ) {
        return false;
      }
      if (statusFilter === 'shipping' && ord.status !== 'SHIPPED') return false;
      if (statusFilter === 'completed' && ord.status !== 'COMPLETED') return false;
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
    setOrderPage(1);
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
      const mode = openMidtransSnap(res.snapToken, res.redirectUrl, {
        onSuccess: () => {
          onToast({
            type: 'success',
            message: `Payment received for order ${orderNumber}!`,
          });
          onRefetchOrders();
        },
        onPending: () => {
          onToast({
            type: 'info',
            message: `Payment is awaiting completion for order ${orderNumber}.`,
          });
          onRefetchOrders();
        },
        onError: () => {
          onToast({
            type: 'error',
            message: 'Payment could not be completed. Please try again.',
          });
        },
        onClose: () => {
          onRefetchOrders();
        },
      });

      if (mode === 'dev') {
        onToast({
          type: 'info',
          message: 'Midtrans development placeholder active. Order status refreshed.',
        });
        onRefetchOrders();
      } else if (mode === 'unavailable') {
        onToast({
          type: 'error',
          message: 'Payment gateway popup is unavailable right now.',
        });
      }
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } }; message?: string };
      onToast({
        type: 'error',
        message: apiErr?.response?.data?.error || 'Unable to initiate payment for this order.',
      });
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
      onToast({
        type: 'success',
        message: `Added ${addedCount} item${addedCount > 1 ? 's' : ''} from ${order.orderNumber} to your shopping bag.`,
      });
    } else {
      onToast({
        type: 'info',
        message: 'Some items are currently out of stock. Explore similar curated picks in our shop!',
      });
      router.push('/shop');
    }
  };

  const statusTabs: Array<{ key: OrderFilterKey; label: string; count: number }> = [
    { key: 'all', label: 'All', count: counts.all },
    { key: 'to_pay', label: 'To Pay', count: counts.to_pay },
    { key: 'to_ship', label: 'To Ship', count: counts.to_ship },
    { key: 'shipping', label: 'Shipping', count: counts.shipping },
    { key: 'completed', label: 'Completed', count: counts.completed },
    { key: 'cancelled', label: 'Cancelled', count: counts.cancelled },
  ];

  return (
    <div className="space-y-4">
      {/* Shopee-Style Top Status Tabs Card */}
      <div className="bg-white border border-[#F2E4D6] rounded-md shadow-xs overflow-hidden">
        <div
          role="tablist"
          aria-label="Order status filters"
          className="flex items-center overflow-x-auto scrollbar-none border-b border-[#F2E4D6]"
        >
          {statusTabs.map((tab) => {
            const isActive = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setStatusFilter(tab.key)}
                className={`flex-1 min-w-[100px] px-4 py-3.5 text-xs whitespace-nowrap transition-colors cursor-pointer flex items-center justify-center gap-1.5 border-b-2 ${
                  isActive
                    ? 'border-[#B05A26] text-[#B05A26] font-bold bg-[#FFFBF5]'
                    : 'border-transparent text-[#7A5644] hover:text-[#B05A26] font-medium'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count > 0 && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full leading-none ${
                      isActive
                        ? 'bg-[#B05A26] text-white font-bold'
                        : 'bg-[#F2E4D6] text-[#7A5644] font-semibold'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Search Input Bar */}
        <div className="p-3 sm:p-4 bg-[#FFFBF5]">
          <div className="relative">
            <Search className="w-4 h-4 text-[#7A5644] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Order ID or book / toy title..."
              className="w-full pl-10 pr-9 py-2.5 bg-white border border-[#E6D2C0] rounded-md text-xs text-[#4A2A1C] placeholder:text-[#C9B3A5] focus:outline-none focus:border-[#B05A26] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7A5644] hover:text-[#4A2A1C] p-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Orders List */}
      {isLoading ? (
        <div className="bg-white border border-[#F2E4D6] rounded-md p-12 flex flex-col items-center justify-center gap-2 text-xs text-[#7A5644] shadow-xs">
          <Loader2 className="w-6 h-6 text-[#B05A26] animate-spin" />
          <span>Loading your order history...</span>
        </div>
      ) : filteredOrders.length > 0 ? (
        <>
          <div className="space-y-4">
            {paginatedOrders.map((ord) => {
              const statusMeta = getOrderStatusMeta(ord.status);
              const isPayingThis = payingOrderNumber === ord.orderNumber;
              const canTrack =
                ord.status === 'PROCESSING' ||
                ord.status === 'SHIPPED' ||
                ord.status === 'COMPLETED' ||
                Boolean(ord.waybillNumber);

              return (
                <div
                  key={ord.id || ord.orderNumber}
                  className="bg-white border border-[#F2E4D6] rounded-md shadow-xs overflow-hidden"
                >
                  {/* Shopee-Style Card Header */}
                  <div className="px-5 py-3.5 border-b border-[#F2E4D6] bg-[#FFFBF5] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="inline-flex items-center gap-1.5 font-heading font-bold text-[#4A2A1C]">
                        <Store className="w-3.5 h-3.5 text-[#B05A26]" />
                        <span>BabyShalls Boutique Malang</span>
                      </span>
                      <span className="text-[#E6D2C0]">|</span>
                      <span className="font-mono font-semibold text-[#4A2A1C]">
                        {ord.orderNumber}
                      </span>
                      <span className="text-[#7A5644] text-[11px]">
                        {new Date(ord.createdAt).toLocaleDateString('en-US', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {ord.status === 'SHIPPED' && (
                        <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-[#3F5FA0] font-medium">
                          <Truck className="w-3.5 h-3.5" />
                          <span>{statusMeta.subLabel}</span>
                        </span>
                      )}
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded ${statusMeta.badgeClass}`}
                      >
                        {statusMeta.label}
                      </span>
                    </div>
                  </div>

                  {/* Items List */}
                  <div className="px-5 divide-y divide-[#F2E4D6]">
                    {ord.items.map((item) => {
                      const images = Array.isArray(item.product?.images)
                        ? item.product.images.filter(
                            (img): img is string => typeof img === 'string'
                          )
                        : [];
                      const cover =
                        images[0] || '/images/products/p-1-little-bear.png';
                      const productHref = `/product/${item.product?.slug || item.productId}`;

                      return (
                        <Link
                          key={item.id}
                          href={productHref}
                          className="py-4 flex items-center justify-between gap-4 group"
                        >
                          <div className="flex items-center gap-3.5 min-w-0 flex-1">
                            <div className="relative w-16 h-16 rounded-md bg-[#FFF6EA] border border-[#E6D2C0] overflow-hidden shrink-0">
                              <Image
                                src={cover}
                                alt={item.product?.name || 'BabyShalls Product'}
                                fill
                                className="object-cover group-hover:scale-105 transition-transform duration-200"
                              />
                            </div>

                            <div className="min-w-0 flex-1">
                              <h3 className="text-xs sm:text-sm font-semibold text-[#4A2A1C] group-hover:text-[#B05A26] truncate transition-colors">
                                {item.product?.name || 'Curated Book / Toy'}
                              </h3>
                              <p className="text-[11px] text-[#7A5644] mt-0.5">
                                Qty: {item.quantity} × {formatIDR(item.price)}
                              </p>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-xs sm:text-sm font-semibold text-[#4A2A1C]">
                              {formatIDR(item.price * item.quantity)}
                            </span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>

                  {/* Shopee-Style Card Footer */}
                  <div className="px-5 py-4 bg-[#FFFBF5] border-t border-[#F2E4D6] space-y-3">
                    {/* Order Total Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#7A5644]">
                        <span>
                          Courier:{' '}
                          <strong className="text-[#4A2A1C] uppercase">
                            {ord.courierCode || 'KiriminAja Malang'}
                          </strong>
                        </span>
                        {ord.waybillNumber && (
                          <span className="font-mono text-[#B05A26] bg-white px-2 py-0.5 rounded border border-[#E6D2C0]">
                            Waybill: {ord.waybillNumber}
                          </span>
                        )}
                        {ord.couponCode && (
                          <span className="inline-flex items-center gap-1 text-[#2A6E37] bg-[#DDF1E5] px-2 py-0.5 rounded font-medium">
                            <Tag className="w-3 h-3" />
                            <span>{ord.couponCode}</span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-baseline gap-2 ml-auto">
                        <span className="text-xs text-[#7A5644]">Order Total:</span>
                        <span className="font-heading font-bold text-base sm:text-lg text-[#B05A26]">
                          {formatIDR(ord.grandTotal || ord.totalAmount)}
                        </span>
                      </div>
                    </div>

                    {/* Action Buttons Row */}
                    <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onViewOrderDetail(ord)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#E6D2C0] hover:border-[#4A2A1C] text-[#4A2A1C] text-xs font-medium rounded-md transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Order Details</span>
                      </button>

                      {canTrack && (
                        <button
                          type="button"
                          onClick={() => onTrackOrder(ord.orderNumber)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#B05A26] text-[#B05A26] hover:bg-[#FBE6D8]/50 text-xs font-semibold rounded-md transition-colors cursor-pointer"
                        >
                          <Truck className="w-3.5 h-3.5" />
                          <span>Track Package</span>
                        </button>
                      )}

                      {ord.status === 'PENDING_PAYMENT' && (
                        <button
                          type="button"
                          disabled={isPayingThis}
                          onClick={() => handlePayNow(ord.orderNumber)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold rounded-md transition-colors cursor-pointer disabled:opacity-50 shadow-xs"
                        >
                          {isPayingThis ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Opening Payment...</span>
                            </>
                          ) : (
                            <>
                              <CreditCard className="w-3.5 h-3.5" />
                              <span>Pay Now</span>
                            </>
                          )}
                        </button>
                      )}

                      {ord.status !== 'PENDING_PAYMENT' && (
                        <button
                          type="button"
                          onClick={() => handleBuyAgain(ord)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold rounded-md transition-colors cursor-pointer shadow-xs"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>Buy Again</span>
                        </button>
                      )}

                      {ord.status === 'COMPLETED' && (
                        <a
                          href="https://maps.google.com/?q=BabyShalls+Malang"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#E6D2C0] hover:border-[#B05A26] text-[#B05A26] text-xs font-semibold rounded-md transition-colors"
                        >
                          <Star className="w-3.5 h-3.5 fill-[#F7C94B] text-[#D89F29]" />
                          <span>Review</span>
                          <ExternalLink className="w-3 h-3 text-[#C9B3A5]" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          {totalOrderPages > 1 && (
            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#7A5644]">
              <span>
                Showing{' '}
                <strong>
                  {(orderPage - 1) * ORDERS_PER_PAGE + 1}–
                  {Math.min(orderPage * ORDERS_PER_PAGE, filteredOrders.length)}
                </strong>{' '}
                of <strong>{filteredOrders.length}</strong> orders
              </span>

              <div className="flex items-center gap-1 self-center sm:self-auto">
                <button
                  type="button"
                  onClick={() => setOrderPage((p) => Math.max(p - 1, 1))}
                  disabled={orderPage === 1}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-[#E6D2C0] rounded-md hover:bg-[#FFF6EA] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>

                {Array.from({ length: totalOrderPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setOrderPage(p)}
                    className={`w-8 h-8 rounded-md text-xs font-semibold flex items-center justify-center transition-colors cursor-pointer ${
                      orderPage === p
                        ? 'bg-[#B05A26] text-white'
                        : 'bg-white border border-[#E6D2C0] text-[#7A5644] hover:bg-[#FFF6EA]'
                    }`}
                  >
                    {p}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => setOrderPage((p) => Math.min(p + 1, totalOrderPages))}
                  disabled={orderPage === totalOrderPages}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-[#E6D2C0] rounded-md hover:bg-[#FFF6EA] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="bg-white border border-[#F2E4D6] rounded-md p-12 text-center shadow-xs">
          <div className="relative w-32 h-32 mx-auto mb-3">
            <Image
              src="/images/mascot/maskot-keranjang-kosong.png"
              alt="No orders found"
              fill
              className="object-contain"
            />
          </div>
          <h3 className="font-heading text-base font-bold text-[#4A2A1C] mb-1">
            {searchQuery || statusFilter !== 'all'
              ? 'No Matching Orders Found'
              : 'No Orders Yet'}
          </h3>
          <p className="text-xs text-[#7A5644] mb-5 max-w-sm mx-auto">
            {searchQuery || statusFilter !== 'all'
              ? 'Try clearing your search or selecting another order status tab.'
              : 'Explore our curated collection of children’s books and wooden toys from Malang.'}
          </p>
          {searchQuery || statusFilter !== 'all' ? (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
              }}
              className="inline-block px-5 py-2.5 border border-[#B05A26] text-[#B05A26] hover:bg-[#FFF6EA] text-xs font-semibold rounded-md cursor-pointer"
            >
              Reset Filters
            </button>
          ) : (
            <Link
              href="/shop"
              className="inline-block px-6 py-2.5 bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold rounded-md transition-colors"
            >
              Start Shopping
            </Link>
          )}
        </div>
      )}
    </div>
  );
};
