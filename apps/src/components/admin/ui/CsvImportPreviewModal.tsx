'use client';

import React, { useMemo, useRef, useState } from 'react';
import { FileSpreadsheet, Upload, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { extractApiError } from '@/lib/axios';
import { useImportProductsCsv } from '@/hooks/useAdminCsv';
import {
  type CsvImportProductRow,
  downloadCsvTemplate,
  getCsvRowError,
  parseCsvProducts,
} from './csv-import-utils';
import { CsvImportTable } from './CsvImportTable';

export type { CsvImportProductRow };

export function CsvImportPreviewModal() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<CsvImportProductRow[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const importCsvMutation = useImportProductsCsv();
  const importing = importCsvMutation.isPending;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const text = await file.text();
    const parsed = parseCsvProducts(text);
    if (parsed.length === 0) {
      toast.error('CSV file is empty or has no data rows.');
      return;
    }

    setRows(parsed);
    setIsOpen(true);
  };

  const updateRow = <K extends keyof CsvImportProductRow>(
    index: number,
    key: K,
    value: CsvImportProductRow[K]
  ) => {
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, [key]: value } : r)));
  };

  const { validRows, errorCount } = useMemo(() => {
    const valid: CsvImportProductRow[] = [];
    let errors = 0;
    for (const r of rows) {
      if (getCsvRowError(r)) errors += 1;
      else valid.push(r);
    }
    return { validRows: valid, errorCount: errors };
  }, [rows]);

  const handleSubmit = async () => {
    if (validRows.length === 0) return;
    try {
      const payloadRows = validRows.map((r) => ({
        name: r.name,
        sku: r.sku || null,
        category: r.category,
        subCategory: r.subCategory || null,
        ageGroup: r.ageGroup,
        condition: r.condition,
        price: Number(r.price),
        originalPrice: r.originalPrice,
        stock: Number(r.stock),
        weight: Number(r.weight),
        authorOrBrand: r.authorOrBrand || null,
        description: r.description || undefined,
      }));
      const res = await importCsvMutation.mutateAsync(payloadRows);
      toast.success(res.message || 'Products imported successfully.');
      setRows([]);
      setIsOpen(false);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to import products.'));
    }
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,text/csv"
        onChange={handleFileChange}
        className="hidden"
      />
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="h-9 px-3.5 rounded-md border border-[#E6D2C0] bg-white hover:bg-[#FFF6EA] text-[#4A2A1C] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
      >
        <Upload className="w-3.5 h-3.5" /> Import CSV
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#4A2A1C]/50 backdrop-blur-[1px]">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Preview and Edit CSV Import"
            className="bg-white border border-[#E6D2C0] rounded-lg w-full max-w-6xl max-h-[90vh] flex flex-col shadow-xl overflow-hidden text-xs"
          >
            <div className="px-6 py-4 bg-[#FFFBF5] border-b border-[#F2E4D6] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-heading text-base font-bold text-[#4A2A1C] flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-[#B05A26]" />
                  <span>Preview &amp; Direct Edit CSV Import ({rows.length} rows)</span>
                </h2>
                <p className="text-[11px] text-[#7A5644] mt-0.5">
                  Directly edit table cells below to resolve validation issues before importing.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={downloadCsvTemplate}
                  className="text-xs font-semibold text-[#B05A26] hover:underline cursor-pointer"
                >
                  Download Template
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close import preview"
                  className="p-1.5 rounded-md text-[#7A5644] hover:bg-[#FFF6EA] hover:text-[#4A2A1C] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="px-6 py-2.5 bg-[#FFF6EA] border-b border-[#F2E4D6] flex flex-wrap items-center gap-3">
              <span className="px-2.5 py-0.5 rounded-full bg-[#DDF1E5] border border-[#82BC85] text-[#2A6E37] font-bold">
                Valid: {validRows.length}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#FDF0ED] border border-[#F5C2B8] text-[#C0392B] font-bold">
                Needs Attention: {errorCount}
              </span>
            </div>

            <CsvImportTable
              rows={rows}
              onUpdateRow={updateRow}
              onRemoveRow={(idx) => setRows((prev) => prev.filter((_, i) => i !== idx))}
            />

            <div className="px-6 py-4 border-t border-[#F2E4D6] bg-[#FFFBF5] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="h-9 px-4 rounded-md border border-[#E6D2C0] bg-white font-semibold text-[#7A5644] hover:text-[#4A2A1C] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={importing || validRows.length === 0}
                onClick={handleSubmit}
                className="h-9 px-5 rounded-md bg-[#2A6E37] hover:bg-[#4A2A1C] text-white font-semibold cursor-pointer disabled:opacity-50"
              >
                {importing ? 'Importing...' : `Import ${validRows.length} Valid Rows`}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
