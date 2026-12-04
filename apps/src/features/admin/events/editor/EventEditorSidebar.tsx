'use client';

import React from 'react';
import { CheckCircle2, Circle } from 'lucide-react';
import { EVENT_SECTIONS } from './constants';

interface EventEditorSidebarProps {
  readinessChecklist: {
    items: Array<{ key: string; label: string; done: boolean }>;
    score: number;
  };
  activeSection: string;
  onSelectSection: (id: string) => void;
}

export function EventEditorSidebar({
  readinessChecklist,
  activeSection,
  onSelectSection,
}: EventEditorSidebarProps) {
  return (
    <aside className="space-y-4">
      <div className="lg:sticky lg:top-[84px] space-y-4">
        <div className="bg-white border border-[#E6D2C0] rounded-md p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-heading text-xs font-bold text-[#4A2A1C]">
              Event Readiness
            </span>
            <span className="text-xs font-bold text-[#B05A26] tabular-nums">
              {readinessChecklist.score}%
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-[#F2E4D6] overflow-hidden">
            <div
              className="h-full bg-[#B05A26] transition-all"
              style={{ width: `${readinessChecklist.score}%` }}
            />
          </div>
          <ul className="space-y-1.5 pt-1">
            {readinessChecklist.items.map((item) => (
              <li key={item.key} className="flex items-center gap-2 text-[11px]">
                {item.done ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#2A6E37] shrink-0" />
                ) : (
                  <Circle className="w-3.5 h-3.5 text-[#C9B3A5] shrink-0" />
                )}
                <span className={item.done ? 'text-[#4A2A1C] font-medium' : 'text-[#7A5644]'}>
                  {item.label}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <nav
          aria-label="Event form sections"
          className="hidden lg:block bg-white border border-[#E6D2C0] rounded-md p-2 shadow-xs space-y-0.5"
        >
          {EVENT_SECTIONS.map((sec, idx) => {
            const active = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => onSelectSection(sec.id)}
                className={`w-full text-left px-3 py-2 rounded-md text-xs transition-colors flex items-center gap-2 cursor-pointer ${
                  active
                    ? 'bg-[#FBE6D8] text-[#8E431A] font-bold'
                    : 'text-[#7A5644] hover:bg-[#FFFBF5] hover:text-[#4A2A1C] font-medium'
                }`}
              >
                <span className="text-[10px] font-bold tabular-nums opacity-75">{idx + 1}.</span>
                <span className="truncate">{sec.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}

