'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { AccountModals } from '@/features/account/components/AccountModals';
import { AccountSidebar } from '@/features/account/components/AccountSidebar';
import { AddressesTab } from '@/features/account/components/AddressesTab';
import { BookRequestsTab } from '@/features/account/components/BookRequestsTab';
import { ChangePasswordTab } from '@/features/account/components/ChangePasswordTab';
import { MobileAccountHub } from '@/features/account/components/MobileAccountHub';
import { OrdersTab } from '@/features/account/components/OrdersTab';
import { ProfileTab } from '@/features/account/components/ProfileTab';
import { TicketsTab } from '@/features/account/components/TicketsTab';
import { ACCOUNT_TAB_LABELS } from '@/features/account/components/types';
import { WishlistTab } from '@/features/account/components/WishlistTab';
import { useAccountDashboard } from '@/features/account/hooks/useAccountDashboard';

function AccountLoadingShell() {
  return (
    <div className="min-h-[70vh] bg-[#FFF6EA] flex flex-col items-center justify-center p-6 font-sans">
      <Loader2 className="w-7 h-7 text-[#B05A26] animate-spin mb-3" />
      <p className="text-xs font-medium text-[#7A5644]">Loading your BabyShalls account...</p>
    </div>
  );
}

function AccountDashboardContent() {
  const dash = useAccountDashboard();

  if (!dash.isAuthenticated) {
    return <AccountLoadingShell />;
  }

  const renderActiveTabPanel = () => (
    <>
      {dash.activeTab === 'profile' && (
        <ProfileTab
          profile={dash.profileData}
          isLoading={dash.isProfileLoading}
          stats={{
            ordersCount: dash.orders.length,
            addressesCount: dash.addresses.length,
            ticketsCount: dash.tickets.length,
          }}
          onOpenEmailModal={() => dash.setIsEmailModalOpen(true)}
          onNavigateTab={dash.handleSelectTab}
        />
      )}

      {dash.activeTab === 'password' && <ChangePasswordTab />}

      {dash.activeTab === 'addresses' && (
        <AddressesTab
          addresses={dash.addresses}
          isLoading={dash.isAddressesLoading}
          onAddNew={() => {
            dash.setAddressToEdit(null);
            dash.setIsAddressModalOpen(true);
          }}
          onEdit={(addr) => {
            dash.setAddressToEdit(addr);
            dash.setIsAddressModalOpen(true);
          }}
          onDelete={(addr) => dash.setAddressToDelete(addr)}
        />
      )}

      {dash.activeTab === 'orders' && (
        <OrdersTab
          orders={dash.orders}
          isLoading={dash.isOrdersLoading}
          storefrontProducts={dash.storefrontProducts}
          initialStatusFilter={dash.orderStatusParam}
          onTrackOrder={(orderNumber) => dash.setSelectedTrackingOrder(orderNumber)}
          onViewOrderDetail={(order) => dash.setSelectedOrderDetail(order)}
          onRefetchOrders={() => {
            void dash.refetchOrders();
          }}
        />
      )}

      {dash.activeTab === 'tickets' && (
        <TicketsTab tickets={dash.tickets} isLoading={dash.isTicketsLoading} />
      )}

      {dash.activeTab === 'requests' && (
        <BookRequestsTab requests={dash.bookRequests} isLoading={dash.isRequestsLoading} />
      )}

      {dash.activeTab === 'wishlist' && (
        <WishlistTab
          wishlistIds={dash.wishlistIds}
          isLoading={dash.isWishlistLoading}
          storefrontProducts={dash.storefrontProducts}
        />
      )}
    </>
  );

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans">
      <main className="flex-1 lg:py-10">
        <div className="lg:hidden">
          {!dash.rawTabParam ? (
            <MobileAccountHub
              profile={dash.profileData}
              isLoading={dash.isProfileLoading}
              orderCounts={dash.orderCounts}
              counts={{
                tickets: dash.tickets.length,
                requests: dash.bookRequests.length,
                wishlist: dash.wishlistIds.length,
                addresses: dash.addresses.length,
              }}
              onSelectTab={dash.handleSelectTab}
              onSelectOrderStatus={dash.handleSelectOrderStatus}
              onLogoutClick={() => dash.setIsLogoutModalOpen(true)}
            />
          ) : (
            <div>
              <div className="sticky top-[64px] z-30 bg-[#FFFFFF] border-b border-[#F2E4D6] px-4 py-3 flex items-center gap-3">
                <button
                  type="button"
                  onClick={dash.handleBackToMobileHub}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#B05A26] hover:text-[#8E431A] py-1 pr-2 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Account</span>
                </button>
                <span className="text-[#E6D2C0]">|</span>
                <h1 className="font-heading font-bold text-sm text-[#4A2A1C] truncate">
                  {ACCOUNT_TAB_LABELS[dash.activeTab]}
                </h1>
              </div>

              <div className="px-4 py-4">{renderActiveTabPanel()}</div>
            </div>
          )}
        </div>

        <div className="hidden lg:block max-w-[1200px] mx-auto px-8">
          <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-xs text-[#7A5644]">
            <Link href="/" className="hover:text-[#B05A26] transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-[#C9B3A5]" />
            <button
              type="button"
              onClick={() => dash.handleSelectTab('profile')}
              className="hover:text-[#B05A26] transition-colors cursor-pointer"
            >
              My Account
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-[#C9B3A5]" />
            <span className="font-semibold text-[#4A2A1C]">
              {ACCOUNT_TAB_LABELS[dash.activeTab]}
            </span>
          </nav>

          <div className="flex flex-row gap-7 items-start">
            <AccountSidebar
              activeTab={dash.activeTab}
              onSelectTab={dash.handleSelectTab}
              profile={dash.profileData}
              counts={{
                pendingOrders: dash.pendingOrdersCount,
                totalOrders: dash.orders.length,
                tickets: dash.tickets.length,
                requests: dash.bookRequests.length,
                wishlist: dash.wishlistIds.length,
              }}
              onLogoutClick={() => dash.setIsLogoutModalOpen(true)}
            />

            <section className="flex-1 w-full min-w-0">{renderActiveTabPanel()}</section>
          </div>
        </div>
      </main>

      <AccountModals
        profileData={dash.profileData}
        isEmailModalOpen={dash.isEmailModalOpen}
        onCloseEmailModal={() => dash.setIsEmailModalOpen(false)}
        isAddressModalOpen={dash.isAddressModalOpen}
        onCloseAddressModal={() => {
          dash.setIsAddressModalOpen(false);
          dash.setAddressToEdit(null);
        }}
        addressToEdit={dash.addressToEdit}
        addressToDelete={dash.addressToDelete}
        onCloseDeleteAddress={() => dash.setAddressToDelete(null)}
        isDeletingAddress={dash.isDeletingAddress}
        onConfirmDeleteAddress={dash.handleConfirmDeleteAddress}
        isLogoutModalOpen={dash.isLogoutModalOpen}
        onCloseLogoutModal={() => dash.setIsLogoutModalOpen(false)}
        onConfirmLogout={() => {
          dash.setIsLogoutModalOpen(false);
          dash.handleLogout();
        }}
        selectedTrackingOrder={dash.selectedTrackingOrder}
        onCloseTrackingOrder={() => dash.setSelectedTrackingOrder(null)}
        selectedOrderDetail={dash.selectedOrderDetail}
        onCloseOrderDetail={() => dash.setSelectedOrderDetail(null)}
        onTrackFromDetail={(orderNumber) => dash.setSelectedTrackingOrder(orderNumber)}
        onPayOrderFromModal={dash.handlePayOrderFromModal}
        isPayingModal={dash.isPayingModal}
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
