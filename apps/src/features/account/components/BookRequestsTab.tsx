'use client';

import React from 'react';
import Link from 'next/link';
import { BookOpen, Loader2, Plus } from 'lucide-react';
import type { AccountBookRequest } from '@/hooks/useAccount';
import { BookRequestCard } from './BookRequestCard';

interface BookRequestsTabProps {
  requests: AccountBookRequest[];
  isLoading: boolean;
}

export const BookRequestsTab: React.FC<BookRequestsTabProps> = ({ requests, isLoading }) => {
  return (
    <div className="bg-white border border-[#F2E4D6] rounded-md shadow-xs overflow-hidden">
      <div className="px-6 py-5 border-b border-[#F2E4D6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-lg font-bold text-[#4A2A1C]">
            My Book Requests ({requests.length})
          </h1>
          <p className="text-xs text-[#7A5644] mt-0.5">
            Track special imported book &amp; educational title requests with our Malang curators
          </p>
        </div>

        <Link
          href="/request-a-book"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold rounded-md transition-colors self-start sm:self-auto shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Request a Book</span>
        </Link>
      </div>

      <div className="p-6">
        {isLoading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-[#7A5644]">
            <Loader2 className="w-6 h-6 text-[#B05A26] animate-spin" />
            <span>Loading your book requests...</span>
          </div>
        ) : requests.length > 0 ? (
          <div className="space-y-4">
            {requests.map((req) => (
              <BookRequestCard key={req.id} request={req} />
            ))}
          </div>
        ) : (
          <div className="py-12 text-center">
            <div className="w-12 h-12 rounded-full bg-[#FFF1C7] text-[#8A5A00] flex items-center justify-center mx-auto mb-3">
              <BookOpen className="w-5 h-5" />
            </div>
            <h3 className="font-heading text-sm font-bold text-[#4A2A1C] mb-1">
              No Book Requests Yet
            </h3>
            <p className="text-xs text-[#7A5644] mb-4 max-w-sm mx-auto">
              Looking for a specific board book or imported children&apos;s title? Let our curators
              source it for you.
            </p>
            <Link
              href="/request-a-book"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold rounded-md transition-colors"
            >
              <span>Submit a Book Request</span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};
