"use client";

import React from "react";
import { Calendar, Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useAdminI18n } from "@/features/admin/i18n/AdminPreferencesContext";
import { useAdminSidebarPrefs } from "./useAdminSidebarPrefs";
import { AdminSidebarNav } from "./AdminSidebarNav";
import { AdminPreferencesControls } from "./AdminPreferencesControls";

export type NavItemTheme =
  | "terracotta"
  | "blue"
  | "yellow"
  | "purple"
  | "teal"
  | "green"
  | "pink";

export interface AdminNavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string; size?: number }>;
  badge?: string | number;
  group?: string;
  theme?: NavItemTheme;
  badgeTheme?: "yellow" | "teal" | "blue" | "pink" | "green" | "terracotta";
}

interface AdminShellProps {
  navItems: AdminNavItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  pageTitle: string;
  adminName?: string;
  adminEmail?: string;
  onLogout: () => void;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

export function AdminShell({
  navItems,
  activeTab,
  onSelectTab,
  pageTitle,
  adminName = "Admin",
  adminEmail = "ADMIN",
  onLogout,
  headerActions,
  children,
}: AdminShellProps) {
  const { t, dateLocale } = useAdminI18n();
  const {
    mobileOpen,
    setMobileOpen,
    collapsed,
    isResizing,
    effectiveDesktopWidth,
    toggleCollapsed,
    handleStartResize,
    handleResetWidth,
  } = useAdminSidebarPrefs();

  const todayLabel = new Date().toLocaleDateString(dateLocale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="min-h-screen bg-white text-[#4A2A1C] flex font-sans">
      <aside
        style={{ width: `${effectiveDesktopWidth}px` }}
        className={`hidden lg:block shrink-0 sticky top-0 h-screen relative ${
          isResizing ? "" : "transition-[width] duration-200 ease-out"
        }`}
      >
        <AdminSidebarNav
          navItems={navItems}
          activeTab={activeTab}
          onSelectTab={onSelectTab}
          onCloseMobile={() => setMobileOpen(false)}
          onToggleCollapse={toggleCollapsed}
          onLogout={onLogout}
          isCollapsedDesktop={collapsed}
          isMobile={false}
        />

        <div
          role="separator"
          aria-orientation="vertical"
          aria-label={t("shell.resizeHint")}
          title={t("shell.resizeHint")}
          onMouseDown={handleStartResize}
          onDoubleClick={handleResetWidth}
          className="hidden lg:block absolute top-0 -right-1 bottom-0 w-2 cursor-col-resize z-20 group"
        >
          <div
            className={`mx-auto w-[2px] h-full transition-colors ${
              isResizing
                ? "bg-[#B05A26]"
                : "bg-transparent group-hover:bg-[#B05A26]/60"
            }`}
          />
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#4A2A1C]/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-[264px] max-w-[82vw] h-full z-10">
            <AdminSidebarNav
              navItems={navItems}
              activeTab={activeTab}
              onSelectTab={onSelectTab}
              onCloseMobile={() => setMobileOpen(false)}
              onToggleCollapse={toggleCollapsed}
              onLogout={onLogout}
              isCollapsedDesktop={false}
              isMobile={true}
            />
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="min-h-[70px] bg-white border-b border-[#F2E4D6] px-4 sm:px-8 py-2.5 flex items-center justify-between gap-3 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-md border border-[#E6D2C0] text-[#4A2A1C] hover:bg-[#FFFBF5] cursor-pointer"
              aria-label={t("shell.openMenu")}
            >
              <Menu className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={toggleCollapsed}
              className="hidden lg:inline-flex p-2 rounded-md border border-[#E6D2C0] text-[#4A2A1C] hover:bg-[#FFFBF5] hover:border-[#B05A26] cursor-pointer transition-colors"
              aria-expanded={!collapsed}
              aria-label={collapsed ? t("shell.expandSidebar") : t("shell.collapseSidebar")}
              title={
                collapsed
                  ? `${t("shell.expandSidebar")} (Ctrl+B)`
                  : `${t("shell.collapseSidebar")} (Ctrl+B)`
              }
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4 text-[#B05A26]" />
              ) : (
                <PanelLeftClose className="w-4 h-4 text-[#7A5644]" />
              )}
            </button>
            <div className="min-w-0">
              <h1 className="font-heading text-xl sm:text-2xl font-bold text-[#4A2A1C] tracking-tight truncate">
                {pageTitle}
              </h1>
              <p className="text-xs text-[#7A5644] hidden sm:block truncate">
                {t("shell.adminSubtitle")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {headerActions}
            <div className="hidden md:flex items-center">
              <AdminPreferencesControls />
            </div>
            <div className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#E6D2C0] bg-[#FFFBF5] text-xs font-medium text-[#4A2A1C]">
              <Calendar className="w-3.5 h-3.5 text-[#B05A26]" />
              <span>{todayLabel}</span>
            </div>
            <div className="flex items-center gap-2 pl-2 border-l border-[#F2E4D6]">
              <div className="w-8 h-8 rounded-md bg-[#FBE6D8] border border-[#EFA27A] text-[#B05A26] text-xs font-bold flex items-center justify-center">
                {adminName.slice(0, 2).toUpperCase()}
              </div>
              <div className="hidden xl:block text-left leading-tight">
                <p className="text-xs font-semibold text-[#4A2A1C] max-w-[120px] truncate">
                  {adminName}
                </p>
                <p className="text-xs text-[#7A5644] max-w-[140px] truncate">
                  {adminEmail || t("shell.administrator")}
                </p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1320px] w-full mx-auto space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
}
