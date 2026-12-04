'use client';

import React, { useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Download } from 'lucide-react';
import toast from 'react-hot-toast';
import { type AdminShortlink, useUpdateShortlink } from '@/hooks/useAdminShortlinks';
import { extractApiError, extractApiFieldErrors } from '@/lib/axios';
import { AdminModal } from '@/components/admin/AdminModal';
import { AdminField } from '@/components/admin/ui/AdminField';
import { SlugInput } from '@/components/admin/ui/SlugInput';
import { isValidShortlinkDestination } from './ShortlinkGeneratorCard';

export function ShortlinkEditModal({
  link,
  onClose,
}: {
  link: AdminShortlink | null;
  onClose: () => void;
}) {
  return <ShortlinkEditModalForm key={link?.id ?? 'closed'} link={link} onClose={onClose} />;
}

function ShortlinkEditModalForm({
  link,
  onClose,
}: {
  link: AdminShortlink | null;
  onClose: () => void;
}) {
  const updateMutation = useUpdateShortlink();
  const [code, setCode] = useState(link?.code || '');
  const [targetUrl, setTargetUrl] = useState(link?.targetUrl || '');
  const [title, setTitle] = useState(link?.title || '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!link) return;
    const cleanUrl = targetUrl.trim();
    const cleanCode = code.trim();
    const nextErrors: Record<string, string> = {};

    if (!/^[A-Za-z0-9_-]{2,60}$/.test(cleanCode)) {
      nextErrors.code = 'Slug must be 2–60 characters (letters, numbers, -, _).';
    }
    if (!isValidShortlinkDestination(cleanUrl)) {
      nextErrors.targetUrl = 'Enter a valid https://, http://, or internal / path.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    try {
      await updateMutation.mutateAsync({
        id: link.id,
        code: cleanCode,
        targetUrl: cleanUrl,
        title: title.trim() || null,
      });
      toast.success(`Shortlink /babyshalls/${cleanCode} updated.`);
      onClose();
    } catch (err) {
      const apiFields = extractApiFieldErrors(err);
      if (Object.keys(apiFields).length > 0) setErrors(apiFields);
      toast.error(extractApiError(err, 'Failed to update shortlink.'));
    }
  };

  return (
    <AdminModal
      isOpen={Boolean(link)}
      onClose={onClose}
      title={`Edit Shortlink /babyshalls/${link?.code || ''}`}
      size="md"
    >
      {link && (
        <form onSubmit={(e) => void handleUpdate(e)} className="space-y-4 text-xs">
          <AdminField label="Shortlink Slug" required error={errors.code}>
            <SlugInput
              prefix="/babyshalls/"
              value={code}
              onChange={(val) => {
                setCode(val);
                setErrors((p) => ({ ...p, code: '' }));
              }}
              error={errors.code}
            />
          </AdminField>

          <AdminField label="Destination URL" required error={errors.targetUrl}>
            <input
              type="text"
              required
              value={targetUrl}
              onChange={(e) => {
                setTargetUrl(e.target.value);
                setErrors((p) => ({ ...p, targetUrl: '' }));
              }}
              className={`w-full h-10 px-3 rounded-md border bg-white text-[#4A2A1C] focus:outline-none ${errors.targetUrl ? 'border-[#C0392B]' : 'border-[#E6D2C0] focus:border-[#B05A26]'
                }`}
            />
          </AdminField>

          <AdminField label="Label / Title">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-10 px-3 rounded-md border border-[#E6D2C0] bg-white text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
            />
          </AdminField>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#F2E4D6]">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-md border border-[#E6D2C0] font-semibold text-[#7A5644] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={updateMutation.isPending}
              className="h-10 px-5 rounded-md bg-[#B05A26] hover:bg-[#8E431A] text-white font-semibold cursor-pointer disabled:opacity-60"
            >
              {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      )}
    </AdminModal>
  );
}

export function ShortlinkQrModal({
  link,
  origin,
  onClose,
}: {
  link: AdminShortlink | null;
  origin: string;
  onClose: () => void;
}) {
  const qrWrapRef = useRef<HTMLDivElement>(null);

  const handleDownloadQr = () => {
    if (!link) return;
    const canvas = qrWrapRef.current?.querySelector('canvas');
    if (!canvas) return;
    const anchor = document.createElement('a');
    anchor.href = canvas.toDataURL('image/png');
    anchor.download = `qr-shortlink-${link.code}.png`;
    anchor.click();
    toast.success('QR Code downloaded (PNG).');
  };

  return (
    <AdminModal
      isOpen={Boolean(link)}
      onClose={onClose}
      title="Shortlink QR Code"
      subtitle={link ? link.title || `/babyshalls/${link.code}` : ''}
      size="md"
    >
      {link && (
        <div className="space-y-4 text-center text-xs">
          <div
            ref={qrWrapRef}
            className="inline-flex flex-col items-center p-5 rounded-md bg-[#FFFBF5] border border-[#E6D2C0]"
          >
            <QRCodeCanvas
              value={`${origin}/babyshalls/${link.code}`}
              size={200}
              bgColor="#FFFFFF"
              fgColor="#4A2A1C"
              level="H"
              includeMargin
            />
            <span className="mt-2 font-mono font-bold text-[#B05A26]">
              /babyshalls/{link.code}
            </span>
          </div>
          <p className="text-[11px] text-[#7A5644] break-all">{link.targetUrl}</p>
          <button
            type="button"
            onClick={handleDownloadQr}
            className="w-full h-10 rounded-md bg-[#2A6E37] hover:bg-[#4A2A1C] text-white font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Download className="w-4 h-4" /> Download QR Code (PNG)
          </button>
        </div>
      )}
    </AdminModal>
  );
}

