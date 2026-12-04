'use client';

import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Check, Plus, Trash2 } from 'lucide-react';

interface HighlightsListBuilderProps {
  items: string[];
  onChange: (next: string[]) => void;
  presets?: string[];
  maxItems?: number;
  placeholder?: string;
}

export function HighlightsListBuilder({
  items,
  onChange,
  presets = [],
  maxItems = 10,
  placeholder = 'Type a key highlight (e.g. Thick tear-resistant board book pages)...',
}: HighlightsListBuilderProps) {
  const [draft, setDraft] = useState('');

  const handleAdd = (rawValue?: string) => {
    const clean = (rawValue ?? draft).trim();
    if (!clean) return;
    if (items.length >= maxItems) return;
    if (items.some((it) => it.toLowerCase() === clean.toLowerCase())) {
      if (!rawValue) setDraft('');
      return;
    }
    onChange([...items, clean]);
    if (!rawValue) setDraft('');
  };

  const handleUpdate = (idx: number, nextValue: string) => {
    onChange(items.map((item, i) => (i === idx ? nextValue : item)));
  };

  const handleMove = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    const current = copy[idx];
    copy[idx] = copy[target];
    copy[target] = current;
    onChange(copy);
  };

  const handleRemove = (idx: number) => {
    onChange(items.filter((_, i) => i !== idx));
  };

  const canAddMore = items.length < maxItems;

  return (
    <div className="space-y-3">
      {items.length > 0 && (
        <div className="space-y-2">
          {items.map((item, idx) => (
            <div
              key={`highlight-${idx}`}
              className="flex items-center gap-2 p-1.5 rounded-md bg-[#FFFBF5] border border-[#E6D2C0]"
            >
              <span className="w-6 h-6 rounded-sm bg-[#FBE6D8] text-[#8E431A] text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                {idx + 1}
              </span>
              <input
                type="text"
                value={item}
                onChange={(e) => handleUpdate(idx, e.target.value)}
                aria-label={`Highlight ${idx + 1}`}
                className="flex-1 h-8 px-2.5 rounded-sm bg-white border border-[#F2E4D6] text-xs text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
              />
              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => handleMove(idx, -1)}
                  title="Move up"
                  aria-label="Move highlight up"
                  className="p-1.5 rounded-sm text-[#7A5644] hover:bg-[#FFF6EA] hover:text-[#4A2A1C] disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === items.length - 1}
                  onClick={() => handleMove(idx, 1)}
                  title="Move down"
                  aria-label="Move highlight down"
                  className="p-1.5 rounded-sm text-[#7A5644] hover:bg-[#FFF6EA] hover:text-[#4A2A1C] disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleRemove(idx)}
                  title="Remove point"
                  aria-label="Remove highlight"
                  className="p-1.5 rounded-sm text-[#C0392B] hover:bg-[#FDF0ED] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {canAddMore && (
        <div className="flex gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAdd();
              }
            }}
            placeholder={placeholder}
            className="flex-1 h-9 px-3 rounded-md border border-[#E6D2C0] bg-white text-xs text-[#4A2A1C] placeholder-[#C9B3A5] focus:outline-none focus:border-[#B05A26]"
          />
          <button
            type="button"
            onClick={() => handleAdd()}
            disabled={!draft.trim()}
            className="h-9 px-3.5 rounded-md border border-[#E6D2C0] bg-[#FFFBF5] hover:bg-[#FFF6EA] hover:border-[#B05A26] text-xs font-semibold text-[#4A2A1C] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 shrink-0 transition-colors"
          >
            <Plus className="w-3.5 h-3.5 text-[#B05A26]" />
            <span>Add Point</span>
          </button>
        </div>
      )}

      {presets.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="text-[11px] font-medium text-[#7A5644] mr-0.5">Quick add:</span>
          {presets.map((preset) => {
            const exists = items.some((it) => it.toLowerCase() === preset.toLowerCase());
            return (
              <button
                key={preset}
                type="button"
                disabled={exists || !canAddMore}
                onClick={() => handleAdd(preset)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-medium transition-colors cursor-pointer ${exists
                    ? 'bg-[#DDF1E5] border-[#82BC85] text-[#2A6E37]'
                    : 'bg-white border-[#E6D2C0] text-[#7A5644] hover:border-[#B05A26] hover:text-[#4A2A1C]'
                  }`}
              >
                {exists ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3 text-[#B05A26]" />}
                <span>{preset}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

