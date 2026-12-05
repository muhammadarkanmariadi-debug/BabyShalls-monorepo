'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { useCustomerGuard } from '@/hooks/useAuthGuard';
import { useUnreadNotificationCount } from '@/hooks/useNotifications';
import { useStorefrontProducts } from '@/hooks/useProducts';
import {
  useAccountAddresses,
  useAccountBookRequests,
  useAccountOrders,
  useAccountProfile,
  useAccountTickets,
  useAccountWishlist,
  useDeleteAccountAddress,
  type AccountAddress,
} from '@/hooks/useAccount';
import type { OrderFilterKey } from '../components/OrdersTab';
import { normalizeAccountTab, type AccountTabKey } from '../components/types';

function normalizeOrderStatusParam(raw: string | null): OrderFilterKey {
  switch (raw?.toLowerCase()) {
    case 'to_pay':
    case 'to_ship':
    case 'shipping':
    case 'completed':
    case 'return_refund':
    case 'cancelled':
      return raw.toLowerCase() as OrderFilterKey;
    default:
      return 'all';
  }
}

export function useAccountDashboard() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const { isAuthenticated, logout, clearExpiredSession } = useCustomerGuard({
    redirectTo: '/login?redirect=/account',
  });

  const rawTabParam = searchParams.get('tab');
  const orderStatusParam = useMemo(
    () => normalizeOrderStatusParam(searchParams.get('status')),
    [searchParams]
  );
  const activeTab = useMemo(() => normalizeAccountTab(rawTabParam), [rawTabParam]);

  const handleSelectTab = (nextTab: AccountTabKey) => {
    router.replace(`/account?tab=${nextTab}`, { scroll: false });
  };

  const handleSelectOrderStatus = (status: OrderFilterKey) => {
    router.replace(`/account?tab=orders&status=${status}`, { scroll: false });
  };

  const handleBackToMobileHub = () => {
    router.replace('/account', { scroll: false });
  };

  const { data: profileData, isLoading: isProfileLoading, isError: isProfileError } =
    useAccountProfile(isAuthenticated);
  const { data: addresses = [], isLoading: isAddressesLoading } =
    useAccountAddresses(isAuthenticated);
  const {
    data: orders = [],
    isLoading: isOrdersLoading,
    refetch: refetchOrders,
  } = useAccountOrders(isAuthenticated);
  const { data: tickets = [], isLoading: isTicketsLoading } = useAccountTickets(isAuthenticated);
  const { data: bookRequests = [], isLoading: isRequestsLoading } =
    useAccountBookRequests(isAuthenticated);
  const { data: wishlistIds = [], isLoading: isWishlistLoading } =
    useAccountWishlist(isAuthenticated);
  const { data: unreadNotifData } = useUnreadNotificationCount(isAuthenticated);

  const { products: storefrontProducts } = useStorefrontProducts();
  const deleteAddressMutation = useDeleteAccountAddress();

  useEffect(() => {
    if (isProfileError) {
      clearExpiredSession('/login?redirect=/account');
    }
  }, [isProfileError, clearExpiredSession]);

  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [addressToEdit, setAddressToEdit] = useState<AccountAddress | null>(null);
  const [addressToDelete, setAddressToDelete] = useState<AccountAddress | null>(null);
  const [selectedTrackingOrder, setSelectedTrackingOrder] = useState<string | null>(null);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

  const orderCounts = useMemo(
    () => ({
      toPay: orders.filter((o) => o.status === 'PENDING_PAYMENT').length,
      toShip: orders.filter((o) => o.status === 'PAID' || o.status === 'PROCESSING').length,
      shipping: orders.filter((o) => o.status === 'SHIPPED').length,
      completed: orders.filter((o) => o.status === 'COMPLETED').length,
      total: orders.length,
    }),
    [orders]
  );

  const pendingOrdersCount = orderCounts.toPay + orderCounts.toShip + orderCounts.shipping;

  const handleLogout = () => {
    logout('/login');
  };

  const handleConfirmDeleteAddress = async () => {
    if (!addressToDelete) return;
    try {
      await deleteAddressMutation.mutateAsync(addressToDelete.id);
      const displayLabel = addressToDelete.label === 'Rumah' ? 'Home' : addressToDelete.label;
      toast.success(`Address "${displayLabel}" deleted successfully!`);
      setAddressToDelete(null);
    } catch {
      toast.error('Failed to delete shipping address.');
    }
  };

  return {
    isAuthenticated,
    rawTabParam,
    activeTab,
    orderStatusParam,
    handleSelectTab,
    handleSelectOrderStatus,
    handleBackToMobileHub,
    profileData,
    isProfileLoading,
    addresses,
    isAddressesLoading,
    orders,
    isOrdersLoading,
    refetchOrders,
    tickets,
    isTicketsLoading,
    bookRequests,
    isRequestsLoading,
    wishlistIds,
    isWishlistLoading,
    unreadNotificationsCount: unreadNotifData?.unreadCount ?? 0,
    storefrontProducts,
    orderCounts,
    pendingOrdersCount,
    isEmailModalOpen,
    setIsEmailModalOpen,
    isAddressModalOpen,
    setIsAddressModalOpen,
    addressToEdit,
    setAddressToEdit,
    addressToDelete,
    setAddressToDelete,
    isDeletingAddress: deleteAddressMutation.isPending,
    handleConfirmDeleteAddress,
    selectedTrackingOrder,
    setSelectedTrackingOrder,
    isLogoutModalOpen,
    setIsLogoutModalOpen,
    handleLogout,
  };
}

