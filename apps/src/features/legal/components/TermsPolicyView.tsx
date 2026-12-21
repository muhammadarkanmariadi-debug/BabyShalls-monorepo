'use client';

import React from 'react';
import { LegalPageLayout } from '@/features/legal/components/LegalPageLayout';
import {
  TERMS_AND_POLICY_SECTIONS,
  TERMS_HIGHLIGHTS,
} from '@/features/legal/data/legal-content';

export function TermsPolicyView() {
  return (
    <LegalPageLayout
      badge="LEGAL & COMPLIANCE"
      title="Terms of Service & Privacy Policy"
      subtitle="Clear merchant terms, Midtrans payment security standards, nationwide shipping guidelines from Malang, and how we protect your family's personal data."
      variant="terms"
      highlights={TERMS_HIGHLIGHTS}
      sections={TERMS_AND_POLICY_SECTIONS}
    />
  );
}

