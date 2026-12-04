'use client';

import React from 'react';
import { Copy, Edit2, ExternalLink, Link2, QrCode, Trash2 } from 'lucide-react';
import type { AdminShortlink } from '@/hooks/useAdminShortlinks';

interface ShortlinksTableProps {
  links: AdminShortlink[];
  onToggleActive: (item: AdminShortlink) => void;
  onCopy: (code: string) => void;
  onOpenQr: (item: AdminShortlink) => void;
  onEdit: (item: AdminShortlink) => void;
  onDelete: (item: AdminShortlink) => void;
}

export function ShortlinksTable({
  links,
  onToggleActive,
  onCopy,
  onOpenQr,
  onEdit,
  onDelete,
}: ShortlinksTableProps) {
  return (
    <div className="overflow-x-auto rounded-md border border-[#E6D2C0]">
      <table className="w-full text-left text-xs">
        <thead className="bg-[#FFFBF5] text-[#4A2A1C] font-semibold border-b border-[#E6D2C0]">
          <tr>
            <th className="py-3 px-3.5">Shortlink</th>
            <th className="py-3 px-3.5">Title &amp; Destination URL</th>
            <th className="py-3 px-3.5">Clicks</th>
            <th className="py-3 px-3.5">Status</th>
            <th className="py-3 px-3.5 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F2E4D6]">
          {links.map((item) => (
            <tr key={item.id} className="hover:bg-[#FFFBF5] transition-colors">
              <td className="py-3 px-3.5">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#DDF6F9] border border-[#8DDBE6] text-[#1F6B76] font-mono font-bold">
                  <Link2 className="w-3.5 h-3.5" />
                  <span>/babyshalls/{item.code}</span>
                </div>
              </td>
              <td className="py-3 px-3.5 max-w-xs">
                {item.title && <div className="font-bold text-[#4A2A1C]">{item.title}</div>}
                <div className="text-[11px] text-[#7A5644] truncate">{item.targetUrl}</div>
              </td>
              <td className="py-3 px-3.5 font-bold text-[#3F5FA0] tabular-nums">{item.clicks}</td>
              <td className="py-3 px-3.5">
                <button
                  type="button"
                  onClick={() => onToggleActive(item)}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${item.isActive
                      ? 'bg-[#DDF1E5] text-[#2A6E37] border border-[#82BC85]'
                      : 'bg-[#FDF0ED] text-[#C0392B] border border-[#F5C2B8]'
                    }`}
                >
                  {item.isActive ? 'Active' : 'Inactive'}
                </button>
              </td>
              <td className="py-3 px-3.5 text-right">
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onCopy(item.code)}
                    aria-label={`Copy shortlink ${item.code}`}
                    className="p-1.5 rounded-md border border-[#92B2F3] text-[#3F5FA0] hover:bg-[#E4ECFB] transition-colors cursor-pointer"
                    title="Copy Shortlink"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenQr(item)}
                    aria-label={`View QR code for ${item.code}`}
                    className="p-1.5 rounded-md border border-[#8DDBE6] text-[#1F6B76] hover:bg-[#DDF6F9] transition-colors cursor-pointer"
                    title="View QR Code"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(item)}
                    aria-label={`Edit shortlink ${item.code}`}
                    className="p-1.5 rounded-md border border-[#E6D2C0] text-[#4A2A1C] hover:bg-[#FFF6EA] transition-colors cursor-pointer"
                    title="Edit Shortlink"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <a
                    href={`/babyshalls/${item.code}`}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open /babyshalls/${item.code}`}
                    className="p-1.5 rounded-md border border-[#E6D2C0] text-[#7A5644] hover:bg-[#FFF6EA] transition-colors"
                    title="Open Shortlink"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => onDelete(item)}
                    aria-label={`Delete shortlink ${item.code}`}
                    className="p-1.5 rounded-md border border-[#FBA6B2] text-[#C0392B] hover:bg-[#FDF0ED] transition-colors cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

