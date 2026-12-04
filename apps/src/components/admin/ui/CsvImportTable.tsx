'use client';

import React from 'react';
import { AlertCircle, CheckCircle2, Trash2 } from 'lucide-react';
import { CurrencyInput } from '@/components/ui/CurrencyInput';
import { FormattedNumberInput } from './FormattedNumberInput';
import { CSV_CATEGORIES, type CsvImportProductRow, getCsvRowError } from './csv-import-utils';

interface CsvImportTableProps {
  rows: CsvImportProductRow[];
  onUpdateRow: <K extends keyof CsvImportProductRow>(
    index: number,
    key: K,
    value: CsvImportProductRow[K]
  ) => void;
  onRemoveRow: (index: number) => void;
}

export function CsvImportTable({ rows, onUpdateRow, onRemoveRow }: CsvImportTableProps) {
  return (
    <div className="flex-1 overflow-auto p-4">
      <table className="w-full text-left border-collapse">
        <thead className="bg-[#FFFBF5] text-[#4A2A1C] font-semibold border-b border-[#E6D2C0]">
          <tr>
            <th className="py-2 px-2">#</th>
            <th className="py-2 px-2 min-w-[200px]">Product Name *</th>
            <th className="py-2 px-2 min-w-[110px]">SKU</th>
            <th className="py-2 px-2 min-w-[130px]">Category</th>
            <th className="py-2 px-2 min-w-[100px]">Condition</th>
            <th className="py-2 px-2 min-w-[130px]">Price (IDR) *</th>
            <th className="py-2 px-2 min-w-[90px]">Stock</th>
            <th className="py-2 px-2 min-w-[105px]">Weight (g)</th>
            <th className="py-2 px-2 min-w-[140px]">Status</th>
            <th className="py-2 px-2" />
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F2E4D6]">
          {rows.map((row, idx) => {
            const err = getCsvRowError(row);
            return (
              <tr key={row.rowIndex} className={err ? 'bg-[#FDF0ED]/60' : ''}>
                <td className="py-2 px-2 font-mono text-[#7A5644]">{row.rowIndex}</td>
                <td className="py-2 px-2">
                  <input
                    type="text"
                    value={row.name}
                    onChange={(e) => onUpdateRow(idx, 'name', e.target.value)}
                    className="w-full h-8 px-2 rounded-md border border-[#E6D2C0] bg-white text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
                  />
                </td>
                <td className="py-2 px-2">
                  <input
                    type="text"
                    value={row.sku}
                    onChange={(e) => onUpdateRow(idx, 'sku', e.target.value)}
                    className="w-full h-8 px-2 rounded-md border border-[#E6D2C0] bg-white text-[#4A2A1C] font-mono focus:outline-none focus:border-[#B05A26]"
                  />
                </td>
                <td className="py-2 px-2">
                  <select
                    value={CSV_CATEGORIES.includes(row.category) ? row.category : 'Books'}
                    onChange={(e) => onUpdateRow(idx, 'category', e.target.value)}
                    className="w-full h-8 px-1.5 rounded-md border border-[#E6D2C0] bg-white text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
                  >
                    {CSV_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="py-2 px-2">
                  <select
                    value={row.condition}
                    onChange={(e) =>
                      onUpdateRow(idx, 'condition', e.target.value as 'NEW' | 'PRELOVED')
                    }
                    className="w-full h-8 px-1.5 rounded-md border border-[#E6D2C0] bg-white text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
                  >
                    <option value="NEW">NEW</option>
                    <option value="PRELOVED">PRELOVED</option>
                  </select>
                </td>
                <td className="py-2 px-2">
                  <CurrencyInput
                    size="sm"
                    hidePrefix
                    value={row.price > 0 ? String(row.price) : ''}
                    onChange={(digits) => onUpdateRow(idx, 'price', Number(digits || 0))}
                  />
                </td>
                <td className="py-2 px-2">
                  <FormattedNumberInput
                    size="sm"
                    value={String(row.stock)}
                    onChange={(digits) => onUpdateRow(idx, 'stock', Number(digits || 0))}
                  />
                </td>
                <td className="py-2 px-2">
                  <FormattedNumberInput
                    size="sm"
                    suffix="g"
                    value={row.weight > 0 ? String(row.weight) : ''}
                    onChange={(digits) => onUpdateRow(idx, 'weight', Number(digits || 0))}
                  />
                </td>
                <td className="py-2 px-2">
                  {err ? (
                    <span className="inline-flex items-center gap-1 text-[#C0392B] font-semibold">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {err}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[#2A6E37] font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Ready
                    </span>
                  )}
                </td>
                <td className="py-2 px-2">
                  <button
                    type="button"
                    onClick={() => onRemoveRow(idx)}
                    className="p-1.5 text-[#C0392B] hover:bg-[#FDF0ED] rounded-md cursor-pointer"
                    title="Delete row"
                    aria-label="Delete row"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

