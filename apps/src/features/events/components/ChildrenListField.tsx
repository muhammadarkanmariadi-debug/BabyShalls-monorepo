'use client';

import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { ChildData } from '../hooks/useEventRegistration';

const CHILD_AGE_OPTIONS = [
  '2 years old',
  '3 years old',
  '4 years old',
  '5 years old',
  '6 years old',
  '7 years old',
  '8 years old',
  '9 years old',
  '10 years old',
];

interface ChildrenListFieldProps {
  childrenList: ChildData[];
  notes: string;
  onNotesChange: (val: string) => void;
  onAddChild: () => void;
  onRemoveChild: (id: number) => void;
  onUpdateChild: (id: number, field: 'name' | 'age', value: string) => void;
}

export function ChildrenListField({
  childrenList,
  notes,
  onNotesChange,
  onAddChild,
  onRemoveChild,
  onUpdateChild,
}: ChildrenListFieldProps) {
  return (
    <div className="bg-white border border-[#E6D2C0] rounded-[2px] p-5 sm:p-6 shadow-xs">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base sm:text-lg font-medium text-[#4A2A1C]">Children information</h2>
        <span className="text-xs text-[#7A5644]">Max. 4 children per form</span>
      </div>

      <div className="space-y-4">
        {childrenList.map((child, idx) => (
          <div
            key={child.id}
            className="p-4 bg-[#FFFBF5] border border-[#E6D2C0] rounded-[2px] space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#4A2A1C]">Child {idx + 1}</span>
              {childrenList.length > 1 && (
                <button
                  type="button"
                  onClick={() => onRemoveChild(child.id)}
                  className="text-xs text-[#C0392B] hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-[#4A2A1C] mb-1">
                  Nickname <span className="text-[#C0392B]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={child.name}
                  onChange={(e) => onUpdateChild(child.id, 'name', e.target.value)}
                  placeholder="Child's nickname"
                  className="w-full px-3.5 py-2 bg-white border border-[#E6D2C0] rounded-[2px] text-xs text-[#4A2A1C] focus:outline-hidden focus:border-[#B05A26]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#4A2A1C] mb-1">
                  Age <span className="text-[#C0392B]">*</span>
                </label>
                <select
                  value={child.age}
                  onChange={(e) => onUpdateChild(child.id, 'age', e.target.value)}
                  className="w-full px-3.5 py-2 bg-white border border-[#E6D2C0] rounded-[2px] text-xs text-[#4A2A1C] focus:outline-hidden focus:border-[#B05A26]"
                >
                  {CHILD_AGE_OPTIONS.map((ageOpt) => (
                    <option key={ageOpt} value={ageOpt}>
                      {ageOpt}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        ))}

        {childrenList.length < 4 && (
          <button
            type="button"
            onClick={onAddChild}
            className="w-full py-2.5 border border-dashed border-[#B05A26] text-[#B05A26] bg-[#FFFBF5] hover:bg-[#FBE6D8] text-xs font-semibold rounded-[2px] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Register Additional Child (Extra Ticket)</span>
          </button>
        )}

        <div className="pt-1">
          <label className="block text-xs font-semibold text-[#4A2A1C] mb-1.5">
            Special notes (allergies, special requirements)
          </label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => onNotesChange(e.target.value)}
            placeholder="e.g. peanut allergy or needs extra assistance during craft session"
            className="w-full px-4 py-2.5 bg-white border border-[#E6D2C0] rounded-[2px] text-xs text-[#4A2A1C] focus:outline-hidden focus:border-[#B05A26]"
          />
        </div>
      </div>
    </div>
  );
}

