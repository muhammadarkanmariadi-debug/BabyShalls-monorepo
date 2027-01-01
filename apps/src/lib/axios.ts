import axios from 'axios';

export const ADMIN_TOKEN_STORAGE_KEY = 'babyshalls_admin_token';
export const USER_TOKEN_STORAGE_KEY = 'babyshalls_user_token';

export const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const reqUrl = (config.url || '').toLowerCase();
    const isAdminAuthEndpoint = reqUrl.startsWith('/auth/admin');
    const isAdminEndpoint =
      reqUrl === '/admin' || reqUrl.startsWith('/admin/') || isAdminAuthEndpoint;
    const isAdminPage = window.location.pathname.startsWith('/admin');

    const adminToken = window.localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY);
    const userToken = window.localStorage.getItem(USER_TOKEN_STORAGE_KEY);

    // Strictly isolate admin and customer tokens (never cross-fallback)
    const token = isAdminEndpoint || isAdminPage ? adminToken : userToken;

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

interface ApiErrorPayload {
  error?: string;
  message?: string;
  code?: string;
  fieldErrors?: Record<string, string>;
  details?: Array<{ field?: string; message?: string }>;
}

export function extractApiFieldErrors(error: unknown): Record<string, string> {
  if (!axios.isAxiosError(error)) return {};
  const data = error.response?.data as ApiErrorPayload | undefined;
  if (data?.fieldErrors && typeof data.fieldErrors === 'object') {
    return data.fieldErrors;
  }
  if (Array.isArray(data?.details)) {
    const map: Record<string, string> = {};
    for (const item of data.details) {
      if (item.field && item.message && !map[item.field]) {
        map[item.field] = item.message;
      }
    }
    return map;
  }
  return {};
}

export function extractApiError(error: unknown, fallback = 'An unexpected server error occurred.'): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      if (error.code === 'ECONNABORTED') {
        return 'Server request timed out. Please try again.';
      }
      return 'Unable to connect to the server. Please check your internet connection.';
    }

    const data = error.response.data as ApiErrorPayload | undefined;
    if (data?.error && typeof data.error === 'string') {
      return data.error;
    }
    if (data?.message && typeof data.message === 'string') {
      return data.message;
    }
    if (Array.isArray(data?.details) && data.details[0]?.message) {
      return data.details[0].message;
    }

    const status = error.response.status;
    if (status === 401) return 'Your session has expired. Please sign in again.';
    if (status === 403) return 'You do not have permission to perform this action.';
    if (status === 404) return 'The requested resource was not found.';
    if (status === 409) return 'A conflict occurred with an existing or in-progress request.';
    if (status === 413) return 'The submitted payload or file exceeds the maximum allowed size.';
    if (status === 429) return 'Too many requests. Please wait a moment and try again.';
    if (status >= 500) return 'A server error occurred. Please try again shortly.';

    return error.message || fallback;
  }
  if (error instanceof TypeError) {
    return fallback;
  }
  if (error instanceof Error) {
    return error.message || fallback;
  }
  return fallback;
}
