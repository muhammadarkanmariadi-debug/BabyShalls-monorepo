'use client';

import React, { useState } from 'react';
import { Eye, Pencil, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import { extractApiError, extractApiFieldErrors } from '@/lib/axios';
import { useSendAdminBroadcast } from '@/hooks/useAdminBroadcasts';
import { AdminModal } from '@/components/admin/AdminModal';
import { RichTextEditor } from '@/components/admin/RichTextEditor';
import { AdminField } from '@/components/admin/ui/AdminField';
import { SlugInput } from '@/components/admin/ui/SlugInput';
import { BroadcastEmailPreview } from './BroadcastEmailPreview';

interface BroadcastComposerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function BroadcastComposerModal({ isOpen, onClose }: BroadcastComposerModalProps) {
  const [composeMode, setComposeMode] = useState<'edit' | 'preview'>('edit');
  const [bcType, setBcType] = useState<'PROMO' | 'EVENT' | 'CUSTOM'>('PROMO');
  const [bcSubject, setBcSubject] = useState('');
  const [bcHeadline, setBcHeadline] = useState('');
  const [bcMessageHtml, setBcMessageHtml] = useState('');
  const [bcCode, setBcCode] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const sendMutation = useSendAdminBroadcast();

  const resetAndClose = () => {
    setComposeMode('edit');
    setBcType('PROMO');
    setBcSubject('');
    setBcHeadline('');
    setBcMessageHtml('');
    setBcCode('');
    setErrors({});
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    const strippedText = bcMessageHtml.replace(/<[^>]+>/g, '').trim();

    if (bcSubject.trim().length < 3) {
      nextErrors.subject = 'Email subject must be at least 3 characters.';
    }
    if (bcHeadline.trim().length < 3) {
      nextErrors.headline = 'Main email headline must be at least 3 characters.';
    }
    if (strippedText.length < 5) {
      nextErrors.messageBody = 'Broadcast message body must be at least 5 characters.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.error(Object.values(nextErrors)[0]);
      return;
    }

    setErrors({});
    try {
      const res = await sendMutation.mutateAsync({
        type: bcType,
        subject: bcSubject.trim(),
        badgeText:
          bcType === 'PROMO'
            ? 'LATEST PROMO'
            : bcType === 'EVENT'
              ? 'EVENTS & WORKSHOPS'
              : 'BABYSHALLS NEWS',
        headline: bcHeadline.trim(),
        messageBody: bcMessageHtml,
        highlightCode: bcCode.trim() || null,
      });
      toast.success(res.message || 'Email broadcast sent successfully.');
      resetAndClose();
    } catch (err) {
      const apiFields = extractApiFieldErrors(err);
      if (Object.keys(apiFields).length > 0) setErrors(apiFields);
      toast.error(extractApiError(err, 'Failed to send email broadcast.'));
    }
  };

  return (
    <AdminModal
      isOpen={isOpen}
      onClose={resetAndClose}
      title="Compose Broadcast Email"
      subtitle="Use the Rich-Text Editor to format text, bullet lists, and preview the email before sending."
      size="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="inline-flex items-center gap-1 p-1 rounded-md bg-[#FFFBF5] border border-[#E6D2C0]">
          <button
            type="button"
            onClick={() => setComposeMode('edit')}
            className={`h-8 px-3 rounded-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              composeMode === 'edit' ? 'bg-[#B05A26] text-white' : 'text-[#7A5644] hover:text-[#4A2A1C]'
            }`}
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Compose</span>
          </button>
          <button
            type="button"
            onClick={() => setComposeMode('preview')}
            className={`h-8 px-3 rounded-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              composeMode === 'preview' ? 'bg-[#B05A26] text-white' : 'text-[#7A5644] hover:text-[#4A2A1C]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Email Preview</span>
          </button>
        </div>

        {composeMode === 'edit' ? (
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <AdminField label="Broadcast Category">
                <select
                  value={bcType}
                  onChange={(e) => setBcType(e.target.value as 'PROMO' | 'EVENT' | 'CUSTOM')}
                  className="w-full h-10 px-3 bg-white border border-[#E6D2C0] rounded-md text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
                >
                  <option value="PROMO">Promo / Discount</option>
                  <option value="EVENT">Event / Workshop Invitation</option>
                  <option value="CUSTOM">General Announcement</option>
                </select>
              </AdminField>

              <AdminField label="Highlight Coupon Code (Optional)">
                <SlugInput uppercase value={bcCode} onChange={setBcCode} placeholder="BABYNEW" />
              </AdminField>
            </div>

            <AdminField label="Email Subject" required error={errors.subject}>
              <input
                type="text"
                required
                value={bcSubject}
                onChange={(e) => {
                  setBcSubject(e.target.value);
                  setErrors((p) => ({ ...p, subject: '' }));
                }}
                placeholder="Example: Exciting Weekend! 15% Off Selected Board Books"
                className={`w-full h-10 px-3.5 bg-white border rounded-md text-[#4A2A1C] focus:outline-none ${
                  errors.subject ? 'border-[#C0392B]' : 'border-[#E6D2C0] focus:border-[#B05A26]'
                }`}
              />
            </AdminField>

            <AdminField label="Main Email Headline" required error={errors.headline}>
              <input
                type="text"
                required
                value={bcHeadline}
                onChange={(e) => {
                  setBcHeadline(e.target.value);
                  setErrors((p) => ({ ...p, headline: '' }));
                }}
                placeholder="Example: New Board Book Collection Has Arrived in Malang!"
                className={`w-full h-10 px-3.5 bg-white border rounded-md text-[#4A2A1C] focus:outline-none ${
                  errors.headline ? 'border-[#C0392B]' : 'border-[#E6D2C0] focus:border-[#B05A26]'
                }`}
              />
            </AdminField>

            <AdminField label="Message Body (Rich-Text Editor)" required error={errors.messageBody}>
              <RichTextEditor
                value={bcMessageHtml}
                onChange={(html) => {
                  setBcMessageHtml(html);
                  setErrors((p) => ({ ...p, messageBody: '' }));
                }}
              />
            </AdminField>
          </div>
        ) : (
          <BroadcastEmailPreview
            type={bcType}
            headline={bcHeadline}
            messageHtml={bcMessageHtml}
            highlightCode={bcCode}
          />
        )}

        <div className="flex justify-end gap-2 pt-3 border-t border-[#F2E4D6]">
          <button
            type="button"
            onClick={resetAndClose}
            className="h-10 px-4 rounded-md border border-[#E6D2C0] font-semibold text-[#7A5644] hover:text-[#4A2A1C] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={sendMutation.isPending}
            className="h-10 px-5 rounded-md bg-[#B05A26] hover:bg-[#8E431A] disabled:opacity-60 text-white font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{sendMutation.isPending ? 'Sending...' : 'Send Broadcast'}</span>
          </button>
        </div>
      </form>
    </AdminModal>
  );
}

