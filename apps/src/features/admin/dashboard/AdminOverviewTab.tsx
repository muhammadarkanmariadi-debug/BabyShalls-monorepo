'use client';

import React from 'react';
import Link from 'next/link';
import { BookOpen, CalendarCheck, FileText, Package, Plus, ShoppingBag, Tag, Truck } from 'lucide-react';
import type { AdminStats } from '@/hooks/useAdminDashboard';
import { formatIDR } from '@/lib/utils';
import { SalesAnalyticsChart } from './SalesAnalyticsChart';

interface AdminOverviewTabProps {
  enabled: boolean;
  adminName: string;
  stats?: AdminStats;
  pendingOrdersCount: number;
  unpaidOrdersCount: number;
  lowStockCount: number;
  outOfStockCount: number;
  onSelectTab: (nextId: string, query?: Record<string, string>) => void;
}

export function AdminOverviewTab({
  enabled,
  adminName,
  stats,
  pendingOrdersCount,
  unpaidOrdersCount,
  lowStockCount,
  outOfStockCount,
  onSelectTab,
}: AdminOverviewTabProps) {
  const todoItems = [
    { label: 'Unpaid Orders', count: unpaidOrdersCount, sub: 'Awaiting Midtrans payment', onClick: () => onSelectTab('orders', { status: 'PENDING_PAYMENT' }) },
    { label: 'To Process & Ship', count: pendingOrdersCount, sub: 'Ready for packing / waybill', onClick: () => onSelectTab('orders', { status: 'TO_SHIP' }) },
    { label: 'Low Stock SKUs', count: lowStockCount, sub: '1–5 units remaining', onClick: () => onSelectTab('products', { stock: 'LOW_STOCK' }) },
    { label: 'Sold Out SKUs', count: outOfStockCount, sub: 'Restock or archive', onClick: () => onSelectTab('products', { stock: 'OUT_OF_STOCK' }) },
    { label: 'Book Requests', count: stats?.pendingBookRequests ?? 0, sub: 'Pending sourcing quotes', onClick: () => onSelectTab('requests') },
  ];

  return (
    <>
      <section className="bg-white border border-[#E6D2C0] rounded-md p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#7A5644]">
            Boutique Citraland Malang · Open Today 10:00 AM – 5:00 PM WIB
          </p>
          <h2 className="font-heading text-xl sm:text-2xl font-bold text-[#4A2A1C] tracking-tight">
            Welcome back, {adminName}
          </h2>
          <p className="text-xs sm:text-sm text-[#7A5644] leading-relaxed">
            You have{' '}
            <strong className="font-semibold text-[#4A2A1C]">
              {pendingOrdersCount} {pendingOrdersCount === 1 ? 'order' : 'orders'}
            </strong>{' '}
            to process,{' '}
            <strong className="font-semibold text-[#4A2A1C]">
              {stats?.totalEventRegistrations ?? 0} workshop registrations
            </strong>
            , and{' '}
            <strong className="font-semibold text-[#4A2A1C]">
              {stats?.totalBookRequests ?? 0} book requests
            </strong>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href="/admin/products/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold rounded-md transition-colors"
          >
            <Plus size={14} />
            <span>Add Product</span>
          </Link>
          <button
            type="button"
            onClick={() => onSelectTab('orders', { status: 'TO_SHIP' })}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-[#FFFBF5] border border-[#E6D2C0] hover:border-[#B05A26] text-xs font-semibold text-[#4A2A1C] rounded-md transition-colors cursor-pointer"
          >
            <Truck size={14} className="text-[#B05A26]" />
            <span>To Process ({pendingOrdersCount})</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('workshops')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-[#FFFBF5] border border-[#E6D2C0] hover:border-[#B05A26] text-xs font-semibold text-[#4A2A1C] rounded-md transition-colors cursor-pointer"
          >
            <CalendarCheck size={14} className="text-[#B05A26]" />
            <span>Workshops</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('cms')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-[#FFFBF5] border border-[#E6D2C0] hover:border-[#B05A26] text-xs font-semibold text-[#4A2A1C] rounded-md transition-colors cursor-pointer"
          >
            <FileText size={14} className="text-[#B05A26]" />
            <span>Edit CMS</span>
          </button>
        </div>
      </section>

      <section
        aria-label="Operational to-do list"
        className="bg-white border border-[#E6D2C0] rounded-md shadow-xs overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-[#F2E4D6] flex items-center justify-between">
          <div>
            <h3 className="font-heading text-sm font-bold text-[#4A2A1C]">To-Do List</h3>
            <p className="text-[11px] text-[#7A5644]">
              Operational queues requiring immediate attention in Citraland Malang
            </p>
          </div>
          <span className="text-[11px] font-semibold text-[#7A5644] hidden sm:inline">
            Click any counter to open filtered queue
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#F2E4D6]">
          {todoItems.map((todo) => (
            <button
              key={todo.label}
              type="button"
              onClick={todo.onClick}
              className="p-4 text-center hover:bg-[#FFFBF5] transition-colors cursor-pointer group"
            >
              <div
                className={`font-heading text-2xl font-bold tabular-nums leading-none ${
                  todo.count > 0
                    ? 'text-[#B05A26]'
                    : 'text-[#4A2A1C] group-hover:text-[#B05A26]'
                }`}
              >
                {todo.count}
              </div>
              <div className="text-xs font-semibold text-[#4A2A1C] mt-2">{todo.label}</div>
              <div className="text-[11px] text-[#7A5644] mt-0.5">{todo.sub}</div>
            </button>
          ))}
        </div>
      </section>

      <section
        aria-label="Key store metrics"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4"
      >
        <KpiCard label="Total Revenue" value={formatIDR(stats?.totalRevenue ?? 0)} caption="Paid store transactions" icon={Tag} highlightValue onClick={() => onSelectTab('orders')} />
        <KpiCard label="Total Orders" value={String(stats?.totalOrders ?? 0)} caption={`${pendingOrdersCount} pending fulfillment`} icon={ShoppingBag} onClick={() => onSelectTab('orders')} />
        <KpiCard label="Total Products" value={String(stats?.totalProducts ?? 0)} caption="Active catalog SKUs" icon={Package} onClick={() => onSelectTab('products')} />
        <KpiCard label="Workshop Seats" value={String(stats?.totalEventRegistrations ?? 0)} caption="Registered participants" icon={CalendarCheck} onClick={() => onSelectTab('workshops')} />
        <KpiCard label="Book Requests" value={String(stats?.totalBookRequests ?? 0)} caption={`${stats?.pendingBookRequests ?? 0} pending review`} icon={BookOpen} onClick={() => onSelectTab('requests')} />
      </section>

      <SalesAnalyticsChart enabled={enabled} />
    </>
  );
}

interface KpiCardProps {
  label: string;
  value: string;
  caption: string;
  icon: React.ComponentType<{ className?: string; size?: number }>;
  highlightValue?: boolean;
  onClick?: () => void;
}

function KpiCard({
  label,
  value,
  caption,
  icon: Icon,
  highlightValue = false,
  onClick,
}: KpiCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left bg-white border border-[#E6D2C0] hover:border-[#B05A26] rounded-md p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-3 transition-colors cursor-pointer"
    >
      <div className="flex items-center justify-between gap-2 w-full">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#7A5644]">
          {label}
        </span>
        <div className="w-8 h-8 rounded-md bg-[#FFF6EA] text-[#B05A26] flex items-center justify-center shrink-0">
          <Icon size={16} />
        </div>
      </div>

      <div>
        <span
          className={`font-heading text-xl sm:text-2xl font-bold block leading-tight tabular-nums ${
            highlightValue ? 'text-[#B05A26]' : 'text-[#4A2A1C]'
          }`}
        >
          {value}
        </span>
        <p className="text-xs text-[#7A5644] mt-1.5">{caption}</p>
      </div>
    </button>
  );
}

