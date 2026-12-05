'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import {
  type AdminBroadcastAudience,
  type AdminBroadcastCategory,
  useSendAdminBroadcast,
} from '@/hooks/useAdminBroadcasts';
import { extractApiError, extractApiFieldErrors } from '@/lib/axios';

export const AUDIENCE_LABELS: Record<AdminBroadcastAudience, string> = {
  ALL_USERS: 'All Registered Customers',
  OPTED_IN_USERS: 'Newsletter Opt-In Users',
  CUSTOMERS_WITH_ORDERS: 'Customers With Past Orders',
};

export const CTA_PRESETS = [
  { label: 'Shop Catalog (/shop)', value: '/shop' },
  { label: 'Events & Workshops (/events)', value: '/events' },
  { label: 'Book Request (/request-a-book)', value: '/request-a-book' },
  { label: 'My Orders (/account?tab=orders)', value: '/account?tab=orders' },
  { label: 'Custom Path / URL', value: 'CUSTOM' },
];

export function useBroadcastComposer(onClose: () => void) {
  const [composeMode, setComposeMode] = useState<'edit' | 'preview'>('edit');
  const [category, setCategory] = useState<AdminBroadcastCategory>('PROMO');
  const [audience, setAudience] = useState<AdminBroadcastAudience>('ALL_USERS');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [code, setCode] = useState('');
  const [ctaLabel, setCtaLabel] = useState('Explore BabyShalls');
  const [ctaPreset, setCtaPreset] = useState('/shop');
  const [customCtaUrl, setCustomCtaUrl] = useState('/shop');
  const [deliveryMode, setDeliveryMode] = useState<'now' | 'schedule'>('now');
  const [scheduledAt, setScheduledAt] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const sendMutation = useSendAdminBroadcast();

  const effectiveCtaUrl = ctaPreset === 'CUSTOM' ? customCtaUrl.trim() : ctaPreset;

  const resetAndClose = () => {
    setComposeMode('edit');
    setCategory('PROMO');
    setAudience('ALL_USERS');
    setTitle('');
    setBody('');
    setCode('');
    setCtaLabel('Explore BabyShalls');
    setCtaPreset('/shop');
    setCustomCtaUrl('/shop');
    setDeliveryMode('now');
    setScheduledAt('');
    setErrors({});
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (title.trim().length < 3) nextErrors.title = 'Notification title must be at least 3 characters.';
    if (body.trim().length < 5) nextErrors.body = 'Notification message must be at least 5 characters.';
    if (deliveryMode === 'schedule' && !scheduledAt) {
      nextErrors.scheduledAt = 'Please select a schedule date and time.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.error(Object.values(nextErrors)[0]);
      return;
    }

    setErrors({});
    try {
      const res = await sendMutation.mutateAsync({
        category,
        audience,
        title: title.trim(),
        body: body.trim(),
        highlightCode: code.trim() || null,
        ctaLabel: ctaLabel.trim() || 'Explore BabyShalls',
        ctaUrl: effectiveCtaUrl || '/shop',
        scheduledAt:
          deliveryMode === 'schedule' && scheduledAt ? new Date(scheduledAt).toISOString() : null,
      });
      toast.success(res.message || 'Broadcast notification published.');
      resetAndClose();
    } catch (err) {
      const apiFields = extractApiFieldErrors(err);
      if (Object.keys(apiFields).length > 0) setErrors(apiFields);
      toast.error(extractApiError(err, 'Failed to publish notification.'));
    }
  };

  return {
    composeMode,
    setComposeMode,
    category,
    setCategory,
    audience,
    setAudience,
    title,
    setTitle,
    body,
    setBody,
    code,
    setCode,
    ctaLabel,
    setCtaLabel,
    ctaPreset,
    setCtaPreset,
    customCtaUrl,
    setCustomCtaUrl,
    deliveryMode,
    setDeliveryMode,
    scheduledAt,
    setScheduledAt,
    errors,
    setErrors,
    effectiveCtaUrl,
    isPending: sendMutation.isPending,
    resetAndClose,
    handleSubmit,
  };
}

