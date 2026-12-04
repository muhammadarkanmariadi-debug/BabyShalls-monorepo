'use client';

import { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import {
  type AdminEventDto,
  type AdminEventPayload,
  type EventAgendaItem,
  useCreateAdminEvent,
  useUpdateAdminEvent,
} from '@/hooks/useAdminEvents';
import { extractApiError, extractApiFieldErrors } from '@/lib/axios';
import { stripHtmlTags } from '@/lib/rich-text';
import { type EventEditorFormState, buildInitialEventState } from './constants';

export function useEventEditorForm(editingEvent?: AdminEventDto | null) {
  const router = useRouter();
  const createMutation = useCreateAdminEvent();
  const updateMutation = useUpdateAdminEvent();

  const initial = useMemo(() => buildInitialEventState(editingEvent), [editingEvent]);
  const [form, setForm] = useState<EventEditorFormState>(initial);
  const [activeSection, setActiveSection] = useState('ev-basic');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const setField = useCallback(
    <K extends keyof EventEditorFormState>(key: K, value: EventEditorFormState[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const clearFieldError = useCallback((field: string) => {
    setErrors((prev) => ({ ...prev, [field]: '' }));
  }, []);

  const plainDescLength = stripHtmlTags(form.description).length;

  const readinessChecklist = useMemo(() => {
    const items = [
      { key: 'banner', label: 'Banner image selected', done: form.bannerImages.length > 0 },
      { key: 'title', label: 'Event title (3+ chars)', done: form.title.trim().length >= 3 },
      { key: 'description', label: 'Workshop details written', done: plainDescLength >= 20 },
      {
        key: 'schedule',
        label: 'Date & time set',
        done: Boolean(form.eventDate && form.timeString.trim()),
      },
      { key: 'location', label: 'Venue location set', done: form.location.trim().length >= 2 },
      { key: 'quota', label: 'Participant quota >= 1', done: Number(form.quota) >= 1 },
    ];
    return {
      items,
      score: Math.round((items.filter((it) => it.done).length / items.length) * 100),
    };
  }, [
    form.bannerImages.length,
    form.title,
    plainDescLength,
    form.eventDate,
    form.timeString,
    form.location,
    form.quota,
  ]);

  const addAgendaRow = useCallback(() => {
    setForm((prev) => ({ ...prev, agenda: [...prev.agenda, { time: '', activity: '' }] }));
  }, []);

  const updateAgendaRow = useCallback((idx: number, patch: Partial<EventAgendaItem>) => {
    setForm((prev) => ({
      ...prev,
      agenda: prev.agenda.map((a, i) => (i === idx ? { ...a, ...patch } : a)),
    }));
  }, []);

  const removeAgendaRow = useCallback((idx: number) => {
    setForm((prev) => ({
      ...prev,
      agenda: prev.agenda.filter((_, i) => i !== idx),
    }));
  }, []);

  const scrollToSection = useCallback((id: string) => {
    setActiveSection(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const submitEvent = async (asDraft: boolean) => {
    const nextErrors: Record<string, string> = {};
    const numericQuota = Number(form.quota);
    const numericPrice = Number(form.price || 0);

    if (form.title.trim().length < 3) {
      nextErrors.title = 'Event title must be at least 3 characters.';
    }
    if (!form.eventDate) {
      nextErrors.eventDate = 'Event date is required.';
    }
    if (form.timeString.trim().length < 2) {
      nextErrors.timeString = 'Event time window is required.';
    }
    if (form.location.trim().length < 2) {
      nextErrors.location = 'Location is required.';
    }
    if (!Number.isFinite(numericQuota) || numericQuota < 1) {
      nextErrors.quota = 'Quota must be at least 1 seat.';
    }
    if (plainDescLength > 3000) {
      nextErrors.description = 'Description cannot exceed 3,000 characters.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.error(Object.values(nextErrors)[0]);
      return;
    }

    setErrors({});
    const cleanDescription =
      plainDescLength > 0
        ? form.description.trim()
        : `<p>${form.title.trim()} at BabyShalls Boutique Malang.</p>`;

    const payload: AdminEventPayload = {
      title: form.title.trim(),
      category: form.category,
      speaker: form.speaker.trim() || null,
      ageRecommendation: form.ageRecommendation.trim() || null,
      description: cleanDescription,
      bannerImage: form.bannerImages[0] || '/images/event-craft.jpg',
      eventDate: new Date(`${form.eventDate}T09:00:00`).toISOString(),
      timeString: form.timeString.trim(),
      location: form.location.trim(),
      price: Math.max(0, Number.isFinite(numericPrice) ? numericPrice : 0),
      quota: Math.max(1, Math.floor(numericQuota)),
      agenda: form.agenda.filter((a) => a.time.trim() && a.activity.trim()),
      isDraft: asDraft,
      isActive: !asDraft,
      broadcastEmail: !asDraft && form.broadcastEmail,
    };

    try {
      if (editingEvent) {
        await updateMutation.mutateAsync({ id: editingEvent.id, data: payload });
        toast.success(`Event "${payload.title}" updated.`);
      } else {
        await createMutation.mutateAsync(payload);
        toast.success(asDraft ? 'Event saved as draft.' : 'Event published successfully!');
      }
      router.push('/admin?tab=workshops');
    } catch (err) {
      const apiFields = extractApiFieldErrors(err);
      if (Object.keys(apiFields).length > 0) setErrors(apiFields);
      toast.error(extractApiError(err, 'Failed to save event.'));
    }
  };

  return {
    form,
    setField,
    clearFieldError,
    errors,
    activeSection,
    readinessChecklist,
    isSaving: createMutation.isPending || updateMutation.isPending,
    addAgendaRow,
    updateAgendaRow,
    removeAgendaRow,
    scrollToSection,
    submitEvent,
  };
}

