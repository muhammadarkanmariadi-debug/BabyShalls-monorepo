'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Loader2, Search, X } from 'lucide-react';
import type { AccountOrder } from '@/hooks/useAccount';
import type { Product } from '@/types';
import { ORDERS_PER_PAGE, useOrdersTab } from '../hooks/useOrdersTab';
import { OrderCard } from './OrderCard';
import { OrdersPagination } from './OrdersPagination';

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
  onRefetchOrders: () => void;
}

export const OrdersTab: React.FC<OrdersTabProps> = ({
  orders,
  isLoading,
  storefrontProducts,
  initialStatusFilter = 'all',
  onTrackOrder,
  onViewOrderDetail,
  onRefetchOrders,
}) => {
  const tab = useOrdersTab({ orders, storefrontProducts, initialStatusFilter, onRefetchOrders });

  const statusTabs: Array<{ key: OrderFilterKey; label: string; count: number }> = [
    { key: 'all', label: 'All', count: tab.counts.all },
    { key: 'to_pay', label: 'To Pay', count: tab.counts.to_pay },
    { key: 'to_ship', label: 'To Ship', count: tab.counts.to_ship },
    { key: 'shipping', label: 'Shipping', count: tab.counts.shipping },
    { key: 'completed', label: 'Completed', count: tab.counts.completed },
    { key: 'cancelled', label: 'Cancelled', count: tab.counts.cancelled },
  ];

  return (
    <div className="space-y-4">
      <div className="bg-white border border-[#F2E4D6] rounded-md shadow-xs overflow-hidden">
        <div
          role="tablist"
          aria-label="Order status filters"
          className="flex items-center overflow-x-auto scrollbar-none border-b border-[#F2E4D6]"
        >
          {statusTabs.map((item) => {
            const isActive = tab.statusFilter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => tab.setStatusFilter(item.key)}
                className={`flex-1 min-w-[100px] px-4 py-3.5 text-xs whitespace-nowrap transition-colors cursor-pointer flex items-center justify-center gap-1.5 border-b-2 ${
                  isActive
                    ? 'border-[#B05A26] text-[#B05A26] font-bold bg-[#FFFBF5]'
                    : 'border-transparent text-[#7A5644] hover:text-[#B05A26] font-medium'
                }`}
              >
                <span>{item.label}</span>
                {item.count > 0 && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full leading-none ${
                      isActive
                        ? 'bg-[#B05A26] text-white font-bold'
                        : 'bg-[#F2E4D6] text-[#7A5644] font-semibold'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="p-3 sm:p-4 bg-[#FFFBF5]">
          <div className="relative">
            <Search className="w-4 h-4 text-[#7A5644] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={tab.searchQuery}
              onChange={(e) => tab.setSearchQuery(e.target.value)}
              placeholder="Search by Order ID or book / toy title..."
              className="w-full pl-10 pr-9 py-2.5 bg-white border border-[#E6D2C0] rounded-md text-xs text-[#4A2A1C] placeholder:text-[#C9B3A5] focus:outline-none focus:border-[#B05A26] transition-colors"
            />
            {tab.searchQuery && (
              <button
                type="button"
                onClick={() => tab.setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7A5644] hover:text-[#4A2A1C] p-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="bg-white border border-[#F2E4D6] rounded-md p-12 flex flex-col items-center justify-center gap-2 text-xs text-[#7A5644] shadow-xs">
          <Loader2 className="w-6 h-6 text-[#B05A26] animate-spin" />
          <span>Loading your order history...</span>
        </div>
      ) : tab.filteredOrders.length > 0 ? (
        <>
          <div className="space-y-4">
            {tab.paginatedOrders.map((ord) => (
              <OrderCard
                key={ord.id || ord.orderNumber}
                order={ord}
                isPayingThis={tab.payingOrderNumber === ord.orderNumber}
                onViewDetail={onViewOrderDetail}
                onTrack={onTrackOrder}
                onPayNow={tab.handlePayNow}
                onBuyAgain={tab.handleBuyAgain}
              />
            ))}
          </div>
          <OrdersPagination
            currentPage={tab.orderPage}
            totalPages={tab.totalOrderPages}
            totalItems={tab.filteredOrders.length}
            perPage={ORDERS_PER_PAGE}
            onPageChange={tab.setOrderPage}
          />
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
            {tab.searchQuery || tab.statusFilter !== 'all'
              ? 'No Matching Orders Found'
              : 'No Orders Yet'}
          </h3>
          <p className="text-xs text-[#7A5644] mb-5 max-w-sm mx-auto">
            {tab.searchQuery || tab.statusFilter !== 'all'
              ? 'Try clearing your search or selecting another order status tab.'
              : 'Explore our curated collection of children’s books and wooden toys from Malang.'}
          </p>
          {tab.searchQuery || tab.statusFilter !== 'all' ? (
            <button
              type="button"
              onClick={() => {
                tab.setSearchQuery('');
                tab.setStatusFilter('all');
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
