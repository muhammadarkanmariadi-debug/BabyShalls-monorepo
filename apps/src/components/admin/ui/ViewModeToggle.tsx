'use client';

import React from 'react';
import { LayoutGrid, List } from 'lucide-react';

interface ViewModeToggleProps {
  value: 'list' | 'grid';
  onChange: (mode: 'list' | 'grid') => void;
  ariaLabel?: string;
}

export function ViewModeToggle({
  value,
  onChange,
  ariaLabel = 'Toggle view mode',
}: ViewModeToggleProps) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="inline-flex items-center h-9 p-0.5 rounded-md border border-[#E6D2C0] bg-[#FFFBF5]"
    >
      <button
        type="button"
        onClick={() => onChange('list')}
        aria-pressed={value === 'list'}
        title="List View"
        className={`h-8 px-2.5 rounded-sm text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
          value === 'list'
            ? 'bg-[#B05A26] text-white font-semibold'
            : 'text-[#7A5644] hover:text-[#4A2A1C] font-medium'
        }`}
      >
        <List className="w-3.5 h-3.5" />
        <span>List</span>
      </button>
      <button
        type="button"
        onClick={() => onChange('grid')}
        aria-pressed={value === 'grid'}
        title="Grid View"
        className={`h-8 px-2.5 rounded-sm text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
          value === 'grid'
            ? 'bg-[#B05A26] text-white font-semibold'
            : 'text-[#7A5644] hover:text-[#4A2A1C] font-medium'
        }`}
      >
        <LayoutGrid className="w-3.5 h-3.5" />
        <span>Grid</span>
      </button>
    </div>
  );
}

