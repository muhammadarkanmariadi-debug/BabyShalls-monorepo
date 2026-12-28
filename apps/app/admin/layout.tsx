import type { Metadata } from 'next';
import { AdminPreferencesProvider } from '@/features/admin/i18n/AdminPreferencesContext';

export const metadata: Metadata = {
  title: 'Admin Dashboard',
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminPreferencesProvider>{children}</AdminPreferencesProvider>;
}
