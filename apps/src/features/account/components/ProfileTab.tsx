'use client';

import React, { useEffect, useState } from 'react';
import { Check, Loader2, Mail } from 'lucide-react';
import toast from 'react-hot-toast';
import { useUpdateAccountProfile, type AccountProfile } from '@/hooks/useAccount';
import type { AccountTabKey } from './types';
import { ProfileFamilyFields } from './ProfileFamilyFields';
import { ProfileSnapshotCard } from './ProfileSnapshotCard';

interface ProfileTabProps {
  profile: AccountProfile | undefined;
  isLoading: boolean;
  stats: {
    ordersCount: number;
    addressesCount: number;
    ticketsCount: number;
  };
  onOpenEmailModal: () => void;
  onNavigateTab: (tab: AccountTabKey) => void;
}

export const ProfileTab: React.FC<ProfileTabProps> = ({
  profile,
  isLoading,
  stats,
  onOpenEmailModal,
  onNavigateTab,
}) => {
  const updateProfileMutation = useUpdateAccountProfile();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [parentName, setParentName] = useState('');
  const [childName, setChildName] = useState('');
  const [childAge, setChildAge] = useState('');
  const [emailOptIn, setEmailOptIn] = useState(true);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    if (!profile) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setName(profile.name || '');
      setPhone(profile.phone || '');
      setParentName(profile.parentName || '');
      setChildName(profile.childName || '');
      setChildAge(profile.childAge || '');
      setEmailOptIn(profile.emailOptIn ?? true);
    });
    return () => {
      cancelled = true;
    };
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      toast.error('Full name must be at least 2 characters.');
      return;
    }

    try {
      await updateProfileMutation.mutateAsync({
        name: trimmedName,
        phone: phone.trim() || null,
        parentName: parentName.trim() || null,
        childName: childName.trim() || null,
        childAge: childAge.trim() || null,
        emailOptIn,
      });
      setSavedBanner(true);
      toast.success('Your profile information has been saved.');
      setTimeout(() => setSavedBanner(false), 3000);
    } catch {
      toast.error('Failed to update profile details. Please try again.');
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white border border-[#F2E4D6] rounded-md p-6 sm:p-8 shadow-xs space-y-6 animate-pulse">
        <div className="space-y-2 border-b border-[#F2E4D6] pb-4">
          <div className="h-5 w-40 bg-[#F2E4D6] rounded" />
          <div className="h-3.5 w-72 bg-[#FFF6EA] rounded" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-10 bg-[#FFFBF5] rounded border border-[#F2E4D6]" />
            ))}
          </div>
          <div className="lg:col-span-4 flex flex-col items-center gap-3">
            <div className="w-24 h-24 rounded-full bg-[#FBE6D8]" />
            <div className="h-4 w-32 bg-[#F2E4D6] rounded" />
          </div>
        </div>
      </div>
    );
  }

  const displayName = name.trim() || profile?.name || 'Member';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');

  const joinedLabel = profile?.createdAt
    ? new Date(profile.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    : null;

  return (
    <div className="bg-white border border-[#F2E4D6] rounded-md shadow-xs overflow-hidden">
      <div className="px-6 py-5 border-b border-[#F2E4D6]">
        <h1 className="font-heading text-lg font-bold text-[#4A2A1C]">My Profile</h1>
        <p className="text-xs text-[#7A5644] mt-0.5">
          Manage and protect your personal and family account information
        </p>
      </div>

      <div className="p-6 sm:p-7">
        {savedBanner && (
          <div className="mb-6 p-3.5 bg-[#DDF1E5] text-[#2A6E37] text-xs font-medium rounded-md border border-[#A7DBB8] flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>Profile details updated successfully!</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form onSubmit={handleSubmit} className="lg:col-span-8 space-y-5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-12 sm:items-center gap-1.5 sm:gap-4">
              <label htmlFor="profile-name" className="sm:col-span-4 sm:text-right text-[#7A5644] font-medium">
                Full Name <span className="text-[#C0392B]">*</span>
              </label>
              <div className="sm:col-span-8">
                <input
                  id="profile-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] placeholder:text-[#C9B3A5] focus:outline-none focus:border-[#B05A26] transition-colors"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 sm:items-center gap-1.5 sm:gap-4">
              <span className="sm:col-span-4 sm:text-right text-[#7A5644] font-medium">Email Address</span>
              <div className="sm:col-span-8 flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-[#FFFBF5] border border-[#F2E4D6] rounded-md">
                <div className="flex items-center gap-2 min-w-0">
                  <Mail className="w-3.5 h-3.5 text-[#7A5644] shrink-0" />
                  <span className="text-[#4A2A1C] font-medium truncate">{profile?.email || '—'}</span>
                </div>
                <button
                  type="button"
                  onClick={onOpenEmailModal}
                  className="text-xs font-semibold text-[#B05A26] hover:text-[#8E431A] hover:underline cursor-pointer shrink-0"
                >
                  Change
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 sm:items-center gap-1.5 sm:gap-4">
              <label htmlFor="profile-phone" className="sm:col-span-4 sm:text-right text-[#7A5644] font-medium">
                WhatsApp Number
              </label>
              <div className="sm:col-span-8">
                <input
                  id="profile-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 0812-3456-7890"
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] placeholder:text-[#C9B3A5] focus:outline-none focus:border-[#B05A26] transition-colors"
                />
                <p className="text-[11px] text-[#7A5644] mt-1">
                  Used for courier delivery updates &amp; workshop e-ticket notifications.
                </p>
              </div>
            </div>

            <ProfileFamilyFields
              parentName={parentName}
              onParentNameChange={setParentName}
              childName={childName}
              onChildNameChange={setChildName}
              childAge={childAge}
              onChildAgeChange={setChildAge}
              emailOptIn={emailOptIn}
              onEmailOptInChange={setEmailOptIn}
            />

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 pt-2">
              <span className="hidden sm:block sm:col-span-4" />
              <div className="sm:col-span-8">
                <button
                  type="submit"
                  disabled={updateProfileMutation.isPending}
                  className="inline-flex items-center justify-center gap-2 px-7 py-2.5 bg-[#B05A26] hover:bg-[#8E431A] text-white font-semibold text-xs rounded-md transition-colors cursor-pointer disabled:opacity-50 shadow-xs"
                >
                  {updateProfileMutation.isPending ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving Changes...</span>
                    </>
                  ) : (
                    <span>Save Changes</span>
                  )}
                </button>
              </div>
            </div>
          </form>

          <ProfileSnapshotCard
            displayName={displayName}
            initials={initials}
            avatarUrl={profile?.avatarUrl}
            joinedLabel={joinedLabel}
            stats={stats}
            onNavigateTab={onNavigateTab}
          />
        </div>
      </div>
    </div>
  );
};
