'use client';

import React, { useState } from 'react';
import { BookOpen, CheckCircle2, MessageSquareText } from 'lucide-react';
import type { AccountBookRequest } from '@/hooks/useAccount';

const REQUEST_STEPS = [
  { key: 'PENDING', label: 'Pending Review' },
  { key: 'QUOTED', label: 'Price Quoted' },
  { key: 'ORDERED', label: 'Ordered' },
  { key: 'COMPLETED', label: 'Completed' },
];

const getStatusStepIndex = (status: string) => {
  const upper = status.toUpperCase();
  const idx = REQUEST_STEPS.findIndex((s) => s.key === upper);
  return idx >= 0 ? idx : 0;
};

const getRequestStatusBadge = (status: string) => {
  switch (status.toUpperCase()) {
    case 'COMPLETED':
      return {
        label: 'Completed',
        className: 'bg-[#DDF1E5] text-[#2A6E37] border border-[#A7DBB8]',
      };
    case 'ORDERED':
      return {
        label: 'Ordered',
        className: 'bg-[#E4ECFB] text-[#3F5FA0] border border-[#92B2F3]/60',
      };
    case 'QUOTED':
      return {
        label: 'Price Quoted',
        className: 'bg-[#FFF1C7] text-[#8A5A00] border border-[#F7C94B]/60',
      };
    default:
      return {
        label: 'Pending Review',
        className: 'bg-[#FFF6EA] text-[#B05A26] border border-[#E6D2C0]',
      };
  }
};

const ReferenceThumbnail: React.FC<{ url: string; alt: string }> = ({ url, alt }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-16 h-20 rounded bg-[#FFF6EA] border border-[#E6D2C0] flex items-center justify-center shrink-0 text-[#B05A26]">
        <BookOpen className="w-5 h-5" />
      </div>
    );
  }

  return (
    <div className="w-16 h-20 rounded bg-[#FFF6EA] border border-[#E6D2C0] overflow-hidden shrink-0">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={alt} onError={() => setFailed(true)} className="w-full h-full object-cover" />
    </div>
  );
};

export function BookRequestCard({ request }: { request: AccountBookRequest }) {
  const badge = getRequestStatusBadge(request.status);
  const activeStep = getStatusStepIndex(request.status);

  return (
    <div className="border border-[#F2E4D6] rounded-md overflow-hidden bg-white">
      <div className="px-5 py-3 bg-[#FFFBF5] border-b border-[#F2E4D6] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-mono font-semibold text-[#4A2A1C]">
            #{request.id.slice(0, 8).toUpperCase()}
          </span>
          <span className="text-[#E6D2C0]">|</span>
          <span className="text-[11px] text-[#7A5644]">
            Requested on{' '}
            {new Date(request.createdAt).toLocaleDateString('en-US', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </span>
        </div>

        <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded ${badge.className}`}>
          {badge.label}
        </span>
      </div>

      <div className="p-5 space-y-4">
        <div className="flex items-start gap-4">
          {request.referenceImageUrl ? (
            <ReferenceThumbnail url={request.referenceImageUrl} alt={request.title} />
          ) : (
            <div className="w-16 h-20 rounded bg-[#FFF6EA] border border-[#E6D2C0] flex items-center justify-center shrink-0 text-[#B05A26]">
              <BookOpen className="w-6 h-6" />
            </div>
          )}

          <div className="flex-1 min-w-0 space-y-1">
            <h2 className="font-heading font-bold text-sm sm:text-base text-[#4A2A1C]">
              {request.title}
            </h2>
            <p className="text-xs text-[#7A5644]">
              Author / Publisher:{' '}
              <strong className="text-[#4A2A1C]">{request.authorPublisher || 'Not specified'}</strong>
            </p>
            {request.notes && (
              <p className="text-xs text-[#7A5644] leading-relaxed">
                Your note: &ldquo;{request.notes}&rdquo;
              </p>
            )}
          </div>
        </div>

        <div className="pt-2">
          <div className="grid grid-cols-4 gap-2">
            {REQUEST_STEPS.map((step, idx) => {
              const isDone = idx <= activeStep;
              return (
                <div key={step.key} className="space-y-1.5">
                  <div
                    className={`h-1.5 rounded-full transition-colors ${
                      isDone ? 'bg-[#B05A26]' : 'bg-[#F2E4D6]'
                    }`}
                  />
                  <div className="flex items-center gap-1 text-[10px] sm:text-[11px]">
                    {isDone && <CheckCircle2 className="w-3 h-3 text-[#B05A26] shrink-0" />}
                    <span
                      className={`truncate ${
                        isDone ? 'font-semibold text-[#4A2A1C]' : 'text-[#C9B3A5]'
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {request.adminNotes && (
          <div className="p-3.5 bg-[#FFFBF5] border border-[#E6D2C0] rounded-md text-xs text-[#4A2A1C] flex items-start gap-2.5">
            <MessageSquareText className="w-4 h-4 text-[#B05A26] shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-[#B05A26] block mb-0.5">Curator Update</span>
              <p className="text-[#7A5644] leading-relaxed">{request.adminNotes}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

