'use client';

import React, { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { AdminBookRequest, useUpdateBookRequest } from '@/hooks/useAdminDashboard';
import { extractApiError, extractApiFieldErrors } from '@/lib/axios';
import { AdminDrawer } from '@/components/admin/ui/AdminDrawer';
import { AdminField } from '@/components/admin/ui/AdminField';
import { normalizeWhatsAppNumber } from '@/components/admin/ui/PhoneInput';
import { useAdminI18n } from '@/features/admin/i18n/AdminPreferencesContext';

export const BOOK_REQUEST_STATUS_OPTIONS: { label: string; value: AdminBookRequest['status'] }[] = [
  { label: 'PENDING', value: 'PENDING' },
  { label: 'QUOTED', value: 'QUOTED' },
  { label: 'ORDERED', value: 'ORDERED' },
  { label: 'COMPLETED', value: 'COMPLETED' },
];

interface BookRequestReviewDrawerProps {
  request: AdminBookRequest | null;
  onClose: () => void;
}

function BookRequestReviewForm({
  request,
  onClose,
}: {
  request: AdminBookRequest;
  onClose: () => void;
}) {
  const { t } = useAdminI18n();
  const [draftStatus, setDraftStatus] = useState<AdminBookRequest['status']>(request.status);
  const [draftNotes, setDraftNotes] = useState(request.adminNotes || '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const updateMutation = useUpdateBookRequest();

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (draftNotes.trim().length > 2000) {
      setErrors({ adminNotes: 'Staff quotation notes cannot exceed 2,000 characters.' });
      return;
    }

    try {
      await updateMutation.mutateAsync({
        id: request.id,
        status: draftStatus,
        adminNotes: draftNotes.trim() || null,
      });
      toast.success(t('requests.toast.updated'));
      onClose();
    } catch (err) {
      const apiFields = extractApiFieldErrors(err);
      if (Object.keys(apiFields).length > 0) setErrors(apiFields);
      toast.error(extractApiError(err, t('requests.toast.updateFailed')));
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-4 text-xs">
      {request.notes && (
        <div className="p-3 rounded-md bg-[#FFFBF5] border border-[#E6D2C0]">
          <div className="font-bold text-[#4A2A1C] mb-1">Customer Notes</div>
          <p className="text-[#7A5644]">{request.notes}</p>
        </div>
      )}
      {request.referenceImageUrl && (
        <div>
          <div className="font-bold text-[#4A2A1C] mb-1">Reference Image</div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={request.referenceImageUrl}
            alt={request.title}
            className="w-32 h-32 object-cover rounded-md border border-[#E6D2C0]"
          />
        </div>
      )}

      <AdminField label="Request Status" required error={errors.status}>
        <select
          value={draftStatus}
          onChange={(e) => setDraftStatus(e.target.value as AdminBookRequest['status'])}
          className="w-full h-10 px-3 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
        >
          {BOOK_REQUEST_STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </AdminField>

      <AdminField label="Quotation Notes / Pre-order Estimation" error={errors.adminNotes}>
        <textarea
          rows={3}
          value={draftNotes}
          onChange={(e) => {
            setDraftNotes(e.target.value);
            setErrors((p) => ({ ...p, adminNotes: '' }));
          }}
          placeholder="Example: Estimated price Rp 245.000, 14 business days PO..."
          className="w-full p-3 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
        />
      </AdminField>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#F2E4D6]">
        <a
          href={`https://wa.me/${normalizeWhatsAppNumber(request.whatsappNumber)}`}
          target="_blank"
          rel="noreferrer"
          className="h-10 px-4 rounded-md bg-[#DDF1E5] border border-[#82BC85] text-[#2A6E37] font-semibold inline-flex items-center gap-1.5"
        >
          <MessageCircle className="w-4 h-4" /> Reply via WhatsApp
        </a>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-md border border-[#E6D2C0] font-semibold text-[#7A5644] hover:text-[#4A2A1C] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={updateMutation.isPending}
            className="h-10 px-5 rounded-md bg-[#B05A26] hover:bg-[#8E431A] text-white font-semibold cursor-pointer disabled:opacity-60"
          >
            {updateMutation.isPending ? 'Saving...' : 'Save Update'}
          </button>
        </div>
      </div>
    </form>
  );
}

export function BookRequestReviewDrawer({ request, onClose }: BookRequestReviewDrawerProps) {
  return (
    <AdminDrawer
      isOpen={Boolean(request)}
      onClose={onClose}
      title={`Review Request: ${request?.title || ''}`}
      subtitle={`Requester: ${request?.customerName || 'Customer'} (${request?.whatsappNumber || ''})`}
      width="md"
    >
      {request && <BookRequestReviewForm key={request.id} request={request} onClose={onClose} />}
    </AdminDrawer>
  );
}

