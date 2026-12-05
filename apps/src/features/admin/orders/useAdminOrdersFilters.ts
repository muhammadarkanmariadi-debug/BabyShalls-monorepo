'use client';

import { useMemo, useState } from 'react';
import type { AdminOrder } from '@/hooks/useAdminDashboard';
import { getOrderCustomerName } from './constants';

export function useAdminOrdersFilters(orders: AdminOrder[], initialStatusFilter: string) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter || 'ALL');
  const [courierFilter, setCourierFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');

  const statusCounts = useMemo(() => {
    let unpaid = 0;
    let toProcess = 0;
    let shipped = 0;
    let completed = 0;
    let cancelled = 0;
    for (const ord of orders) {
      if (ord.status === 'PENDING_PAYMENT') unpaid += 1;
      else if (ord.status === 'PAID' || ord.status === 'PROCESSING') toProcess += 1;
      else if (ord.status === 'SHIPPED') shipped += 1;
      else if (ord.status === 'COMPLETED') completed += 1;
      else if (ord.status === 'CANCELLED' || ord.status === 'REFUNDED') cancelled += 1;
    }
    return { all: orders.length, unpaid, toProcess, shipped, completed, cancelled };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = orders.filter((ord) => {
      if (statusFilter === 'TO_SHIP') {
        if (ord.status !== 'PAID' && ord.status !== 'PROCESSING') return false;
      } else if (statusFilter !== 'ALL' && ord.status !== statusFilter) {
        return false;
      }
      if (courierFilter !== 'ALL' && (ord.courierCode || '').toLowerCase() !== courierFilter) {
        return false;
      }
      if (q) {
        const customer = getOrderCustomerName(ord);
        const match =
          ord.orderNumber.toLowerCase().includes(q) ||
          customer.toLowerCase().includes(q) ||
          (ord.waybillNumber || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'oldest') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      if (sortBy === 'total_desc') return b.grandTotal - a.grandTotal;
      if (sortBy === 'total_asc') return a.grandTotal - b.grandTotal;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [orders, search, statusFilter, courierFilter, sortBy]);

  const hasActiveFilters = Boolean(search || statusFilter !== 'ALL' || courierFilter !== 'ALL');

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setCourierFilter('ALL');
    setSortBy('newest');
  };

  return {
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    courierFilter,
    setCourierFilter,
    sortBy,
    setSortBy,
    statusCounts,
    filteredOrders,
    hasActiveFilters,
    resetFilters,
  };
}

