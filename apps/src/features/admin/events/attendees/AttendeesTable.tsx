'use client';

import React from 'react';
import toast from 'react-hot-toast';
import { extractApiError } from '@/lib/axios';
import { EventRegistrationDto, useUpdateEventRegistrationStatus } from '@/hooks/useAdminEvents';

interface AttendeesTableProps {
  registrations: EventRegistrationDto[];
}

export function AttendeesTable({ registrations }: AttendeesTableProps) {
  const updateRegMutation = useUpdateEventRegistrationStatus();

  return (
    <div className="overflow-x-auto rounded-md border border-[#E6D2C0]">
      <table className="w-full text-left text-xs">
        <thead className="bg-[#FFFBF5] text-[#4A2A1C] font-semibold border-b border-[#E6D2C0]">
          <tr>
            <th className="py-3 px-3">Ticket Code</th>
            <th className="py-3 px-3">Child &amp; Parent</th>
            <th className="py-3 px-3">Tickets</th>
            <th className="py-3 px-3">Payment</th>
            <th className="py-3 px-3 text-right">Attendance Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F2E4D6]">
          {registrations.map((reg) => (
            <tr key={reg.id} className="hover:bg-[#FFFBF5]">
              <td className="py-3 px-3 font-mono font-semibold text-[#B05A26]">
                {reg.ticketCode || '-'}
              </td>
              <td className="py-3 px-3">
                <div className="font-semibold text-[#4A2A1C]">
                  {reg.childName} ({reg.childAge})
                </div>
                <div className="text-[11px] text-[#7A5644]">
                  {reg.participantName} • {reg.whatsappNumber}
                </div>
              </td>
              <td className="py-3 px-3 font-semibold tabular-nums">{reg.ticketQuantity}</td>
              <td className="py-3 px-3">
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    reg.paymentStatus === 'PAID' || reg.paymentStatus === 'FREE'
                      ? 'bg-[#DDF1E5] text-[#2A6E37] border border-[#82BC85]'
                      : 'bg-[#FFF1C7] text-[#8A5A00] border border-[#F7C94B]'
                  }`}
                >
                  {reg.paymentStatus}
                </span>
              </td>
              <td className="py-3 px-3 text-right">
                <select
                  value={reg.status}
                  aria-label={`Attendance status for ${reg.childName}`}
                  onChange={(e) =>
                    updateRegMutation.mutate(
                      {
                        regId: reg.id,
                        status: e.target.value as EventRegistrationDto['status'],
                      },
                      {
                        onSuccess: () => toast.success('Attendee status updated.'),
                        onError: (err) =>
                          toast.error(extractApiError(err, 'Failed to update status.')),
                      }
                    )
                  }
                  className="h-8 px-2.5 rounded-md border border-[#E6D2C0] bg-white font-semibold text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
                >
                  <option value="REGISTERED">REGISTERED</option>
                  <option value="CONFIRMED">CONFIRMED</option>
                  <option value="CHECKED_IN">CHECKED_IN</option>
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

