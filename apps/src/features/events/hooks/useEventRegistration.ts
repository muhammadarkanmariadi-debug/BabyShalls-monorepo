'use client';

import { useRef, useState, useSyncExternalStore } from 'react';
import type React from 'react';
import { useRouter } from 'next/navigation';
import { useAccountProfile } from '@/hooks/useAccount';
import { usePublicEvent, useRegisterEvent } from '@/hooks/useEvents';
import { hasCustomerToken } from '@/lib/auth-storage';
import { generateIdempotencyKey } from '@/lib/idempotency';
import { launchPayment } from '@/lib/payment-launcher';
import { formatIDR } from '@/lib/utils';

export interface ChildData {
  id: number;
  name: string;
  age: string;
}

const emptySubscribe = () => () => {};

function buildInitialChildren(qtyRaw: string | null): ChildData[] {
  const parsedQty = Number(qtyRaw);
  const count = Number.isFinite(parsedQty) ? Math.min(4, Math.max(1, Math.floor(parsedQty))) : 1;
  return Array.from({ length: count }, (_, idx) => ({
    id: idx + 1,
    name: '',
    age: '4 years old',
  }));
}

export function useEventRegistration(rawId: string, qtyParam: string | null) {
  const router = useRouter();
  const hasUserToken = useSyncExternalStore(
    emptySubscribe,
    () => hasCustomerToken(),
    () => false
  );

  const { data: accountProfile } = useAccountProfile(hasUserToken);
  const { data: dbEvent, isLoading: isEventLoading } = usePublicEvent(rawId);
  const registerEventMutation = useRegisterEvent();

  const parsedDate = dbEvent ? new Date(dbEvent.eventDate) : null;
  const formattedDate =
    dbEvent && parsedDate && !Number.isNaN(parsedDate.getTime())
      ? parsedDate.toLocaleDateString('en-US', {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : dbEvent?.eventDate || '';

  const eventPrice = Number(dbEvent?.price || 0);
  const eventData = {
    id: dbEvent?.id || rawId,
    slugOrId: dbEvent?.slug || dbEvent?.id || rawId,
    title: dbEvent?.title || '',
    date: formattedDate,
    time: dbEvent?.timeString || '',
    location: dbEvent?.location || 'BabyShalls Boutique Malang',
    price: eventPrice,
    priceLabel: eventPrice === 0 ? 'FREE' : formatIDR(eventPrice),
    isFree: eventPrice === 0,
    quotaTotal: Math.max(Number(dbEvent?.quota ?? 0), 20),
    seatsLeft: Number(dbEvent?.quota ?? 0),
  };

  const isFree = eventData.isFree || eventData.price === 0;

  const [parentNameDraft, setParentNameDraft] = useState<string | null>(null);
  const [phoneDraft, setPhoneDraft] = useState<string | null>(null);
  const [emailDraft, setEmailDraft] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [agreedPhotoConsent, setAgreedPhotoConsent] = useState(true);
  const [childrenList, setChildrenList] = useState<ChildData[]>(() =>
    buildInitialChildren(qtyParam)
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'confirmed' | 'pending'>('confirmed');
  const [pendingPaymentInfo, setPendingPaymentInfo] = useState<{
    gateway: string | null;
    snapToken: string | null;
    redirectUrl: string | null;
  } | null>(null);
  const [issuedTicketId, setIssuedTicketId] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const eventIdemKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);

  const parentName =
    parentNameDraft !== null
      ? parentNameDraft
      : accountProfile?.parentName || accountProfile?.name || '';
  const phone = phoneDraft !== null ? phoneDraft : accountProfile?.phone || '';
  const email = emailDraft !== null ? emailDraft : accountProfile?.email || '';
  const totalPrice = childrenList.length * eventData.price;

  const handleAddChild = () => {
    if (childrenList.length >= 4) return;
    setChildrenList((prev) => [
      ...prev,
      { id: Date.now() + prev.length, name: '', age: '4 years old' },
    ]);
  };

  const handleRemoveChild = (id: number) => {
    if (childrenList.length <= 1) return;
    setChildrenList((prev) => prev.filter((c) => c.id !== id));
  };

  const handleUpdateChild = (id: number, field: 'name' | 'age', value: string) => {
    setChildrenList((prev) => prev.map((c) => (c.id === id ? { ...c, [field]: value } : c)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || registerEventMutation.isPending) return;

    if (!hasCustomerToken()) {
      const registerPath = qtyParam
        ? `/events/${encodeURIComponent(rawId)}/register?qty=${encodeURIComponent(qtyParam)}`
        : `/events/${encodeURIComponent(rawId)}/register`;
      router.push(`/login?redirect=${encodeURIComponent(registerPath)}`);
      return;
    }

    const normalizedPhone = phone.trim().replace(/[\s()-]/g, '');
    if (!/^(?:\+62|62|0)8[0-9]{7,13}$/.test(normalizedPhone)) {
      setErrorMessage(
        'Invalid WhatsApp number format. Please enter a valid number starting with 08 or +62 (e.g. 081234567890).'
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setIsSubmitting(true);

    const payload = {
      eventId: eventData.id,
      participantName: parentName.trim(),
      childName:
        childrenList
          .map((c) => c.name.trim())
          .filter(Boolean)
          .join(', ') || 'Child Participant',
      childAge: childrenList.map((c) => c.age).join(', '),
      whatsappNumber: normalizedPhone,
      ticketQuantity: childrenList.length,
      unitPrice: eventData.price,
    };

    const fingerprint = JSON.stringify(payload);
    if (!eventIdemKeyRef.current || eventIdemKeyRef.current.fingerprint !== fingerprint) {
      eventIdemKeyRef.current = { fingerprint, key: generateIdempotencyKey('evt') };
    }

    let ticketId = `EVT-${Math.floor(1000 + Math.random() * 9000)}`;
    let paymentGateway: string | null = null;
    let snapToken: string | null = null;
    let redirectUrl: string | null = null;

    try {
      setErrorMessage('');
      const result = await registerEventMutation.mutateAsync({
        ...payload,
        idempotencyKey: eventIdemKeyRef.current.key,
      });
      ticketId = result.ticketCode || ticketId;
      paymentGateway = result.paymentGateway || null;
      snapToken = result.snapToken || null;
      redirectUrl = result.redirectUrl || null;
      eventIdemKeyRef.current = null;
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } }; message?: string };
      setErrorMessage(
        apiErr?.response?.data?.error || apiErr?.message || 'Failed to register for workshop.'
      );
      setIsSubmitting(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const completeRegistration = (nextPaymentStatus: 'confirmed' | 'pending') => {
      setIssuedTicketId(ticketId);
      setPaymentStatus(nextPaymentStatus);
      const newTicket = {
        ticketId,
        eventId: eventData.id,
        eventTitle: eventData.title,
        eventDate: eventData.date,
        eventTime: eventData.time,
        location: eventData.location,
        parentName,
        phone: normalizedPhone,
        email,
        children: childrenList,
        totalPaid: totalPrice,
        isFree,
        registeredAt: new Date().toISOString(),
      };
      if (typeof window !== 'undefined') {
        try {
          const existing = JSON.parse(
            localStorage.getItem('babyshalls_event_tickets') || '[]'
          ) as unknown[];
          existing.unshift(newTicket);
          localStorage.setItem('babyshalls_event_tickets', JSON.stringify(existing));
        } catch {
          // ignore storage quota errors
        }
      }
      setIsSubmitting(false);
      setIsSuccess(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    if (!isFree && (snapToken || redirectUrl)) {
      setPendingPaymentInfo({ gateway: paymentGateway, snapToken, redirectUrl });
      const payMode = launchPayment({
        gateway: paymentGateway,
        snapToken,
        redirectUrl,
        callbacks: {
          onSuccess: () => completeRegistration('confirmed'),
          onPending: () => completeRegistration('pending'),
          onError: () => {
            setErrorMessage('Payment was unsuccessful. Please try again.');
            setIsSubmitting(false);
          },
          onClose: () => completeRegistration('pending'),
        },
      });
      if (payMode === 'redirect' && paymentGateway === 'ipaymu') {
        return;
      }
      if (payMode === 'dev' || payMode === 'redirect' || payMode === 'unavailable') {
        completeRegistration('pending');
      }
    } else {
      completeRegistration(isFree ? 'confirmed' : 'pending');
    }
  };

  const handleRetryPayment = () => {
    if (!pendingPaymentInfo) return;
    launchPayment({
      gateway: pendingPaymentInfo.gateway,
      snapToken: pendingPaymentInfo.snapToken,
      redirectUrl: pendingPaymentInfo.redirectUrl,
      callbacks: {
        onSuccess: () => setPaymentStatus('confirmed'),
        onPending: () => setPaymentStatus('pending'),
      },
    });
  };

  const canRetryPayment = Boolean(
    pendingPaymentInfo &&
      ((pendingPaymentInfo.snapToken &&
        !pendingPaymentInfo.snapToken.startsWith('snap-dev-') &&
        !pendingPaymentInfo.snapToken.startsWith('snap-evt-dev-') &&
        !pendingPaymentInfo.snapToken.startsWith('ipaymu-dev-')) ||
        (pendingPaymentInfo.redirectUrl && !pendingPaymentInfo.redirectUrl.includes('/vtweb/dev-')))
  );

  return {
    dbEvent,
    isEventLoading,
    eventData,
    isFree,
    parentName,
    setParentNameDraft,
    phone,
    setPhoneDraft,
    email,
    setEmailDraft,
    notes,
    setNotes,
    agreedPhotoConsent,
    setAgreedPhotoConsent,
    childrenList,
    totalPrice,
    isSubmitting: isSubmitting || registerEventMutation.isPending,
    isSuccess,
    paymentStatus,
    canRetryPayment,
    handleRetryPayment,
    issuedTicketId,
    errorMessage,
    setErrorMessage,
    handleAddChild,
    handleRemoveChild,
    handleUpdateChild,
    handleSubmit,
  };
}

