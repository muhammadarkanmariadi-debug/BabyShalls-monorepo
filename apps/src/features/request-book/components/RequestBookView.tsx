'use client';

import React, { Suspense } from 'react';
import { BackButton } from '@/components/common/BackButton';
import { useBookRequestForm } from '../hooks/useBookRequestForm';
import { RequestBookForm } from './RequestBookForm';
import { RequestBookIntroColumn } from './RequestBookIntroColumn';
import { RequestBookSuccessCard } from './RequestBookSuccessCard';

function RequestABookContent() {
  const form = useBookRequestForm();

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans">
      <BackButton fallbackUrl="/" label="Back to Home" />

      <div className="py-12 sm:py-16 flex-1 bg-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
          <div className="flex flex-col lg:flex-row gap-12 lg:gap-14 items-start">
            <RequestBookIntroColumn />

            <div className="flex-1 w-full bg-white border border-[#F2E4D6] rounded-[2px] p-7 sm:p-9 shadow-sm">
              {!form.isSuccess ? (
                <RequestBookForm
                  bookTitle={form.bookTitle}
                  onBookTitleChange={form.setBookTitle}
                  author={form.author}
                  onAuthorChange={form.setAuthor}
                  isbn={form.isbn}
                  onIsbnChange={form.setIsbn}
                  format={form.format}
                  onFormatChange={form.setFormat}
                  conditionPreference={form.conditionPreference}
                  onConditionPreferenceChange={form.setConditionPreference}
                  notes={form.notes}
                  onNotesChange={form.setNotes}
                  customerName={form.customerName}
                  onCustomerNameChange={form.setCustomerName}
                  whatsapp={form.whatsapp}
                  onWhatsappChange={form.setWhatsapp}
                  email={form.email}
                  onEmailChange={form.setEmail}
                  onTurnstileTokenChange={form.setTurnstileToken}
                  isSubmitting={form.isSubmitting}
                  onSubmit={form.handleSubmit}
                />
              ) : (
                <RequestBookSuccessCard
                  requestRef={form.requestRef}
                  customerName={form.customerName}
                  bookTitle={form.bookTitle}
                  whatsapp={form.whatsapp}
                  onReset={form.handleReset}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RequestBookView() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <RequestABookContent />
    </Suspense>
  );
}
