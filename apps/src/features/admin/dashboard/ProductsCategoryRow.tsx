'use client';

import React, { useState } from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { Award, PieChart as PieChartIcon } from 'lucide-react';
import type { AdminAnalytics } from '@/hooks/useAdminDashboard';
import { formatIDR } from '@/lib/utils';

const PIE_COLORS = [
  '#B05A26',
  '#2A6E37',
  '#4A2A1C',
  '#F7C94B',
  '#3F5FA0',
  '#7E4A84',
  '#1F6B76',
];

interface ProductsCategoryRowProps {
  analytics?: AdminAnalytics;
  isLoading: boolean;
}

export function ProductsCategoryRow({ analytics, isLoading }: ProductsCategoryRowProps) {
  const [categoryMetric, setCategoryMetric] = useState<'revenue' | 'soldQty'>('revenue');

  const topProducts = analytics?.topProducts || [];
  const categorySales = analytics?.categorySales || [];
  const totalCategoryValue = categorySales.reduce(
    (sum, item) => sum + (categoryMetric === 'revenue' ? item.revenue : item.soldQty),
    0
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-6 bg-white border border-[#F2E4D6] rounded-md p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-[#B05A26]" />
            <h3 className="font-heading text-sm font-bold text-[#4A2A1C]">
              Top Selling Products
            </h3>
          </div>
          <span className="text-[11px] text-[#7A5644]">Top {topProducts.length} SKUs</span>
        </div>

        {isLoading ? (
          <div className="h-[220px] rounded-md bg-[#FFFBF5] animate-pulse" />
        ) : topProducts.length === 0 ? (
          <p className="text-xs text-[#7A5644] py-10 text-center">
            No products sold yet (transacted orders with PAID status and above).
          </p>
        ) : (
          <div className="divide-y divide-[#F2E4D6]">
            {topProducts.map((item, idx) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-6 h-6 rounded-md flex items-center justify-center text-[11px] font-bold shrink-0 ${
                      idx === 0
                        ? 'bg-[#B05A26] text-white'
                        : idx === 1
                          ? 'bg-[#4A2A1C] text-white'
                          : 'bg-[#FFF6EA] text-[#4A2A1C] border border-[#E6D2C0]'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-10 h-10 rounded-sm object-cover border border-[#F2E4D6] shrink-0 bg-white"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#4A2A1C] truncate">{item.name}</p>
                    <p className="text-[11px] text-[#7A5644]">
                      {item.category} · Stock: {item.stock} pcs
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-bold text-[#B05A26] tabular-nums">
                    {item.soldQty} sold
                  </p>
                  <p className="text-[11px] font-medium text-[#7A5644] tabular-nums">
                    {formatIDR(item.revenue)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="lg:col-span-6 bg-white border border-[#F2E4D6] rounded-md p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <PieChartIcon className="w-4 h-4 text-[#B05A26]" />
            <h3 className="font-heading text-sm font-bold text-[#4A2A1C]">
              Sales Breakdown by Category
            </h3>
          </div>
          <div className="inline-flex rounded-md bg-[#FFFBF5] border border-[#E6D2C0] p-0.5 gap-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setCategoryMetric('revenue')}
              className={`px-2.5 py-1 rounded-sm font-semibold cursor-pointer ${
                categoryMetric === 'revenue'
                  ? 'bg-[#B05A26] text-white'
                  : 'text-[#7A5644] hover:text-[#4A2A1C]'
              }`}
            >
              Revenue
            </button>
            <button
              type="button"
              onClick={() => setCategoryMetric('soldQty')}
              className={`px-2.5 py-1 rounded-sm font-semibold cursor-pointer ${
                categoryMetric === 'soldQty'
                  ? 'bg-[#B05A26] text-white'
                  : 'text-[#7A5644] hover:text-[#4A2A1C]'
              }`}
            >
              Qty
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="h-[220px] rounded-md bg-[#FFFBF5] animate-pulse" />
        ) : categorySales.length === 0 ? (
          <p className="text-xs text-[#7A5644] py-10 text-center">
            No category sales data available.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            <div className="sm:col-span-6 h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categorySales}
                    dataKey={categoryMetric}
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {categorySales.map((entry, index) => (
                      <Cell
                        key={entry.category}
                        fill={PIE_COLORS[index % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => [
                      categoryMetric === 'revenue'
                        ? formatIDR(Number(value ?? 0))
                        : `${value ?? 0} pcs`,
                      categoryMetric === 'revenue' ? 'Revenue' : 'Sold',
                    ]}
                    contentStyle={{
                      borderRadius: '6px',
                      border: '1px solid #E6D2C0',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="sm:col-span-6 space-y-2">
              {categorySales.map((entry, index) => {
                const val = categoryMetric === 'revenue' ? entry.revenue : entry.soldQty;
                const pct =
                  totalCategoryValue > 0 ? Math.round((val / totalCategoryValue) * 100) : 0;
                return (
                  <div
                    key={entry.category}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }}
                      />
                      <span className="truncate font-semibold text-[#4A2A1C]">
                        {entry.category}
                      </span>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <span className="font-bold text-[#4A2A1C]">{pct}%</span>
                      <span className="text-[11px] text-[#7A5644] ml-1.5">
                        (
                        {categoryMetric === 'revenue'
                          ? formatIDR(entry.revenue)
                          : `${entry.soldQty} pcs`}
                        )
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

