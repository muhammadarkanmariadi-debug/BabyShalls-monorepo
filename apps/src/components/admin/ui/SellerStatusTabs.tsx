'use client';

import React from 'react';

export interface SellerStatusTabItem {
  value: string;
  label: string;
  count?: number;
}

interface SellerStatusTabsProps {
  tabs: SellerStatusTabItem[];
  value: string;
  onChange: (nextValue: string) => void;
}

export function SellerStatusTabs({ tabs, value, onChange }: SellerStatusTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Filter by status"
      className="flex items-center gap-1 border-b border-[#F2E4D6] overflow-x-auto no-scrollbar"
    >
      {tabs.map((tab) => {
        const active = value === tab.value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.value)}
            className={`relative px-3.5 py-2.5 text-xs whitespace-nowrap border-b-2 transition-colors cursor-pointer inline-flex items-center gap-1.5 ${active
                ? 'border-[#B05A26] text-[#B05A26] font-bold'
                : 'border-transparent text-[#7A5644] hover:text-[#4A2A1C] font-medium'
              }`}
          >
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${active ? 'bg-[#FBE6D8] text-[#8E431A]' : 'bg-[#FFF6EA] text-[#7A5644]'
                  }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

