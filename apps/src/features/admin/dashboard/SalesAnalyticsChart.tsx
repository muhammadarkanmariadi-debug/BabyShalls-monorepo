'use client';

import React, { useState } from 'react';
import { useAdminAnalytics } from '@/hooks/useAdminDashboard';
import { QueryStateBoundary } from '@/components/ui/QueryStateBoundary';
import { EngagementInsightsRow } from './EngagementInsightsRow';
import { ProductsCategoryRow } from './ProductsCategoryRow';
import { RevenueOverviewRow } from './RevenueOverviewRow';

function getDefaultDateRange(): { startDate: string; endDate: string } {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - 29);
  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
  };
}

export function SalesAnalyticsChart({ enabled }: { enabled: boolean }) {
  const defaults = getDefaultDateRange();
  const [startDate, setStartDate] = useState(defaults.startDate);
  const [endDate, setEndDate] = useState(defaults.endDate);
  const { data: analytics, isLoading, isError, error, refetch } = useAdminAnalytics(
    enabled,
    startDate,
    endDate
  );

  return (
    <div className="space-y-5">
      {isError && (
        <QueryStateBoundary
          isLoading={false}
          isError={isError}
          error={error}
          onRetry={() => void refetch()}
        >
          {null}
        </QueryStateBoundary>
      )}
      <RevenueOverviewRow
        analytics={analytics}
        isLoading={isLoading}
        startDate={startDate}
        endDate={endDate}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
      />
      <ProductsCategoryRow analytics={analytics} isLoading={isLoading} />
      <EngagementInsightsRow analytics={analytics} isLoading={isLoading} />
    </div>
  );
}

