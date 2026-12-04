'use client';

import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { useCreateShortlink } from '@/hooks/useAdminShortlinks';
import { extractApiError, extractApiFieldErrors } from '@/lib/axios';
import { AdminField } from '@/components/admin/ui/AdminField';
import { SlugInput } from '@/components/admin/ui/SlugInput';

export function isValidShortlinkDestination(raw: string): boolean {
  const clean = raw.trim();
  if (!clean) return false;
  if (clean.startsWith('/')) {
    return !clean.startsWith('//') && !/[\r\n]/.test(clean);
  }
  try {
    const parsed = new URL(clean);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function ShortlinkGeneratorCard({ origin }: { origin: string }) {
  const createMutation = useCreateShortlink();
  const [targetUrl, setTargetUrl] = useState('');
  const [customCode, setCustomCode] = useState('');
  const [title, setTitle] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const applyPreset = (presetTitle: string, url: string, code: string) => {
    setTitle(presetTitle);
    setTargetUrl(url);
    setCustomCode(code);
    setErrors({});
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = targetUrl.trim();
    const cleanCode = customCode.trim();
    const nextErrors: Record<string, string> = {};

    if (!isValidShortlinkDestination(cleanUrl)) {
      nextErrors.targetUrl = 'Enter a valid https://, http://, or internal / path.';
    }
    if (cleanCode && !/^[A-Za-z0-9_-]{2,60}$/.test(cleanCode)) {
      nextErrors.code = 'Slug must be 2–60 characters (letters, numbers, -, _).';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.error(Object.values(nextErrors)[0]);
      return;
    }

    setErrors({});
    try {
      const created = await createMutation.mutateAsync({
        targetUrl: cleanUrl,
        code: cleanCode || undefined,
        title: title.trim() || undefined,
      });
      toast.success(`Shortlink /babyshalls/${created.code} created successfully!`);
      setTargetUrl('');
      setCustomCode('');
      setTitle('');
    } catch (err) {
      const apiFields = extractApiFieldErrors(err);
      if (Object.keys(apiFields).length > 0) setErrors(apiFields);
      toast.error(extractApiError(err, 'Failed to create shortlink.'));
    }
  };

  return (
    <form
      onSubmit={(e) => void handleCreate(e)}
      className="bg-white border border-[#F2E4D6] rounded-md p-5 sm:p-6 space-y-4 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-heading text-base font-bold text-[#4A2A1C]">
            Universal Shortlink &amp; QR Generator
          </h2>
          <p className="text-xs text-[#7A5644]">
            Transform catalog links, promos, WhatsApp, or forms into{' '}
            <code>/babyshalls/slug-name</code> shortlinks &amp; printable QR codes.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              applyPreset(
                'Cashier Desk QR BabyShalls Citraland',
                `${origin}/shop?source=store_qr`,
                'cashier'
              )
            }
            className="px-2.5 py-1 text-[11px] font-bold bg-[#FFF1C7] border border-[#F7C94B] text-[#8A5A00] rounded-md hover:bg-[#F9E0C8] cursor-pointer"
          >
            Preset Cashier
          </button>
          <button
            type="button"
            onClick={() =>
              applyPreset(
                'Preloved Curated UV Sterilized Shelf',
                `${origin}/shop?category=Preloved`,
                'preloved'
              )
            }
            className="px-2.5 py-1 text-[11px] font-bold bg-[#FDE3E8] border border-[#FBA6B2] text-[#B83246] rounded-md hover:bg-[#FBE6D8] cursor-pointer"
          >
            Preset Preloved
          </button>
          <button
            type="button"
            onClick={() =>
              applyPreset('Sensory Play Workshop Area', `${origin}/events`, 'workshop')
            }
            className="px-2.5 py-1 text-[11px] font-bold bg-[#F3E6F2] border border-[#BA7EB8] text-[#7E4A84] rounded-md hover:bg-[#FBE6D8] cursor-pointer"
          >
            Preset Workshop
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs items-start">
        <div className="md:col-span-5">
          <AdminField label="Destination URL" required error={errors.targetUrl}>
            <input
              type="text"
              required
              value={targetUrl}
              onChange={(e) => {
                setTargetUrl(e.target.value);
                setErrors((p) => ({ ...p, targetUrl: '' }));
              }}
              placeholder="https://... or /shop?category=Books"
              className={`w-full h-10 px-3 rounded-md border bg-white text-[#4A2A1C] focus:outline-none ${errors.targetUrl ? 'border-[#C0392B]' : 'border-[#E6D2C0] focus:border-[#B05A26]'
                }`}
            />
          </AdminField>
        </div>

        <div className="md:col-span-3">
          <AdminField
            label="Custom Slug (Optional)"
            error={errors.code}
            hint="Leave blank to auto-generate."
          >
            <SlugInput
              prefix="/babyshalls/"
              value={customCode}
              onChange={(val) => {
                setCustomCode(val);
                setErrors((p) => ({ ...p, code: '' }));
              }}
              placeholder="promo-may"
              error={errors.code}
            />
          </AdminField>
        </div>

        <div className="md:col-span-2">
          <AdminField label="Label / Title">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Store Cashier QR"
              className="w-full h-10 px-3 rounded-md border border-[#E6D2C0] bg-white text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
            />
          </AdminField>
        </div>

        <div className="md:col-span-2 md:pt-6">
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="w-full h-10 px-4 rounded-md bg-[#B05A26] hover:bg-[#8E431A] text-white font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 transition-colors shadow-2xs"
          >
            <Plus className="w-4 h-4" />
            <span>{createMutation.isPending ? 'Creating...' : 'Create'}</span>
          </button>
        </div>
      </div>
    </form>
  );
}

