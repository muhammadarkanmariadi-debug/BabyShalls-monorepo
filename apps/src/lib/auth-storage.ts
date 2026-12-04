import { ADMIN_TOKEN_STORAGE_KEY, USER_TOKEN_STORAGE_KEY } from './axios';

export const ADMIN_USER_STORAGE_KEY = 'babyshalls_admin_user';
export const AUTH_CHANGED_EVENT = 'babyshalls-auth-changed';

export interface AdminSessionUser {
  name?: string;
  email?: string;
  role?: string;
}

function dispatchAuthChanged(): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
  } catch {
    // ignore event dispatch failure
  }
}

export function getCustomerToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(USER_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function hasCustomerToken(): boolean {
  return Boolean(getCustomerToken());
}

export function setCustomerToken(token: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(USER_TOKEN_STORAGE_KEY, token);
    dispatchAuthChanged();
  } catch {
    // ignore storage failure
  }
}

export function clearCustomerSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(USER_TOKEN_STORAGE_KEY);
    dispatchAuthChanged();
  } catch {
    // ignore storage failure
  }
}

export function getAdminToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function hasAdminToken(): boolean {
  return Boolean(getAdminToken());
}

export function getAdminUser(): AdminSessionUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ADMIN_USER_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AdminSessionUser;
  } catch {
    return null;
  }
}

export function setAdminSession(token: string, user?: AdminSessionUser): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, token);
    if (user) {
      window.localStorage.setItem(ADMIN_USER_STORAGE_KEY, JSON.stringify(user));
    }
    dispatchAuthChanged();
  } catch {
    // ignore storage failure
  }
}

export function clearAdminSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
    window.localStorage.removeItem(ADMIN_USER_STORAGE_KEY);
    dispatchAuthChanged();
  } catch {
    // ignore storage failure
  }
}

