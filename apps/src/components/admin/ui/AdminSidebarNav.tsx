'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { LogOut, PanelLeftClose, PanelLeftOpen, Store, X } from 'lucide-react';
import { useAdminI18n } from '@/features/admin/i18n/AdminPreferencesContext';
import type { AdminNavItem } from './AdminShell';
import { AdminPreferencesControls } from './AdminPreferencesControls';

interface AdminSidebarNavProps {
  navItems: AdminNavItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  onCloseMobile: () => void;
  onToggleCollapse: () => void;
  onLogout: () => void;
  isCollapsedDesktop: boolean;
  isMobile: boolean;
}

export function AdminSidebarNav({
  navItems,
  activeTab,
  onSelectTab,
  onCloseMobile,
  onToggleCollapse,
  onLogout,
  isCollapsedDesktop,
  isMobile,
}: AdminSidebarNavProps) {
  const { t } = useAdminI18n();

  return (
    <div className="flex flex-col h-full bg-white border-r border-[#F2E4D6]">
      <div
        className={`h-[70px] border-b border-[#F2E4D6] bg-white flex items-center ${
          isCollapsedDesktop ? 'justify-center px-2 gap-1' : 'justify-between px-4'
        }`}
      >
        <Link
          href="/admin?tab=dashboard"
          className={`flex items-center gap-2.5 min-w-0 ${isCollapsedDesktop ? 'justify-center' : ''}`}
          title="BabyShalls Admin Dashboard"
        >
          <div className="relative w-8 h-8 shrink-0">
            <Image
              src="/images/brand/babyshalls-logo.webp"
              alt="BabyShalls"
              fill
              sizes="32px"
              className="object-contain"
            />
          </div>
          {!isCollapsedDesktop && (
            <div className="min-w-0">
              <p className="font-heading text-sm font-bold text-[#4A2A1C] leading-tight truncate">
                BabyShalls
              </p>
              <p className="text-[0.6875rem] font-medium text-[#7A5644] truncate">
                {t('shell.sidebarBrandSub')}
              </p>
            </div>
          )}
        </Link>

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-md text-[#7A5644] hover:bg-[#FFF6EA] cursor-pointer"
            aria-label={t('shell.closeMenu')}
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-expanded={!isCollapsedDesktop}
            aria-label={isCollapsedDesktop ? t('shell.expandSidebar') : t('shell.collapseSidebar')}
            title={
              isCollapsedDesktop
                ? `${t('shell.expandSidebar')} (Ctrl+B)`
                : `${t('shell.collapseSidebar')} (Ctrl+B)`
            }
            className="hidden lg:inline-flex p-1.5 rounded-md text-[#7A5644] hover:text-[#B05A26] hover:bg-[#FFFBF5] cursor-pointer shrink-0 transition-colors"
          >
            {isCollapsedDesktop ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        )}
      </div>

      <nav
        className={`flex-1 py-2 space-y-1 overflow-y-auto ${isCollapsedDesktop ? 'px-2' : 'px-3'}`}
        aria-label="Admin Navigation"
      >
        {navItems.map((item, idx) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          const prevItem = navItems[idx - 1];
          const isNewGroup = item.group && (!prevItem || prevItem.group !== item.group);
          const hasBadge = item.badge !== undefined && Number(item.badge) > 0;

          return (
            <React.Fragment key={item.id}>
              {isNewGroup &&
                (isCollapsedDesktop ? (
                  <div className="border-t border-[#F2E4D6] my-2 mx-2" />
                ) : (
                  <div className="text-[0.6875rem] font-bold text-[#7A5644] tracking-[0.06em] uppercase pt-4 pb-1.5 px-3 truncate">
                    {item.group}
                  </div>
                ))}
              <button
                type="button"
                title={isCollapsedDesktop ? item.label : undefined}
                aria-label={item.label}
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center ${
                  isCollapsedDesktop ? 'justify-center px-2 py-2.5' : 'justify-between gap-2.5 px-3.5 py-2.5'
                } rounded-md text-[0.8125rem] transition-colors cursor-pointer relative ${
                  active
                    ? 'bg-[#FBE6D8] text-[#8E431A] border-l-2 border-[#B05A26] font-semibold'
                    : 'text-[#4A2A1C] hover:bg-[#FFFBF5] hover:text-[#B05A26] font-normal'
                }`}
              >
                <span className={`flex items-center min-w-0 ${isCollapsedDesktop ? 'justify-center' : 'gap-2.5'}`}>
                  <Icon
                    className={`w-4 h-4 shrink-0 ${active ? 'text-[#B05A26]' : 'text-[#7A5644]'}`}
                  />
                  {!isCollapsedDesktop && <span className="truncate">{item.label}</span>}
                </span>

                {hasBadge &&
                  (isCollapsedDesktop ? (
                    <span
                      aria-hidden="true"
                      className="w-2 h-2 rounded-full bg-[#B05A26] absolute top-2 right-2"
                    />
                  ) : (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[0.6875rem] font-bold shrink-0 ${
                        active
                          ? 'bg-[#B05A26] text-white'
                          : 'bg-[#FFF6EA] text-[#7A5644] border border-[#E6D2C0]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  ))}
              </button>
            </React.Fragment>
          );
        })}
      </nav>

      <div className="p-2.5 border-t border-[#F2E4D6] bg-white space-y-1.5">
        {isMobile && (
          <div className="px-1.5 pb-1.5 border-b border-[#F2E4D6]">
            <AdminPreferencesControls compact />
          </div>
        )}
        <Link
          href="/"
          target="_blank"
          title={isCollapsedDesktop ? t('shell.viewStore') : undefined}
          aria-label={t('shell.viewStore')}
          className={`w-full flex items-center ${
            isCollapsedDesktop ? 'justify-center px-2 py-2' : 'gap-2.5 px-3.5 py-2'
          } rounded-md text-[0.8125rem] font-medium text-[#4A2A1C] hover:bg-[#FFFBF5] hover:text-[#B05A26] transition-colors`}
        >
          <Store className="w-4 h-4 text-[#B05A26] shrink-0" />
          {!isCollapsedDesktop && <span className="truncate">{t('shell.viewStore')}</span>}
        </Link>
        <button
          type="button"
          onClick={onLogout}
          title={isCollapsedDesktop ? t('shell.signOut') : undefined}
          aria-label={t('shell.signOut')}
          className={`w-full flex items-center ${
            isCollapsedDesktop ? 'justify-center px-2 py-2' : 'gap-2.5 px-3.5 py-2'
          } rounded-md text-[0.8125rem] font-medium text-[#C0392B] hover:bg-[#FDF0ED] transition-colors cursor-pointer`}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!isCollapsedDesktop && <span className="truncate">{t('shell.signOut')}</span>}
        </button>
      </div>
    </div>
  );
}
