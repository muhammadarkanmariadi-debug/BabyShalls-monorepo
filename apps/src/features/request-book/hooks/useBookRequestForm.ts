'use client';

import { useEffect, useRef, useState } from 'react';
import type React from 'react';
import { useSearchParams } from 'next/navigation';
import { useCreateBookRequest } from '@/hooks/useBookRequests';
import { generateIdempotencyKey } from '@/lib/idempotency';

export function useBookRequestForm() {
  const searchParams = useSearchParams();

  const [bookTitle, setBookTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [isbn, setIsbn] = useState('');
  const [format, setFormat] = useState('Board Book');
  const [conditionPreference, setConditionPreference] = useState('Brand New Only');
  const [notes, setNotes] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [uploadedCover, setUploadedCover] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [requestRef, setRequestRef] = useState('');

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const titleParam = searchParams.get('title');
      const authorParam = searchParams.get('author');
      if (titleParam) setBookTitle(titleParam);
      if (authorParam) setAuthor(authorParam);
    });
    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  const createBookRequestMutation = useCreateBookRequest();
  const bookReqIdemKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || createBookRequestMutation.isPending) return;
    setIsSubmitting(true);

    const payload = {
      title: bookTitle.trim(),
      authorPublisher: author.trim() || undefined,
      customerName: customerName.trim() || undefined,
      email: email.trim() || undefined,
      whatsappNumber: whatsapp.trim(),
      turnstileToken: turnstileToken || undefined,
      notes: [
        isbn ? `ISBN: ${isbn}` : '',
        `Format: ${format}`,
        `Condition: ${conditionPreference}`,
        notes.trim(),
      ]
        .filter(Boolean)
        .join(' | '),
    };

    const fingerprint = JSON.stringify(payload);
    if (!bookReqIdemKeyRef.current || bookReqIdemKeyRef.current.fingerprint !== fingerprint) {
      bookReqIdemKeyRef.current = { fingerprint, key: generateIdempotencyKey('bookreq') };
    }

    let ref = `REQ-${Math.floor(1000 + Math.random() * 9000)}`;
    try {
      const res = await createBookRequestMutation.mutateAsync({
        ...payload,
        idempotencyKey: bookReqIdemKeyRef.current.key,
      });
      ref = res.requestId || ref;
      bookReqIdemKeyRef.current = null;
    } catch {
      // Fallback if API is unavailable
    }

    const newEntry = {
      id: ref,
      bookTitle,
      author,
      isbn,
      format,
      conditionPreference,
      notes,
      customerName,
      whatsapp,
      email,
      coverImage: uploadedCover || '/images/products/p-1-little-bear.png',
      createdAt: new Date().toISOString(),
      status: 'Searching',
    };

    if (typeof window !== 'undefined') {
      try {
        const existing = localStorage.getItem('babyshalls_book_requests');
        const list = existing ? JSON.parse(existing) : [];
        localStorage.setItem('babyshalls_book_requests', JSON.stringify([newEntry, ...list]));
      } catch {
        // pass
      }
    }

    setIsSubmitting(false);
    setIsSuccess(true);
    setRequestRef(ref);
  };

  const handleReset = () => {
    setBookTitle('');
    setAuthor('');
    setIsbn('');
    setNotes('');
    setCustomerName('');
    setWhatsapp('');
    setEmail('');
    setUploadedCover(null);
    setIsSuccess(false);
  };

  return {
    bookTitle,
    setBookTitle,
    author,
    setAuthor,
    isbn,
    setIsbn,
    format,
    setFormat,
    conditionPreference,
    setConditionPreference,
    notes,
    setNotes,
    customerName,
    setCustomerName,
    whatsapp,
    setWhatsapp,
    email,
    setEmail,
    setTurnstileToken,
    isSubmitting: isSubmitting || createBookRequestMutation.isPending,
    isSuccess,
    requestRef,
    handleSubmit,
    handleReset,
  };
}

