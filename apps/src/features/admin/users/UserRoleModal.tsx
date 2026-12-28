'use client';

import React, { useMemo, useState } from 'react';
import { UserCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { extractApiError } from '@/lib/axios';
import { getAdminUser } from '@/lib/auth-storage';
import { type AdminUserRow, useUpdateAdminUserRole } from '@/hooks/useAdminUsers';
import { AdminModal } from '@/components/admin/AdminModal';
import { useAdminI18n } from '@/features/admin/i18n/AdminPreferencesContext';

interface UserRoleModalProps {
  user: AdminUserRow | null;
  onClose: () => void;
}

function UserRoleForm({ user, onClose }: { user: AdminUserRow; onClose: () => void }) {
  const { t } = useAdminI18n();
  const [draftRole, setDraftRole] = useState<'USER' | 'ADMIN'>(user.role);
  const updateRoleMutation = useUpdateAdminUserRole();

  const currentAdminEmail = useMemo(() => (getAdminUser()?.email || '').toLowerCase(), []);
  const isEditingSelf = user.email.toLowerCase() === currentAdminEmail;

  const handleSaveRole = async () => {
    try {
      await updateRoleMutation.mutateAsync({ id: user.id, role: draftRole });
      toast.success(t('users.toast.updated'));
      onClose();
    } catch (err) {
      toast.error(extractApiError(err, t('users.toast.updateFailed')));
    }
  };

  return (
    <div className="space-y-4 text-xs">
      {isEditingSelf && (
        <div className="p-3 rounded-md bg-[#FFF1C7] border border-[#F7C94B] text-[#8A5A00] font-medium">
          You are viewing your own active administrator account. Self-demotion is disabled.
        </div>
      )}

      <div className="space-y-2">
        {(['USER', 'ADMIN'] as const).map((roleOption) => {
          const disabledOption = isEditingSelf && roleOption !== 'ADMIN';
          return (
            <label
              key={roleOption}
              className={`flex items-start gap-3 p-3.5 rounded-md border ${
                disabledOption ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
              } ${
                draftRole === roleOption
                  ? 'border-[#B05A26] bg-[#FFF6EA]'
                  : 'border-[#E6D2C0] bg-white'
              }`}
            >
              <input
                type="radio"
                name="user-role"
                disabled={disabledOption}
                checked={draftRole === roleOption}
                onChange={() => setDraftRole(roleOption)}
                className="mt-0.5"
              />
              <div>
                <p className="font-semibold text-[#4A2A1C]">
                  {roleOption === 'ADMIN' ? 'Admin (Full Dashboard Access)' : 'Customer (USER)'}
                </p>
                <p className="text-[11px] text-[#7A5644] mt-0.5">
                  {roleOption === 'ADMIN'
                    ? 'Can manage catalog, orders, workshops, vouchers, and CMS content.'
                    : 'Can shop, register for events, and view order history.'}
                </p>
              </div>
            </label>
          );
        })}
      </div>

      <div className="flex justify-end gap-2 pt-2 border-t border-[#F2E4D6]">
        <button
          type="button"
          onClick={onClose}
          className="h-9 px-4 rounded-md border border-[#E6D2C0] font-semibold text-[#7A5644] cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={updateRoleMutation.isPending || (isEditingSelf && draftRole !== 'ADMIN')}
          onClick={() => void handleSaveRole()}
          className="h-9 px-4 rounded-md bg-[#B05A26] hover:bg-[#8E431A] text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <UserCheck className="w-3.5 h-3.5" />
          <span>{updateRoleMutation.isPending ? 'Saving...' : 'Save Role'}</span>
        </button>
      </div>
    </div>
  );
}

export function UserRoleModal({ user, onClose }: UserRoleModalProps) {
  return (
    <AdminModal
      isOpen={Boolean(user)}
      onClose={onClose}
      title={`Change role for ${user?.name || ''}`}
      subtitle={user?.email || ''}
      size="md"
    >
      {user && <UserRoleForm key={user.id} user={user} onClose={onClose} />}
    </AdminModal>
  );
}

