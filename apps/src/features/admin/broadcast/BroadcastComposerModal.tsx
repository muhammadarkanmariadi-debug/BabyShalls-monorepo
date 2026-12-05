'use client';

import React from 'react';
import { CalendarClock, Eye, Pencil, Send } from 'lucide-react';
import type { AdminBroadcastAudience, AdminBroadcastCategory } from '@/hooks/useAdminBroadcasts';
import { AdminModal } from '@/components/admin/AdminModal';
import { AdminField } from '@/components/admin/ui/AdminField';
import { SlugInput } from '@/components/admin/ui/SlugInput';
import { BroadcastCardPreview } from './BroadcastCardPreview';
import {
  AUDIENCE_LABELS,
  CTA_PRESETS,
  useBroadcastComposer,
} from './useBroadcastComposer';

interface BroadcastComposerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function BroadcastComposerModal({ isOpen, onClose }: BroadcastComposerModalProps) {
  const vm = useBroadcastComposer(onClose);

  return (
    <AdminModal
      isOpen={isOpen}
      onClose={vm.resetAndClose}
      title="Create Broadcast Notification"
      subtitle="Publish in-app updates, promos, or workshop invitations directly to customer dashboards."
      size="xl"
    >
      <form onSubmit={vm.handleSubmit} className="space-y-4 text-xs">
        <div className="inline-flex items-center gap-1 p-1 rounded-md bg-[#FFFBF5] border border-[#E6D2C0]">
          <button
            type="button"
            onClick={() => vm.setComposeMode('edit')}
            className={`h-8 px-3 rounded-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              vm.composeMode === 'edit' ? 'bg-[#B05A26] text-white' : 'text-[#7A5644] hover:text-[#4A2A1C]'
            }`}
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Compose</span>
          </button>
          <button
            type="button"
            onClick={() => vm.setComposeMode('preview')}
            className={`h-8 px-3 rounded-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              vm.composeMode === 'preview' ? 'bg-[#B05A26] text-white' : 'text-[#7A5644] hover:text-[#4A2A1C]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Dashboard Preview</span>
          </button>
        </div>

        {vm.composeMode === 'edit' ? (
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <AdminField label="Notification Category">
                <select
                  value={vm.category}
                  onChange={(e) => vm.setCategory(e.target.value as AdminBroadcastCategory)}
                  className="w-full h-10 px-3 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
                >
                  <option value="PROMO">Promo / Voucher</option>
                  <option value="EVENT">Event / Workshop</option>
                  <option value="INFO">Store Info</option>
                  <option value="SYSTEM">System Update</option>
                </select>
              </AdminField>
              <AdminField label="Target Audience">
                <select
                  value={vm.audience}
                  onChange={(e) => vm.setAudience(e.target.value as AdminBroadcastAudience)}
                  className="w-full h-10 px-3 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
                >
                  <option value="ALL_USERS">All Registered Customers</option>
                  <option value="OPTED_IN_USERS">Newsletter Opt-In Users</option>
                  <option value="CUSTOMERS_WITH_ORDERS">Customers With Past Orders</option>
                </select>
              </AdminField>
            </div>

            <AdminField label="Notification Title" required error={vm.errors.title}>
              <input
                type="text"
                required
                value={vm.title}
                onChange={(e) => {
                  vm.setTitle(e.target.value);
                  vm.setErrors((p) => ({ ...p, title: '' }));
                }}
                placeholder="Example: Weekend Reading Treat! 15% Off Board Books"
                className={`w-full h-10 px-3.5 bg-white border rounded-md text-[#4A2A1C] focus:outline-none ${
                  vm.errors.title ? 'border-[#C0392B]' : 'border-[#E6D2C0] focus:border-[#B05A26]'
                }`}
              />
            </AdminField>

            <AdminField label="Notification Message" required error={vm.errors.body}>
              <textarea
                rows={4}
                required
                value={vm.body}
                onChange={(e) => {
                  vm.setBody(e.target.value);
                  vm.setErrors((p) => ({ ...p, body: '' }));
                }}
                placeholder="Write a concise, warm update for parents visiting BabyShalls..."
                className={`w-full p-3 bg-white border rounded-md text-[#4A2A1C] focus:outline-none ${
                  vm.errors.body ? 'border-[#C0392B]' : 'border-[#E6D2C0] focus:border-[#B05A26]'
                }`}
              />
            </AdminField>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <AdminField label="Promo Code (Optional)">
                <SlugInput uppercase value={vm.code} onChange={vm.setCode} placeholder="BABYNEW" />
              </AdminField>
              <AdminField label="CTA Button Label">
                <input
                  type="text"
                  value={vm.ctaLabel}
                  onChange={(e) => vm.setCtaLabel(e.target.value)}
                  placeholder="Shop Now"
                  className="w-full h-10 px-3 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
                />
              </AdminField>
              <AdminField label="Destination Link">
                <select
                  value={vm.ctaPreset}
                  onChange={(e) => vm.setCtaPreset(e.target.value)}
                  className="w-full h-10 px-3 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
                >
                  {CTA_PRESETS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </AdminField>
            </div>

            {vm.ctaPreset === 'CUSTOM' && (
              <AdminField label="Custom Destination Path or URL" error={vm.errors.ctaUrl}>
                <input
                  type="text"
                  value={vm.customCtaUrl}
                  onChange={(e) => vm.setCustomCtaUrl(e.target.value)}
                  placeholder="/shop?category=Books"
                  className="w-full h-10 px-3.5 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
                />
              </AdminField>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <AdminField label="Delivery Timing">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => vm.setDeliveryMode('now')}
                    className={`flex-1 h-10 rounded-md border font-semibold cursor-pointer ${
                      vm.deliveryMode === 'now'
                        ? 'bg-[#FBE6D8] border-[#B05A26] text-[#B05A26]'
                        : 'bg-white border-[#E6D2C0] text-[#7A5644]'
                    }`}
                  >
                    Send Immediately
                  </button>
                  <button
                    type="button"
                    onClick={() => vm.setDeliveryMode('schedule')}
                    className={`flex-1 h-10 rounded-md border font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      vm.deliveryMode === 'schedule'
                        ? 'bg-[#FBE6D8] border-[#B05A26] text-[#B05A26]'
                        : 'bg-white border-[#E6D2C0] text-[#7A5644]'
                    }`}
                  >
                    <CalendarClock className="w-3.5 h-3.5" />
                    <span>Schedule</span>
                  </button>
                </div>
              </AdminField>
              {vm.deliveryMode === 'schedule' && (
                <AdminField label="Publish Date & Time" required error={vm.errors.scheduledAt}>
                  <input
                    type="datetime-local"
                    value={vm.scheduledAt}
                    onChange={(e) => {
                      vm.setScheduledAt(e.target.value);
                      vm.setErrors((p) => ({ ...p, scheduledAt: '' }));
                    }}
                    className="w-full h-10 px-3 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
                  />
                </AdminField>
              )}
            </div>
          </div>
        ) : (
          <BroadcastCardPreview
            category={vm.category}
            title={vm.title}
            body={vm.body}
            highlightCode={vm.code}
            ctaLabel={vm.ctaLabel}
            ctaUrl={vm.effectiveCtaUrl}
            audienceLabel={AUDIENCE_LABELS[vm.audience]}
          />
        )}

        <div className="flex justify-end gap-2 pt-3 border-t border-[#F2E4D6]">
          <button
            type="button"
            onClick={vm.resetAndClose}
            className="h-10 px-4 rounded-md border border-[#E6D2C0] font-semibold text-[#7A5644] hover:text-[#4A2A1C] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={vm.isPending}
            className="h-10 px-5 rounded-md bg-[#B05A26] hover:bg-[#8E431A] disabled:opacity-60 text-white font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>
              {vm.isPending
                ? 'Publishing...'
                : vm.deliveryMode === 'schedule'
                  ? 'Schedule Notification'
                  : 'Publish Notification'}
            </span>
          </button>
        </div>
      </form>
    </AdminModal>
  );
}
