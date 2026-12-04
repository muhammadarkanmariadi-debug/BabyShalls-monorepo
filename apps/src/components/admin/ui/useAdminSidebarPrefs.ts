'use client';

import { useCallback, useEffect, useState } from 'react';
import type React from 'react';

const SIDEBAR_PREFS_STORAGE_KEY = 'babyshalls_admin_sidebar_prefs';
export const DEFAULT_SIDEBAR_WIDTH = 264;
const MIN_SIDEBAR_WIDTH = 210;
const MAX_SIDEBAR_WIDTH = 380;
export const COLLAPSED_SIDEBAR_WIDTH = 72;
const COLLAPSE_SNAP_THRESHOLD = 150;

interface SidebarPrefs {
  collapsed: boolean;
  width: number;
}

export function useAdminSidebarPrefs() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(DEFAULT_SIDEBAR_WIDTH);
  const [isResizing, setIsResizing] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const raw = window.localStorage.getItem(SIDEBAR_PREFS_STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw) as Partial<SidebarPrefs>;
        if (typeof parsed.collapsed === 'boolean') {
          setCollapsed(parsed.collapsed);
        }
        if (typeof parsed.width === 'number' && Number.isFinite(parsed.width)) {
          setSidebarWidth(
            Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, Math.round(parsed.width)))
          );
        }
      } catch {
        // ignore invalid stored prefs
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const persistPrefs = useCallback((nextCollapsed: boolean, nextWidth: number) => {
    if (typeof window === 'undefined') return;
    try {
      const payload: SidebarPrefs = {
        collapsed: nextCollapsed,
        width: Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, Math.round(nextWidth))),
      };
      window.localStorage.setItem(SIDEBAR_PREFS_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      persistPrefs(next, sidebarWidth);
      return next;
    });
  }, [persistPrefs, sidebarWidth]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName?.toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
          return;
        }
        e.preventDefault();
        toggleCollapsed();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleCollapsed]);

  const handleStartResize = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsResizing(true);
    const prevCursor = document.body.style.cursor;
    const prevSelect = document.body.style.userSelect;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    let latestCollapsed = collapsed;
    let latestWidth = sidebarWidth;

    const onMouseMove = (moveEv: MouseEvent) => {
      const x = moveEv.clientX;
      if (x < COLLAPSE_SNAP_THRESHOLD) {
        latestCollapsed = true;
        setCollapsed(true);
      } else {
        latestCollapsed = false;
        latestWidth = Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, Math.round(x)));
        setCollapsed(false);
        setSidebarWidth(latestWidth);
      }
    };

    const onMouseUp = () => {
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevSelect;
      setIsResizing(false);
      persistPrefs(latestCollapsed, latestWidth);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const handleResetWidth = () => {
    setCollapsed(false);
    setSidebarWidth(DEFAULT_SIDEBAR_WIDTH);
    persistPrefs(false, DEFAULT_SIDEBAR_WIDTH);
  };

  return {
    mobileOpen,
    setMobileOpen,
    collapsed,
    sidebarWidth,
    isResizing,
    effectiveDesktopWidth: collapsed ? COLLAPSED_SIDEBAR_WIDTH : sidebarWidth,
    toggleCollapsed,
    handleStartResize,
    handleResetWidth,
  };
}

