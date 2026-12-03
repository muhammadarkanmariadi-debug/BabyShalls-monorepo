'use client';

import React, { useState } from 'react';
import {
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { useChangeAccountPassword } from '@/hooks/useAccount';
import type { ToastState } from './ToastNotification';

interface ChangePasswordTabProps {
  onToast: (toast: ToastState) => void;
}

export const ChangePasswordTab: React.FC<ChangePasswordTabProps> = ({
  onToast,
}) => {
  const changePasswordMutation = useChangeAccountPassword();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!currentPassword) {
      setErrorMsg('Please enter your current password.');
      return;
    }
    if (newPassword.length < 6) {
      setErrorMsg('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('New password and confirmation do not match.');
      return;
    }
    if (newPassword === currentPassword) {
      setErrorMsg('New password must be different from your current password.');
      return;
    }

    try {
      await changePasswordMutation.mutateAsync({
        currentPassword,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccessMsg('Your password has been updated securely.');
      onToast({
        type: 'success',
        message: 'Password updated successfully!',
      });
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } }; message?: string };
      const rawMessage = apiErr?.response?.data?.error || apiErr?.message || '';
      const friendlyMessage = rawMessage.toLowerCase().includes('tidak sesuai')
        ? 'Your current password is incorrect. Please try again.'
        : rawMessage || 'Failed to update password. Please check your current password.';
      setErrorMsg(friendlyMessage);
    }
  };

  return (
    <div className="bg-white border border-[#F2E4D6] rounded-md shadow-xs overflow-hidden">
      {/* Header */}
      <div className="px-6 py-5 border-b border-[#F2E4D6]">
        <h1 className="font-heading text-lg font-bold text-[#4A2A1C]">
          Change Password
        </h1>
        <p className="text-xs text-[#7A5644] mt-0.5">
          For your account security, please use a strong password and do not share it with anyone.
        </p>
      </div>

      <div className="p-6 sm:p-7 max-w-2xl">
        {errorMsg && (
          <div className="mb-5 p-3.5 bg-[#FDF0ED] border border-[#F5C2B8] text-[#C0392B] text-xs rounded-md flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-5 p-3.5 bg-[#DDF1E5] border border-[#A7DBB8] text-[#2A6E37] text-xs font-medium rounded-md flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5 text-xs">
          {/* Current Password */}
          <div className="grid grid-cols-1 sm:grid-cols-12 sm:items-center gap-1.5 sm:gap-4">
            <label
              htmlFor="current-password"
              className="sm:col-span-4 sm:text-right text-[#7A5644] font-medium"
            >
              Current Password <span className="text-[#C0392B]">*</span>
            </label>
            <div className="sm:col-span-8 relative">
              <input
                id="current-password"
                type={showCurrent ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter your current password"
                className="w-full pl-3.5 pr-10 py-2.5 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] placeholder:text-[#C9B3A5] focus:outline-none focus:border-[#B05A26] transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowCurrent((prev) => !prev)}
                aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7A5644] hover:text-[#4A2A1C] p-1 cursor-pointer"
              >
                {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* New Password */}
          <div className="grid grid-cols-1 sm:grid-cols-12 sm:items-center gap-1.5 sm:gap-4">
            <label
              htmlFor="new-password"
              className="sm:col-span-4 sm:text-right text-[#7A5644] font-medium"
            >
              New Password <span className="text-[#C0392B]">*</span>
            </label>
            <div className="sm:col-span-8 relative">
              <input
                id="new-password"
                type={showNew ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full pl-3.5 pr-10 py-2.5 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] placeholder:text-[#C9B3A5] focus:outline-none focus:border-[#B05A26] transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowNew((prev) => !prev)}
                aria-label={showNew ? 'Hide new password' : 'Show new password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7A5644] hover:text-[#4A2A1C] p-1 cursor-pointer"
              >
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Confirm New Password */}
          <div className="grid grid-cols-1 sm:grid-cols-12 sm:items-center gap-1.5 sm:gap-4">
            <label
              htmlFor="confirm-password"
              className="sm:col-span-4 sm:text-right text-[#7A5644] font-medium"
            >
              Confirm Password <span className="text-[#C0392B]">*</span>
            </label>
            <div className="sm:col-span-8 relative">
              <input
                id="confirm-password"
                type={showConfirm ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your new password"
                className="w-full pl-3.5 pr-10 py-2.5 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] placeholder:text-[#C9B3A5] focus:outline-none focus:border-[#B05A26] transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7A5644] hover:text-[#4A2A1C] p-1 cursor-pointer"
              >
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Security Hint */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <span className="hidden sm:block sm:col-span-4" />
            <div className="sm:col-span-8 p-3.5 rounded-md bg-[#FFFBF5] border border-[#F2E4D6] flex items-start gap-2.5 text-[11px] text-[#7A5644]">
              <ShieldCheck className="w-4 h-4 text-[#B05A26] shrink-0 mt-0.5" />
              <span>
                Tip: Combine letters and numbers for stronger protection. If you signed up using Google and forgot your password, you can reset it from the Sign In page.
              </span>
            </div>
          </div>

          {/* Submit */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 pt-1">
            <span className="hidden sm:block sm:col-span-4" />
            <div className="sm:col-span-8">
              <button
                type="submit"
                disabled={changePasswordMutation.isPending}
                className="inline-flex items-center justify-center gap-2 px-7 py-2.5 bg-[#B05A26] hover:bg-[#8E431A] text-white font-semibold text-xs rounded-md transition-colors cursor-pointer disabled:opacity-50 shadow-xs"
              >
                {changePasswordMutation.isPending ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Updating Password...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Confirm Password Change</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
