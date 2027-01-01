import { apiClient } from '../lib/axios';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
  phone?: string | null;
  parentName?: string | null;
  childName?: string | null;
  childAge?: string | null;
  emailOptIn?: boolean;
  role: 'USER' | 'ADMIN';
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface OtpChallengeResponse {
  requiresOtp: boolean;
  email: string;
  expiresInSeconds: number;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface VerifyOtpPayload {
  email: string;
  otp: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  phone?: string;
  parentName?: string;
  childName?: string;
  childAge?: string;
  emailOptIn?: boolean;
}

export async function getCurrentUser(): Promise<AuthUser> {
  const response = await apiClient.get<{ success: boolean; data: AuthUser }>('/auth/me');
  return response.data.data;
}

export async function loginCustomer(payload: LoginPayload): Promise<AuthResponse> {
  const response = await apiClient.post<{ success: boolean; data: AuthResponse }>('/auth/login', payload);
  return response.data.data;
}

export async function loginAdmin(payload: LoginPayload): Promise<AuthResponse | OtpChallengeResponse> {
  const response = await apiClient.post<{
    success: boolean;
    data: AuthResponse | OtpChallengeResponse;
  }>('/auth/admin/login', payload);
  return response.data.data;
}

export async function verifyAdminOtp(payload: VerifyOtpPayload): Promise<AuthResponse> {
  const response = await apiClient.post<{ success: boolean; data: AuthResponse }>(
    '/auth/admin/verify-otp',
    payload
  );
  return response.data.data;
}

export async function verifyCustomerOtp(payload: VerifyOtpPayload): Promise<AuthResponse> {
  const response = await apiClient.post<{ success: boolean; data: AuthResponse }>(
    '/auth/verify-otp',
    payload
  );
  return response.data.data;
}

export async function resendOtp(payload: {
  email: string;
}): Promise<{ email: string; expiresInSeconds: number }> {
  const response = await apiClient.post<{
    success: boolean;
    data: { email: string; expiresInSeconds: number };
  }>('/auth/resend-otp', payload);
  return response.data.data;
}

export async function verifyMagicLink(payload: { token: string }): Promise<AuthResponse> {
  const response = await apiClient.post<{ success: boolean; data: AuthResponse }>(
    '/auth/verify-magic-link',
    payload
  );
  return response.data.data;
}

export async function registerCustomer(payload: RegisterPayload): Promise<OtpChallengeResponse> {
  const response = await apiClient.post<{ success: boolean; data: OtpChallengeResponse }>(
    '/auth/register',
    payload
  );
  return response.data.data;
}

export async function googleAuth(payload: {
  credential?: string;
  accessToken?: string;
}): Promise<AuthResponse> {
  const response = await apiClient.post<{ success: boolean; data: AuthResponse }>(
    '/auth/google',
    payload
  );
  return response.data.data;
}

export async function requestPasswordReset(payload: {
  email: string;
}): Promise<{ email: string; expiresInSeconds: number }> {
  const response = await apiClient.post<{
    success: boolean;
    data?: { email: string; expiresInSeconds: number };
  }>('/auth/forgot-password', payload);
  return (
    response.data.data ?? {
      email: payload.email.trim().toLowerCase(),
      expiresInSeconds: 300,
    }
  );
}

export async function resetPassword(payload: {
  email: string;
  otp: string;
  newPassword: string;
}): Promise<void> {
  await apiClient.post('/auth/reset-password', payload);
}

