'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  type AdminSessionUser,
  clearAdminSession,
  clearCustomerSession,
  getAdminToken,
  getAdminUser,
  getCustomerToken,
} from '../lib/auth-storage';
import { queryKeys } from '../lib/query-keys';

export function useAdminGuard(options?: { redirectTo?: string }) {
  const redirectTo = options?.redirectTo ?? '/admin/login';
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isReady, setIsReady] = useState(false);
  const [adminUser, setAdminUser] = useState<AdminSessionUser | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let cancelled = false;
    const token = getAdminToken();
    if (!token) {
      router.replace(redirectTo);
      return;
    }

    const parsed = getAdminUser();
    if (parsed && parsed.role && parsed.role !== 'ADMIN') {
      clearAdminSession();
      queryClient.removeQueries({ queryKey: queryKeys.admin.all });
      router.replace(redirectTo);
      return;
    }

    queueMicrotask(() => {
      if (cancelled) return;
      setAdminUser(parsed || { name: 'Admin', role: 'ADMIN' });
      setIsReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [router, redirectTo, queryClient]);

  const logout = useCallback(() => {
    clearAdminSession();
    queryClient.removeQueries({ queryKey: queryKeys.admin.all });
    setIsReady(false);
    setAdminUser(null);
    router.replace(redirectTo);
  }, [queryClient, router, redirectTo]);

  return { isReady, adminUser, logout };
}

export function useCustomerGuard(options?: { redirectTo?: string }) {
  const redirectTo = options?.redirectTo ?? '/login';
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAuthChecked, setIsAuthChecked] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let cancelled = false;
    const token = getCustomerToken();
    if (!token) {
      router.replace(redirectTo);
      return;
    }
    queueMicrotask(() => {
      if (cancelled) return;
      setIsAuthenticated(true);
      setIsAuthChecked(true);
    });
    return () => {
      cancelled = true;
    };
  }, [router, redirectTo]);

  const clearCustomerCache = useCallback(() => {
    clearCustomerSession();
    queryClient.removeQueries({ queryKey: queryKeys.account.all });
    queryClient.removeQueries({ queryKey: queryKeys.auth.currentUser });
    setIsAuthenticated(false);
  }, [queryClient]);

  const logout = useCallback(
    (target = '/login') => {
      clearCustomerCache();
      router.replace(target);
    },
    [clearCustomerCache, router]
  );

  const clearExpiredSession = useCallback(
    (target = redirectTo) => {
      clearCustomerCache();
      router.replace(target);
    },
    [clearCustomerCache, router, redirectTo]
  );

  return {
    isAuthenticated,
    isAuthChecked,
    logout,
    clearExpiredSession,
  };
}

