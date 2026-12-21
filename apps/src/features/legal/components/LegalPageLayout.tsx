'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Calendar,
  FileText,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { BackButton } from '@/components/common/BackButton';
import { LegalSupportBox } from '@/features/legal/components/LegalSupportBox';
import {
  LEGAL_LAST_UPDATED,
  type LegalHighlight,
  type LegalSection,
} from '@/features/legal/data/legal-content';

interface LegalPageLayoutProps {
  badge: string;
  title: string;
  subtitle: string;
  variant: 'terms' | 'refund';
  highlights: LegalHighlight[];
  sections: LegalSection[];
}

export function LegalPageLayout({
  badge,
  title,
  subtitle,
  variant,
  highlights,
  sections,
}: LegalPageLayoutProps) {
  const siblingHref = variant === 'terms' ? '/refund-policy' : '/terms-and-policy';
  const siblingTitle =
    variant === 'terms' ? 'Refund & Return Policy' : 'Terms & Privacy Policy';
  const siblingDesc =
    variant === 'terms'
      ? 'Review our cancellation windows, return shipping rules, and Midtrans / bank transfer refund timelines.'
      : 'Read our merchant terms of service, payment processing details, and personal data protection policy.';

  const HeaderIcon = variant === 'terms' ? ShieldCheck : RotateCcw;

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans text-[#4A2A1C]">
      {/* Editorial Header Band */}
      <section className="bg-[#FFF6EA] py-10 sm:py-14 border-b border-[#F2E4D6]">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-8">
          <div className="mb-5">
            <BackButton
              fallbackUrl="/"
              label="Back to Home"
              className="px-0 pt-0 pb-0 max-w-none"
            />
          </div>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#B05A26] mb-2">
                <HeaderIcon className="w-4 h-4" />
                <span>{badge}</span>
              </span>
              <h1 className="font-heading text-3xl sm:text-4xl font-bold text-[#4A2A1C] leading-tight tracking-tight mb-3">
                {title}
              </h1>
              <p className="text-sm sm:text-base text-[#7A5644] leading-relaxed">
                {subtitle}
              </p>
            </div>

            <div className="inline-flex items-center gap-2 self-start md:self-end px-3.5 py-2 bg-white border border-[#E6D2C0] rounded-md text-xs text-[#7A5644] shrink-0">
              <Calendar className="w-3.5 h-3.5 text-[#B05A26]" />
              <span>
                Last updated:{' '}
                <strong className="text-[#4A2A1C]">{LEGAL_LAST_UPDATED}</strong>
              </span>
            </div>
          </div>

          {/* Quick-Glance Summary Strip */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {highlights.map((item) => (
              <div
                key={item.label}
                className="bg-white border border-[#F2E4D6] rounded-md p-4"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B05A26] mb-1">
                  {item.label}
                </p>
                <p className="font-heading text-sm font-bold text-[#4A2A1C]">
                  {item.value}
                </p>
                <p className="text-xs text-[#7A5644] mt-1 leading-snug">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Main Content & Sticky Table of Contents */}
      <section className="py-10 sm:py-14 bg-white">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Desktop Sticky TOC */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-5">
            <nav
              aria-label="Policy sections"
              className="bg-[#FFFBF5] border border-[#F2E4D6] rounded-md p-5"
            >
              <h2 className="font-heading text-xs font-bold uppercase tracking-wider text-[#4A2A1C] mb-3 flex items-center gap-2">
                <FileText className="w-3.5 h-3.5 text-[#B05A26]" />
                <span>Table of Contents</span>
              </h2>
              <ol className="space-y-1.5">
                {sections.map((section) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="flex items-baseline gap-2 py-1 text-xs text-[#7A5644] hover:text-[#B05A26] transition-colors"
                    >
                      <span className="font-heading font-bold text-[#B05A26] shrink-0">
                        {section.number}.
                      </span>
                      <span className="leading-snug">{section.title}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>

            <Link
              href={siblingHref}
              className="block bg-white border border-[#E6D2C0] hover:border-[#B05A26] rounded-md p-5 transition-colors group"
            >
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#B05A26] block mb-1">
                Related Policy
              </span>
              <span className="font-heading text-sm font-bold text-[#4A2A1C] group-hover:text-[#B05A26] flex items-center justify-between gap-2 transition-colors">
                <span>{siblingTitle}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </span>
              <p className="text-xs text-[#7A5644] mt-1.5 leading-relaxed">
                {siblingDesc}
              </p>
            </Link>
          </aside>

          {/* Policy Articles */}
          <div className="lg:col-span-8 space-y-10">
            {sections.map((section) => (
              <article
                key={section.id}
                id={section.id}
                className="scroll-mt-24 pb-8 border-b border-[#F2E4D6] last:border-b-0 last:pb-0"
              >
                <div className="flex items-baseline gap-3 mb-3">
                  <span className="font-heading text-xs font-bold px-2 py-0.5 rounded-sm bg-[#FBE6D8] text-[#B05A26] shrink-0">
                    {section.number}
                  </span>
                  <h2 className="font-heading text-lg sm:text-xl font-bold text-[#4A2A1C]">
                    {section.title}
                  </h2>
                </div>

                <div className="space-y-3 text-sm text-[#7A5644] leading-[1.85]">
                  {section.paragraphs.map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>

                {section.bullets && section.bullets.length > 0 && (
                  <ul className="mt-4 space-y-2.5 pl-4 border-l-2 border-[#E6D2C0]">
                    {section.bullets.map((bullet, index) => (
                      <li
                        key={index}
                        className="text-sm text-[#7A5644] leading-[1.75]"
                      >
                        {bullet}
                      </li>
                    ))}
                  </ul>
                )}

                {section.note && (
                  <div className="mt-4 p-4 bg-[#FFFBF5] border border-[#E6D2C0] rounded-md text-xs sm:text-sm text-[#4A2A1C] leading-relaxed">
                    {section.note}
                  </div>
                )}
              </article>
            ))}

            <LegalSupportBox variant={variant} />
          </div>
        </div>
      </section>
    </div>
  );
}
