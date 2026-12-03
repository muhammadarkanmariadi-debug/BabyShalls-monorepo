'use client';

import React, { Suspense, useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { USER_TOKEN_STORAGE_KEY } from '@/lib/axios';
import { openMidtransSnap } from '@/lib/midtrans-snap';
import { useStorefrontProducts } from '@/hooks/useProducts';
import {
  useAccountProfile,
  useAccountAddresses,
  useDeleteAccountAddress,
  useAccountOrders,
  useAccountTickets,
  useAccountBookRequests,
  useAccountWishlist,
  useOrderSnapToken,
  type AccountAddress,
  type AccountOrder,
} from '@/hooks/useAccount';
import { AccountSidebar } from '@/features/account/components/AccountSidebar';
import { MobileAccountHub } from '@/features/account/components/MobileAccountHub';
import { ProfileTab } from '@/features/account/components/ProfileTab';
import { ChangePasswordTab } from '@/features/account/components/ChangePasswordTab';
import { AddressesTab } from '@/features/account/components/AddressesTab';
import {
  OrdersTab,
  type OrderFilterKey,
} from '@/features/account/components/OrdersTab';
import { TicketsTab } from '@/features/account/components/TicketsTab';
import { BookRequestsTab } from '@/features/account/components/BookRequestsTab';
import { WishlistTab } from '@/features/account/components/WishlistTab';
import { EmailChangeModal } from '@/features/account/components/EmailChangeModal';
import { AddressFormModal } from '@/features/account/components/AddressFormModal';
import { DeleteAddressModal } from '@/features/account/components/DeleteAddressModal';
import { LogoutConfirmModal } from '@/features/account/components/LogoutConfirmModal';
import { OrderTrackingModal } from '@/features/account/components/OrderTrackingModal';
import { OrderDetailModal } from '@/features/account/components/OrderDetailModal';
import {
  ToastNotification,
  type ToastState,
} from '@/features/account/components/ToastNotification';
import {
  ACCOUNT_TAB_LABELS,
  normalizeAccountTab,
  type AccountTabKey,
} from '@/features/account/components/types';

function normalizeOrderStatusParam(raw: string | null): OrderFilterKey {
  switch (raw?.toLowerCase()) {
    case 'to_pay':
    case 'to_ship':
    case 'shipping':
    case 'completed':
    case 'cancelled':
      return raw.toLowerCase() as OrderFilterKey;
    default:
      return 'all';
  }
}

function AccountLoadingShell() {
  return (
    <div className="min-h-[70vh] bg-[#FFF6EA] flex flex-col items-center justify-center p-6 font-sans">
      <Loader2 className="w-7 h-7 text-[#B05A26] animate-spin mb-3" />
      <p className="text-xs font-medium text-[#7A5644]">
        Loading your BabyShalls account...
      </p>
    </div>
  );
}

function AccountDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    try {
      const token = window.localStorage.getItem(USER_TOKEN_STORAGE_KEY);
      if (token) {
        setIsAuthenticated(true);
      } else {
        router.replace('/login?redirect=/account');
      }
    } catch {
      router.replace('/login?redirect=/account');
    }
  }, [router]);

  const rawTabParam = searchParams.get('tab');
  const orderStatusParam = useMemo(
    () => normalizeOrderStatusParam(searchParams.get('status')),
    [searchParams]
  );

  const activeTab = useMemo(
    () => normalizeAccountTab(rawTabParam),
    [rawTabParam]
  );

  const handleSelectTab = (nextTab: AccountTabKey) => {
    router.replace(`/account?tab=${nextTab}`, { scroll: false });
  };

  const handleSelectOrderStatus = (status: OrderFilterKey) => {
    router.replace(`/account?tab=orders&status=${status}`, { scroll: false });
  };

  const handleBackToMobileHub = () => {
    router.replace('/account', { scroll: false });
  };

  // Real API Queries
  const {
    data: profileData,
    isLoading: isProfileLoading,
    isError: isProfileError,
  } = useAccountProfile(isAuthenticated);

  const { data: addresses = [], isLoading: isAddressesLoading } =
    useAccountAddresses(isAuthenticated);
  const {
    data: orders = [],
    isLoading: isOrdersLoading,
    refetch: refetchOrders,
  } = useAccountOrders(isAuthenticated);
  const { data: tickets = [], isLoading: isTicketsLoading } =
    useAccountTickets(isAuthenticated);
  const { data: bookRequests = [], isLoading: isRequestsLoading } =
    useAccountBookRequests(isAuthenticated);
  const { data: wishlistIds = [], isLoading: isWishlistLoading } =
    useAccountWishlist(isAuthenticated);

  const { products: storefrontProducts } = useStorefrontProducts();
  const deleteAddressMutation = useDeleteAccountAddress();
  const snapTokenMutation = useOrderSnapToken();

  // Handle expired/invalid JWT
  useEffect(() => {
    if (isProfileError) {
      try {
        window.localStorage.removeItem(USER_TOKEN_STORAGE_KEY);
        window.dispatchEvent(new Event('babyshalls-auth-changed'));
      } catch {
        // ignore storage errors
      }
      setIsAuthenticated(false);
      router.replace('/login?redirect=/account');
    }
  }, [isProfileError, router]);

  // Modal & Toast state
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [addressToEdit, setAddressToEdit] = useState<AccountAddress | null>(null);
  const [addressToDelete, setAddressToDelete] = useState<AccountAddress | null>(
    null
  );
  const [selectedTrackingOrder, setSelectedTrackingOrder] = useState<
    string | null
  >(null);
  const [selectedOrderDetail, setSelectedOrderDetail] =
    useState<AccountOrder | null>(null);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const orderCounts = useMemo(
    () => ({
      toPay: orders.filter((o) => o.status === 'PENDING_PAYMENT').length,
      toShip: orders.filter(
        (o) => o.status === 'PAID' || o.status === 'PROCESSING'
      ).length,
      shipping: orders.filter((o) => o.status === 'SHIPPED').length,
      completed: orders.filter((o) => o.status === 'COMPLETED').length,
      total: orders.length,
    }),
    [orders]
  );

  const pendingOrdersCount =
    orderCounts.toPay + orderCounts.toShip + orderCounts.shipping;

  const handleLogout = () => {
    try {
      window.localStorage.removeItem(USER_TOKEN_STORAGE_KEY);
      window.dispatchEvent(new Event('babyshalls-auth-changed'));
    } catch {
      // ignore storage errors
    }
    setIsAuthenticated(false);
    router.push('/login');
  };

  const handlePayOrderFromModal = async (orderNumber: string) => {
    try {
      const res = await snapTokenMutation.mutateAsync(orderNumber);
      const mode = openMidtransSnap(res.snapToken, res.redirectUrl, {
        onSuccess: () => {
          setToast({
            type: 'success',
            message: `Payment completed for order ${orderNumber}!`,
          });
          setSelectedOrderDetail(null);
          void refetchOrders();
        },
        onPending: () => {
          setToast({
            type: 'info',
            message: `Payment is pending for order ${orderNumber}.`,
          });
          void refetchOrders();
        },
        onError: () => {
          setToast({
            type: 'error',
            message: 'Payment could not be processed. Please try again.',
          });
        },
      });
      if (mode === 'dev') {
        setToast({
          type: 'info',
          message: 'Midtrans development placeholder active.',
        });
        void refetchOrders();
      }
    } catch {
      setToast({
        type: 'error',
        message: 'Failed to start payment session.',
      });
    }
  };

  if (!isAuthenticated) {
    return <AccountLoadingShell />;
  }

  const renderActiveTabPanel = () => (
    <>
      {activeTab === 'profile' && (
        <ProfileTab
          profile={profileData}
          isLoading={isProfileLoading}
          stats={{
            ordersCount: orders.length,
            addressesCount: addresses.length,
            ticketsCount: tickets.length,
          }}
          onOpenEmailModal={() => setIsEmailModalOpen(true)}
          onNavigateTab={handleSelectTab}
          onToast={setToast}
        />
      )}

      {activeTab === 'password' && <ChangePasswordTab onToast={setToast} />}

      {activeTab === 'addresses' && (
        <AddressesTab
          addresses={addresses}
          isLoading={isAddressesLoading}
          onAddNew={() => {
            setAddressToEdit(null);
            setIsAddressModalOpen(true);
          }}
          onEdit={(addr) => {
            setAddressToEdit(addr);
            setIsAddressModalOpen(true);
          }}
          onDelete={(addr) => setAddressToDelete(addr)}
          onToast={setToast}
        />
      )}

      {activeTab === 'orders' && (
        <OrdersTab
          orders={orders}
          isLoading={isOrdersLoading}
          storefrontProducts={storefrontProducts}
          initialStatusFilter={orderStatusParam}
          onTrackOrder={(orderNumber) => setSelectedTrackingOrder(orderNumber)}
          onViewOrderDetail={(order) => setSelectedOrderDetail(order)}
          onToast={setToast}
          onRefetchOrders={() => {
            void refetchOrders();
          }}
        />
      )}

      {activeTab === 'tickets' && (
        <TicketsTab tickets={tickets} isLoading={isTicketsLoading} />
      )}

      {activeTab === 'requests' && (
        <BookRequestsTab
          requests={bookRequests}
          isLoading={isRequestsLoading}
        />
      )}

      {activeTab === 'wishlist' && (
        <WishlistTab
          wishlistIds={wishlistIds}
          isLoading={isWishlistLoading}
          storefrontProducts={storefrontProducts}
          onToast={setToast}
        />
      )}
    </>
  );

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans">
      <main className="flex-1 lg:py-10">
        {/* Mobile Experience: Shopee "Me" Hub when no ?tab= param, or crisp Back Header + Sub-page */}
        <div className="lg:hidden">
          {!rawTabParam ? (
            <MobileAccountHub
              profile={profileData}
              isLoading={isProfileLoading}
              orderCounts={orderCounts}
              counts={{
                tickets: tickets.length,
                requests: bookRequests.length,
                wishlist: wishlistIds.length,
                addresses: addresses.length,
              }}
              onSelectTab={handleSelectTab}
              onSelectOrderStatus={handleSelectOrderStatus}
              onLogoutClick={() => setIsLogoutModalOpen(true)}
            />
          ) : (
            <div>
              <div className="sticky top-[64px] z-30 bg-[#FFFFFF] border-b border-[#F2E4D6] px-4 py-3 flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleBackToMobileHub}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#B05A26] hover:text-[#8E431A] py-1 pr-2 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Account</span>
                </button>
                <span className="text-[#E6D2C0]">|</span>
                <h1 className="font-heading font-bold text-sm text-[#4A2A1C] truncate">
                  {ACCOUNT_TAB_LABELS[activeTab]}
                </h1>
              </div>

              <div className="px-4 py-4">{renderActiveTabPanel()}</div>
            </div>
          )}
        </div>

        {/* Desktop Experience: Shopee Web 2-Column Dashboard */}
        <div className="hidden lg:block max-w-[1200px] mx-auto px-8">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="mb-5 flex items-center gap-1.5 text-xs text-[#7A5644]"
          >
            <Link href="/" className="hover:text-[#B05A26] transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-[#C9B3A5]" />
            <button
              type="button"
              onClick={() => handleSelectTab('profile')}
              className="hover:text-[#B05A26] transition-colors cursor-pointer"
            >
              My Account
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-[#C9B3A5]" />
            <span className="font-semibold text-[#4A2A1C]">
              {ACCOUNT_TAB_LABELS[activeTab]}
            </span>
          </nav>

          <div className="flex flex-row gap-7 items-start">
            <AccountSidebar
              activeTab={activeTab}
              onSelectTab={handleSelectTab}
              profile={profileData}
              counts={{
                pendingOrders: pendingOrdersCount,
                totalOrders: orders.length,
                tickets: tickets.length,
                requests: bookRequests.length,
                wishlist: wishlistIds.length,
              }}
              onLogoutClick={() => setIsLogoutModalOpen(true)}
            />

            <section className="flex-1 w-full min-w-0">
              {renderActiveTabPanel()}
            </section>
          </div>
        </div>
      </main>

      {/* Notifications & Modals */}
      <ToastNotification toast={toast} onClose={() => setToast(null)} />

      <EmailChangeModal
        isOpen={isEmailModalOpen}
        onClose={() => setIsEmailModalOpen(false)}
        currentEmail={profileData?.email || ''}
        onSuccess={(newEmail) => {
          setToast({
            type: 'success',
            message: `Account email updated to ${newEmail}`,
          });
        }}
      />

      <AddressFormModal
        isOpen={isAddressModalOpen}
        onClose={() => {
          setIsAddressModalOpen(false);
          setAddressToEdit(null);
        }}
        addressToEdit={addressToEdit}
        defaultReceiverName={profileData?.name || ''}
        defaultPhone={profileData?.phone || ''}
        onSuccess={(msg) => setToast({ type: 'success', message: msg })}
      />

      <DeleteAddressModal
        isOpen={Boolean(addressToDelete)}
        onClose={() => setAddressToDelete(null)}
        address={addressToDelete}
        isDeleting={deleteAddressMutation.isPending}
        onConfirm={async () => {
          if (!addressToDelete) return;
          try {
            await deleteAddressMutation.mutateAsync(addressToDelete.id);
            setToast({
              type: 'success',
              message: `Address "${addressToDelete.label === 'Rumah'
                  ? 'Home'
                  : addressToDelete.label
                }" deleted successfully!`,
            });
            setAddressToDelete(null);
          } catch {
            setToast({
              type: 'error',
              message: 'Failed to delete shipping address.',
            });
          }
        }}
      />

      <LogoutConfirmModal
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={() => {
          setIsLogoutModalOpen(false);
          handleLogout();
        }}
      />

      <OrderTrackingModal
        isOpen={Boolean(selectedTrackingOrder)}
        onClose={() => setSelectedTrackingOrder(null)}
        orderNumber={selectedTrackingOrder}
      />

      <OrderDetailModal
        order={selectedOrderDetail}
        onClose={() => setSelectedOrderDetail(null)}
        onTrack={(orderNumber) => setSelectedTrackingOrder(orderNumber)}
        onPayNow={handlePayOrderFromModal}
        isPaying={snapTokenMutation.isPending}
      />
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<AccountLoadingShell />}>
      <AccountDashboardContent />
    </Suspense>
  );
}
