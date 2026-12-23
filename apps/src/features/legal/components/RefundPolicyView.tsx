'use client';

import React from 'react';
import { LegalPageLayout } from '@/features/legal/components/LegalPageLayout';
import {
  REFUND_HIGHLIGHTS,
  REFUND_POLICY_SECTIONS,
} from '@/features/legal/data/legal-content';

export function RefundPolicyView() {
  return (
    <LegalPageLayout
      badge="CUSTOMER PROTECTION"
      title="Refund, Return & Cancellation Policy"
      subtitle="Transparent cancellation rules, return eligibility for books, toys, and workshops, and step-by-step refund disbursement timelines via bank transfer or gateway reversal."
      variant="refund"
      highlights={REFUND_HIGHLIGHTS}
      sections={REFUND_POLICY_SECTIONS}
    />
  );
}

