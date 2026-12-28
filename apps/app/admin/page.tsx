'use client';

import React, { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Bell,
  BookOpen,
  CalendarCheck,
  FileText,
  LayoutDashboard,
  Link2,
  Loader2,
  Package,
  ShoppingBag,
  TicketPercent,
  Users,
} from 'lucide-react';
import { useAdminGuard } from '@/hooks/useAuthGuard';
import { useAdminOrders, useAdminProducts, useAdminStats } from '@/hooks/useAdminDashboard';
import { AdminNavItem, AdminShell } from '@/components/admin/ui/AdminShell';
import { useAdminI18n } from '@/features/admin/i18n/AdminPreferencesContext';
import type { AdminTranslationKey } from '@/features/admin/i18n/dictionaries';
import { AdminOverviewTab } from '@/features/admin/dashboard/AdminOverviewTab';
import { AdminCatalogSection } from '@/features/admin/products/catalog/AdminCatalogSection';
import { AdminOrdersSection } from '@/features/admin/orders/AdminOrdersSection';
import { AdminWorkshopsSection } from '@/features/admin/events/workshops/AdminWorkshopsSection';
import { AdminVouchersSection } from '@/features/admin/vouchers/AdminVouchersSection';
import { AdminBroadcastSection } from '@/features/admin/broadcast/AdminBroadcastSection';
import { AdminBookRequestsSection } from '@/features/admin/book-requests/AdminBookRequestsSection';
import { AdminCmsSection } from '@/features/admin/cms/AdminCmsSection';
import { AdminShortlinksSection } from '@/features/admin/shortlinks/AdminShortlinksSection';
import { AdminUsersSection } from '@/features/admin/users/AdminUsersSection';

type AdminTab =
  | 'dashboard'
  | 'orders'
  | 'products'
  | 'workshops'
  | 'vouchers'
  | 'broadcast'
  | 'shortlinks'
  | 'requests'
  | 'cms'
  | 'users';

const VALID_TABS = new Set<AdminTab>([
  'dashboard',
  'orders',
  'products',
  'workshops',
  'vouchers',
  'broadcast',
  'shortlinks',
  'requests',
  'cms',
  'users',
]);

const TAB_TITLE_KEYS: Record<AdminTab, AdminTranslationKey> = {
  dashboard: 'title.dashboard',
  orders: 'title.orders',
  products: 'title.products',
  workshops: 'title.workshops',
  vouchers: 'title.vouchers',
  broadcast: 'title.broadcast',
  shortlinks: 'title.shortlinks',
  requests: 'title.requests',
  cms: 'title.cms',
  users: 'title.users',
};

function resolveTabParam(raw: string | null): AdminTab {
  if (raw && VALID_TABS.has(raw as AdminTab)) {
    return raw as AdminTab;
  }
  return 'dashboard';
}

function AdminDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useAdminI18n();
  const { isReady, adminUser, logout: handleLogout } = useAdminGuard();

  const activeTab = resolveTabParam(searchParams.get('tab'));
  const orderStatusParam = searchParams.get('status') || 'ALL';
  const productStockParam = searchParams.get('stock') || 'ALL';

  const handleSelectTab = (nextId: string, query?: Record<string, string>) => {
    const resolved = resolveTabParam(nextId);
    const sp = new URLSearchParams({ tab: resolved });
    if (query) {
      for (const [k, v] of Object.entries(query)) {
        if (v) sp.set(k, v);
      }
    }
    router.replace(`/admin?${sp.toString()}`, { scroll: false });
  };

  const { data: stats, isError: isStatsError } = useAdminStats(isReady);
  const { data: orders = [] } = useAdminOrders(isReady && activeTab === 'dashboard');
  const { data: products = [] } = useAdminProducts(isReady && activeTab === 'dashboard');

  React.useEffect(() => {
    if (isStatsError) {
      handleLogout();
    }
  }, [isStatsError, handleLogout]);

  if (!isReady) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center gap-2 text-sm font-medium text-[#7A5644]">
        <Loader2 className="w-4 h-4 animate-spin text-[#B05A26]" />
        <span>{t('shell.loadingPortal')}</span>
      </div>
    );
  }

  const pendingOrdersCount =
    stats?.pendingOrdersCount ??
    orders.filter((o) => o.status === 'PAID' || o.status === 'PROCESSING').length;
  const unpaidOrdersCount = orders.filter((o) => o.status === 'PENDING_PAYMENT').length;
  const lowStockCount = products.filter((p) => p.stock > 0 && p.stock <= 5).length;
  const outOfStockCount = products.filter((p) => p.stock === 0).length;

  const groupMain = t('nav.group.main');
  const groupStore = t('nav.group.store');
  const groupActivities = t('nav.group.activities');
  const groupSettings = t('nav.group.settings');

  const navItems: AdminNavItem[] = [
    { id: 'dashboard', label: t('nav.dashboard'), icon: LayoutDashboard, group: groupMain },
    {
      id: 'orders',
      label: t('nav.orders'),
      icon: ShoppingBag,
      badge: pendingOrdersCount || undefined,
      group: groupStore,
    },
    { id: 'products', label: t('nav.products'), icon: Package, group: groupStore },
    { id: 'vouchers', label: t('nav.vouchers'), icon: TicketPercent, group: groupStore },
    { id: 'workshops', label: t('nav.workshops'), icon: CalendarCheck, group: groupActivities },
    {
      id: 'requests',
      label: t('nav.requests'),
      icon: BookOpen,
      badge: stats?.pendingBookRequests ?? stats?.totalBookRequests,
      group: groupActivities,
    },
    { id: 'broadcast', label: t('nav.broadcast'), icon: Bell, group: groupActivities },
    { id: 'shortlinks', label: t('nav.shortlinks'), icon: Link2, group: groupActivities },
    { id: 'cms', label: t('nav.cms'), icon: FileText, group: groupSettings },
    { id: 'users', label: t('nav.users'), icon: Users, group: groupSettings },
  ];

  return (
    <AdminShell
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={handleSelectTab}
      pageTitle={t(TAB_TITLE_KEYS[activeTab])}
      adminName={adminUser?.name || 'Admin'}
      adminEmail={adminUser?.email || 'ADMIN'}
      onLogout={handleLogout}
    >
      {activeTab === 'dashboard' && (
        <AdminOverviewTab
          enabled={isReady}
          adminName={adminUser?.name || 'BabyShalls Admin'}
          stats={stats}
          pendingOrdersCount={pendingOrdersCount}
          unpaidOrdersCount={unpaidOrdersCount}
          lowStockCount={lowStockCount}
          outOfStockCount={outOfStockCount}
          onSelectTab={handleSelectTab}
        />
      )}

      {activeTab === 'orders' && (
        <AdminOrdersSection
          key={orderStatusParam}
          enabled={isReady}
          initialStatusFilter={orderStatusParam}
        />
      )}
      {activeTab === 'products' && (
        <AdminCatalogSection
          key={productStockParam}
          enabled={isReady}
          initialStockFilter={productStockParam}
        />
      )}
      {activeTab === 'workshops' && <AdminWorkshopsSection enabled={isReady} />}
      {activeTab === 'vouchers' && <AdminVouchersSection enabled={isReady} />}
      {activeTab === 'broadcast' && <AdminBroadcastSection enabled={isReady} />}
      {activeTab === 'shortlinks' && <AdminShortlinksSection enabled={isReady} />}
      {activeTab === 'requests' && <AdminBookRequestsSection enabled={isReady} />}
      {activeTab === 'cms' && <AdminCmsSection enabled={isReady} />}
      {activeTab === 'users' && <AdminUsersSection enabled={isReady} />}
    </AdminShell>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white flex items-center justify-center gap-2 text-sm font-medium text-[#7A5644]">
          <Loader2 className="w-4 h-4 animate-spin text-[#B05A26]" />
          <span>Loading BabyShalls Admin Portal...</span>
        </div>
      }
    >
      <AdminDashboardContent />
    </Suspense>
  );
}
