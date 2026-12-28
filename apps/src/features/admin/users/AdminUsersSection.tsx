'use client';

import React, { useMemo, useState } from 'react';
import { Shield } from 'lucide-react';
import { type AdminUserRow, useAdminUsers } from '@/hooks/useAdminUsers';
import { QueryStateBoundary } from '@/components/ui/QueryStateBoundary';
import { DataTableToolbar } from '@/components/admin/DataTableToolbar';
import { AdminPagination, usePaginatedList } from '@/components/admin/ui/AdminPagination';
import { CsvExportButton } from '@/components/admin/ui/CsvExportButton';
import { useAdminI18n } from '@/features/admin/i18n/AdminPreferencesContext';
import { UserRoleModal } from './UserRoleModal';

export function AdminUsersSection({ enabled }: { enabled: boolean }) {
  const { t } = useAdminI18n();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');
  const [editingUser, setEditingUser] = useState<AdminUserRow | null>(null);

  const { data: users = [], isLoading, isError, error, refetch } = useAdminUsers(enabled);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (q) {
        const match =
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          (u.phone || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'name_asc') return a.name.localeCompare(b.name);
      if (sortBy === 'orders_desc') return b.ordersCount - a.ordersCount;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [users, search, roleFilter, sortBy]);

  const {
    page,
    setPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems,
  } = usePaginatedList(filtered, 10);

  const hasActiveFilters = Boolean(search || roleFilter !== 'ALL');

  const handleResetFilters = () => {
    setSearch('');
    setRoleFilter('ALL');
    setSortBy('newest');
    setPage(1);
  };

  return (
    <div className="bg-white border border-[#F2E4D6] rounded-md p-5 sm:p-6 space-y-4 shadow-xs">
      <div>
        <h2 className="font-heading text-base font-bold text-[#4A2A1C]">
          {t('title.users')} ({filtered.length}/{users.length})
        </h2>
        <p className="text-xs text-[#7A5644]">
          {t('users.subtitle')}
        </p>
      </div>

      <DataTableToolbar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search name, email, or phone..."
        filterValue={roleFilter}
        onFilterChange={(val) => {
          setRoleFilter(val);
          setPage(1);
        }}
        filterOptions={[
          { label: 'Store Admin', value: 'ADMIN' },
          { label: 'Customer (USER)', value: 'USER' },
        ]}
        filterLabel="All Roles"
        sortValue={sortBy}
        onSortChange={(val) => {
          setSortBy(val);
          setPage(1);
        }}
        sortOptions={[
          { label: 'Newest Joined', value: 'newest' },
          { label: 'Name (A-Z)', value: 'name_asc' },
          { label: 'Most Orders', value: 'orders_desc' },
        ]}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={handleResetFilters}
        rightAction={
          <CsvExportButton
            endpoint="/admin/import-export/users/export"
            filename="babyshalls-users.csv"
          />
        }
      />

      {isError && (
        <QueryStateBoundary isLoading={false} isError={isError} error={error} onRetry={() => void refetch()}>
          {null}
        </QueryStateBoundary>
      )}
      {isLoading ? (
        <p className="text-xs text-[#7A5644] py-8 text-center">Loading user records...</p>
      ) : filtered.length === 0 ? (
        <div className="py-10 text-center space-y-2">
          <p className="text-xs text-[#7A5644]">No users match the current filter.</p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs font-semibold text-[#B05A26] hover:underline cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-md border border-[#E6D2C0]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FFFBF5] text-[#4A2A1C] font-semibold border-b border-[#E6D2C0]">
                <tr>
                  <th className="py-3 px-3.5">Name</th>
                  <th className="py-3 px-3.5">Email</th>
                  <th className="py-3 px-3.5">Phone</th>
                  <th className="py-3 px-3.5">Total Orders</th>
                  <th className="py-3 px-3.5">Role</th>
                  <th className="py-3 px-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2E4D6]">
                {paginatedItems.map((u) => (
                  <tr key={u.id} className="hover:bg-[#FFFBF5] transition-colors">
                    <td className="py-3 px-3.5 font-bold text-[#4A2A1C]">{u.name}</td>
                    <td className="py-3 px-3.5 text-[#7A5644]">{u.email}</td>
                    <td className="py-3 px-3.5 text-[#7A5644]">{u.phone || '-'}</td>
                    <td className="py-3 px-3.5 font-bold text-[#3F5FA0] tabular-nums">
                      {u.ordersCount} orders
                    </td>
                    <td className="py-3 px-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          u.role === 'ADMIN'
                            ? 'bg-[#FBE6D8] text-[#8E431A] border border-[#EFA27A]'
                            : 'bg-[#E4ECFB] text-[#3F5FA0] border border-[#92B2F3]'
                        }`}
                      >
                        {u.role === 'ADMIN' ? t('users.roleAdmin') : t('users.roleUser')}
                      </span>
                    </td>
                    <td className="py-3 px-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setEditingUser(u)}
                        className="px-3 py-1 rounded-md border border-[#92B2F3] text-[#3F5FA0] font-semibold hover:bg-[#E4ECFB] inline-flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Shield className="w-3 h-3" /> Change Role
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <AdminPagination
            page={page}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </>
      )}

      <UserRoleModal user={editingUser} onClose={() => setEditingUser(null)} />
    </div>
  );
}

