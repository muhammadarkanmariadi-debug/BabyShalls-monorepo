'use client';

import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { CalendarCheck, Heart, Users } from 'lucide-react';
import type { AdminAnalytics } from '@/hooks/useAdminDashboard';
import { formatIDR } from '@/lib/utils';

interface EngagementInsightsRowProps {
  analytics?: AdminAnalytics;
  isLoading: boolean;
}

export function EngagementInsightsRow({ analytics, isLoading }: EngagementInsightsRowProps) {
  const ageGroupSales = analytics?.ageGroupSales || [];
  const workshopOccupancy = analytics?.workshopOccupancy || [];
  const topWishlisted = analytics?.topWishlisted || [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-5 bg-white border border-[#F2E4D6] rounded-md p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-[#B05A26]" />
          <h3 className="font-heading text-sm font-bold text-[#4A2A1C]">Sales by Age Group</h3>
        </div>

        {isLoading ? (
          <div className="h-[200px] rounded-md bg-[#FFFBF5] animate-pulse" />
        ) : ageGroupSales.length === 0 ? (
          <p className="text-xs text-[#7A5644] py-10 text-center">
            No age group sales data available.
          </p>
        ) : (
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={ageGroupSales}
                margin={{ top: 6, right: 8, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#F2E4D6" />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#7A5644' }} />
                <YAxis tick={{ fontSize: 10, fill: '#7A5644' }} allowDecimals={false} />
                <Tooltip
                  formatter={(value) => [`${value ?? 0} pcs`, 'Sold']}
                  contentStyle={{
                    borderRadius: '6px',
                    border: '1px solid #E6D2C0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="soldQty" fill="#B05A26" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="lg:col-span-4 bg-white border border-[#F2E4D6] rounded-md p-5 shadow-xs space-y-3">
        <div className="flex items-center gap-2">
          <CalendarCheck className="w-4 h-4 text-[#2A6E37]" />
          <h3 className="font-heading text-sm font-bold text-[#4A2A1C]">
            Workshop Occupancy &amp; Check-In
          </h3>
        </div>

        {isLoading ? (
          <div className="h-[180px] rounded-md bg-[#FFFBF5] animate-pulse" />
        ) : workshopOccupancy.length === 0 ? (
          <p className="text-xs text-[#7A5644] py-8 text-center">No workshop data available.</p>
        ) : (
          <div className="space-y-3">
            {workshopOccupancy.map((evt) => {
              const fillPct =
                evt.quota > 0
                  ? Math.min(100, Math.round((evt.registeredCount / evt.quota) * 100))
                  : 0;
              return (
                <div key={evt.id} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#4A2A1C] truncate">{evt.title}</span>
                    <span className="text-[11px] font-semibold text-[#7A5644] shrink-0 tabular-nums">
                      {evt.registeredCount}/{evt.quota} ({fillPct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#FFF6EA] overflow-hidden border border-[#F2E4D6]">
                    <div
                      className="h-full bg-[#2A6E37] rounded-full transition-all"
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#7A5644]">
                    <span>QR Check-ins: {evt.checkedInCount}</span>
                    {evt.paidRevenue > 0 && (
                      <span className="font-semibold text-[#2A6E37] tabular-nums">
                        {formatIDR(evt.paidRevenue)}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="lg:col-span-3 bg-white border border-[#F2E4D6] rounded-md p-5 shadow-xs space-y-3">
        <div className="flex items-center gap-2">
          <Heart className="w-4 h-4 text-[#B83246]" />
          <h3 className="font-heading text-sm font-bold text-[#4A2A1C]">Most Wishlisted</h3>
        </div>

        {isLoading ? (
          <div className="h-[180px] rounded-md bg-[#FFFBF5] animate-pulse" />
        ) : topWishlisted.length === 0 ? (
          <p className="text-xs text-[#7A5644] py-8 text-center">
            No products in wishlists yet.
          </p>
        ) : (
          <div className="space-y-2.5">
            {topWishlisted.map((w) => (
              <div key={w.id} className="flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-[#4A2A1C] truncate">{w.name}</p>
                  <p className="text-[11px] text-[#7A5644]">Stock: {w.stock} pcs</p>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FDE3E8] text-[#B83246] border border-[#FBA6B2] font-semibold shrink-0 tabular-nums">
                  <Heart className="w-3 h-3" />
                  <span>{w.wishlistCount}</span>
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

