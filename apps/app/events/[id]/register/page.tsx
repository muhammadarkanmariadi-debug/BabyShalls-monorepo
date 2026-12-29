"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { AlertCircle, Loader2 } from "lucide-react";
import { BackButton } from "@/components/common/BackButton";
import { EventRegistrationForm } from "@/features/events/components/EventRegistrationForm";
import { EventTicketSuccessView } from "@/features/events/components/EventTicketSuccessView";
import { useEventRegistration } from "@/features/events/hooks/useEventRegistration";

function EventRegistrationContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const rawId = typeof params?.id === "string" ? params.id : "";
  const reg = useEventRegistration(rawId, searchParams.get("qty"));

  if (reg.isEventLoading) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center gap-3 font-sans">
        <Loader2 className="w-7 h-7 animate-spin text-[#B05A26]" />
        <p className="text-sm text-[#7A5644]">Loading event registration...</p>
      </div>
    );
  }

  if (!reg.dbEvent) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center px-4 text-center font-sans">
        <AlertCircle className="w-10 h-10 text-[#B05A26] mb-3" />
        <h1 className="text-2xl font-medium text-[#4A2A1C] mb-2">
          Event Not Found
        </h1>
        <p className="text-sm text-[#7A5644] mb-6 max-w-md">
          This event is no longer available for registration.
        </p>
        <Link
          href="/events"
          className="px-6 py-2.5 bg-[#B05A26] hover:bg-[#8E431A] text-white text-sm font-medium rounded-[2px] transition-colors"
        >
          Back to Events &amp; Workshops
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans">
      <BackButton
        fallbackUrl={`/events/${rawId}`}
        label="Back to Event Details"
      />

      <div className="max-w-[1200px] w-full mx-auto px-4 sm:px-8 pt-4 pb-1">
        <nav className="flex items-center gap-2 text-xs text-[#7A5644] flex-wrap">
          <Link href="/" className="hover:text-[#B05A26] transition-colors">
            Home
          </Link>
          <span>/</span>
          <Link
            href="/events"
            className="hover:text-[#B05A26] transition-colors"
          >
            Events &amp; Workshops
          </Link>
          <span>/</span>
          <Link
            href={`/events/${rawId}`}
            className="hover:text-[#B05A26] transition-colors line-clamp-1 max-w-[200px] sm:max-w-none"
          >
            {reg.eventData.title}
          </Link>
          <span>/</span>
          <span className="text-[#4A2A1C] font-semibold">
            Registration Form
          </span>
        </nav>
      </div>

      {reg.isSuccess ? (
        <EventTicketSuccessView
          issuedTicketId={reg.issuedTicketId}
          eventTitle={reg.eventData.title}
          eventDate={reg.eventData.date}
          eventTime={reg.eventData.time}
          location={reg.eventData.location}
          parentName={reg.parentName}
          phone={reg.phone}
          email={reg.email}
          childrenList={reg.childrenList}
          totalPrice={reg.totalPrice}
          isFree={reg.isFree}
          paymentStatus={reg.paymentStatus}
          canRetryPayment={reg.canRetryPayment}
          onRetryPayment={reg.handleRetryPayment}
        />
      ) : (
        <EventRegistrationForm
          eventTitle={reg.eventData.title}
          eventDate={reg.eventData.date}
          eventTime={reg.eventData.time}
          location={reg.eventData.location}
          priceLabel={reg.eventData.priceLabel}
          isFree={reg.isFree}
          errorMessage={reg.errorMessage}
          onDismissError={() => reg.setErrorMessage("")}
          parentName={reg.parentName}
          onParentNameChange={reg.setParentNameDraft}
          phone={reg.phone}
          onPhoneChange={reg.setPhoneDraft}
          email={reg.email}
          onEmailChange={reg.setEmailDraft}
          childrenList={reg.childrenList}
          notes={reg.notes}
          onNotesChange={reg.setNotes}
          onAddChild={reg.handleAddChild}
          onRemoveChild={reg.handleRemoveChild}
          onUpdateChild={reg.handleUpdateChild}
          agreedPhotoConsent={reg.agreedPhotoConsent}
          onAgreedPhotoConsentChange={reg.setAgreedPhotoConsent}
          totalPrice={reg.totalPrice}
          isSubmitting={reg.isSubmitting}
          onSubmit={reg.handleSubmit}
        />
      )}
    </div>
  );
}

export default function EventRegistrationPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white flex flex-col items-center justify-center gap-3 font-sans">
          <Loader2 className="w-7 h-7 animate-spin text-[#B05A26]" />
          <p className="text-sm text-[#7A5644]">
            Loading event registration...
          </p>
        </div>
      }
    >
      <EventRegistrationContent />
    </Suspense>
  );
}
