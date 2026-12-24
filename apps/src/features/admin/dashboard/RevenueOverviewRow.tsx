'use client';

import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { AlertTriangle, TrendingUp } from 'lucide-react';
import type { AdminAnalytics } from '@/hooks/useAdminDashboard';
import {
  ORDER_STATUS_BADGE_CLASSES,
  ORDER_STATUS_LABELS,
  type OrderStatus,
} from '@/lib/domain/order-status';
import { formatIDR } from '@/lib/utils';

interface RevenueOverviewRowProps {
  analytics?: AdminAnalytics;
  isLoading: boolean;
  startDate: string;
  endDate: string;
  onStartDateChange: (val: string) => void;
  onEndDateChange: (val: string) => void;
}

export function RevenueOverviewRow({
  analytics,
  isLoading,
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
}: RevenueOverviewRowProps) {
  const summary = analytics?.summary;
  const presets = [
    { label: '7d', days: 7 },
    { label: '30d', days: 30 },
    { label: '90d', days: 90 },
  ] as const;

  const formatDate = (d: Date) => d.toISOString().slice(0, 10);
  const activePresetDays = (() => {
    const today = formatDate(new Date());
    if (endDate !== today) return null;
    for (const p of presets) {
      const start = new Date();
      start.setDate(start.getDate() - (p.days - 1));
      if (startDate === formatDate(start)) return p.days;
    }
    return null;
  })();

  const applyPreset = (days: number) => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - (days - 1));
    onStartDateChange(formatDate(start));
    onEndDateChange(formatDate(end));
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      <div className="xl:col-span-8 bg-white border border-[#F2E4D6] rounded-md p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#B05A26]" />
              <h2 className="font-heading text-base font-bold text-[#4A2A1C]">
                Sales &amp; Revenue Analytics
              </h2>
            </div>
            <p className="text-xs text-[#7A5644] mt-0.5">
              Accumulated transactions from PAID to COMPLETED status
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {summary && (
              <div className="flex items-center gap-2 text-[11px]">
                <span className="px-2.5 py-1 rounded-md bg-[#FFFBF5] border border-[#E6D2C0] font-semibold text-[#4A2A1C]">
                  AOV: {formatIDR(summary.averageOrderValue)}
                </span>
                <span className="px-2.5 py-1 rounded-md bg-[#DDF1E5] border border-[#82BC85] font-semibold text-[#2A6E37]">
                  Repeat: {summary.repeatBuyerRate}%
                </span>
              </div>
            )}
            <div className="inline-flex items-center rounded-md border border-[#E6D2C0] bg-[#FFFBF5] p-0.5 text-[11px]">
              {presets.map((p) => {
                const isActive = activePresetDays === p.days;
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => applyPreset(p.days)}
                    className={`px-2 py-1 rounded-sm font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#B05A26] text-white'
                        : 'text-[#4A2A1C] hover:bg-[#FBE6D8]'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
            <div className="inline-flex flex-wrap items-center gap-1.5 rounded-md bg-[#FFFBF5] border border-[#E6D2C0] px-2.5 py-1.5 text-xs">
              <label className="text-[11px] font-semibold text-[#7A5644]">From</label>
              <input
                type="date"
                value={startDate}
                max={endDate}
                onChange={(e) => onStartDateChange(e.target.value)}
                className="bg-white border border-[#E6D2C0] rounded-sm px-2 py-1 text-[11px] font-semibold text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
              />
              <span className="text-[11px] font-semibold text-[#7A5644]">to</span>
              <input
                type="date"
                value={endDate}
                min={startDate}
                onChange={(e) => onEndDateChange(e.target.value)}
                className="bg-white border border-[#E6D2C0] rounded-sm px-2 py-1 text-[11px] font-semibold text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
              />
            </div>
          </div>
        </div>

        <div className="h-[260px] w-full">
          {isLoading ? (
            <div className="w-full h-full rounded-md bg-[#FFFBF5] animate-pulse" />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={analytics?.series || []}
                margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="bsRevenueGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#B05A26" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#B05A26" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F2E4D6" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#7A5644' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#7A5644' }}
                  tickFormatter={(val: number) =>
                    val >= 1000000
                      ? `${(val / 1000000).toFixed(1)}M`
                      : `${Math.round(val / 1000)}k`
                  }
                />
                <Tooltip
                  formatter={(value) => [formatIDR(Number(value ?? 0)), 'Revenue']}
                  contentStyle={{
                    borderRadius: '6px',
                    border: '1px solid #E6D2C0',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#B05A26"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#bsRevenueGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="xl:col-span-4 space-y-5">
        <div className="bg-white border border-[#F2E4D6] rounded-md p-5 shadow-xs space-y-3">
          <h3 className="font-heading text-sm font-bold text-[#4A2A1C]">Order Status</h3>
          <div className="space-y-2">
            {(analytics?.statusBreakdown || []).length === 0 ? (
              <p className="text-xs text-[#7A5644]">No order data available.</p>
            ) : (
              analytics?.statusBreakdown.map((item) => {
                const statusKey = item.status as OrderStatus;
                const label = ORDER_STATUS_LABELS[statusKey] || item.status;
                const badgeClass =
                  ORDER_STATUS_BADGE_CLASSES[statusKey] ||
                  'bg-[#FFF6EA] text-[#4A2A1C] border border-[#E6D2C0]';
                return (
                  <div key={item.status} className="flex items-center justify-between text-xs">
                    <span className={`px-2.5 py-0.5 rounded-full font-semibold ${badgeClass}`}>
                      {label}
                    </span>
                    <span className="font-semibold text-[#4A2A1C] tabular-nums">
                      {item.count} orders
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="bg-white border border-[#F2E4D6] rounded-md p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#8A5A00]" />
            <h3 className="font-heading text-sm font-bold text-[#4A2A1C]">Low Stock (≤ 5)</h3>
          </div>
          <div className="space-y-2">
            {(analytics?.lowStockProducts || []).length === 0 ? (
              <p className="text-xs text-[#2A6E37] font-medium">
                All product inventory levels are healthy.
              </p>
            ) : (
              analytics?.lowStockProducts.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium text-[#4A2A1C]">{p.name}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full font-semibold shrink-0 tabular-nums ${
                      p.stock === 0
                        ? 'bg-[#FDF0ED] text-[#C0392B] border border-[#F5C2B8]'
                        : 'bg-[#FFF1C7] text-[#8A5A00] border border-[#F7C94B]'
                    }`}
                  >
                    {p.stock} pcs
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

