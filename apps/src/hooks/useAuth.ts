'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { setAdminSession, setCustomerToken } from '../lib/auth-storage';
import { queryKeys } from '../lib/query-keys';
import {
  type AuthResponse,
  type AuthUser,
  type LoginPayload,
  type OtpChallengeResponse,
  type RegisterPayload,
  type VerifyOtpPayload,
  getCurrentUser,
  googleAuth,
  loginAdmin,
  loginCustomer,
  registerCustomer,
  requestPasswordReset,
  resendOtp,
  resetPassword,
  verifyAdminOtp,
  verifyCustomerOtp,
  verifyMagicLink,
} from '../services/auth.service';

export type {
  AuthUser,
  AuthResponse,
  OtpChallengeResponse,
  LoginPayload,
  VerifyOtpPayload,
  RegisterPayload,
};

export function useCurrentUser(enabled: boolean) {
  return useQuery<AuthUser>({
    queryKey: queryKeys.auth.currentUser,
    enabled,
    queryFn: getCurrentUser,
  });
}

function persistCustomerSession(data: AuthResponse) {
  if (!data?.token || !data?.user) {
    throw new Error('Sign-in could not be completed. Please try again.');
  }
  if (data.user.role !== 'USER') {
    throw new Error('Administrator accounts must sign in through the Admin Portal.');
  }
  setCustomerToken(data.token);
}

function persistAdminSession(data: AuthResponse) {
  if (!data?.token || !data?.user) {
    throw new Error('Verification could not be completed. Please request a new code and try again.');
  }
  if (data.user.role !== 'ADMIN') {
    throw new Error('Access denied: Administrator privileges required.');
  }
  setAdminSession(data.token, data.user);
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation<AuthResponse, unknown, LoginPayload>({
    mutationFn: async (payload) => {
      const data = await loginCustomer(payload);
      persistCustomerSession(data);
      return data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.auth.currentUser, data.user);
    },
  });
}

export function useAdminLogin() {
  return useMutation<AuthResponse | OtpChallengeResponse, unknown, LoginPayload>({
    mutationFn: async (payload) => {
      const data = await loginAdmin(payload);
      if ('token' in data) {
        persistAdminSession(data);
      }
      return data;
    },
  });
}

export function useAdminVerifyOtp() {
  return useMutation<AuthResponse, unknown, VerifyOtpPayload>({
    mutationFn: async (payload) => {
      const data = await verifyAdminOtp(payload);
      persistAdminSession(data);
      return data;
    },
  });
}

export function useVerifyOtp() {
  const queryClient = useQueryClient();
  return useMutation<AuthResponse, unknown, VerifyOtpPayload>({
    mutationFn: async (payload) => {
      const data = await verifyCustomerOtp(payload);
      persistCustomerSession(data);
      return data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.auth.currentUser, data.user);
    },
  });
}

export function useResendOtp() {
  return useMutation<{ email: string; expiresInSeconds: number }, unknown, { email: string }>({
    mutationFn: resendOtp,
  });
}

export function useVerifyMagicLink() {
  const queryClient = useQueryClient();
  return useMutation<AuthResponse, unknown, { token: string }>({
    mutationFn: async (payload) => {
      const data = await verifyMagicLink(payload);
      persistCustomerSession(data);
      return data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.auth.currentUser, data.user);
    },
  });
}

export function useGoogleAuth() {
  const queryClient = useQueryClient();
  return useMutation<AuthResponse, unknown, { credential?: string; accessToken?: string }>({
    mutationFn: async (payload) => {
      const data = await googleAuth(payload);
      persistCustomerSession(data);
      return data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.auth.currentUser, data.user);
    },
  });
}

export function useRegister() {
  return useMutation<OtpChallengeResponse, unknown, RegisterPayload>({
    mutationFn: registerCustomer,
  });
}

export function useForgotPassword() {
  return useMutation<{ email: string; expiresInSeconds: number }, unknown, { email: string }>({
    mutationFn: requestPasswordReset,
  });
}

export function useResetPassword() {
  return useMutation<void, unknown, { email: string; otp: string; newPassword: string }>({
    mutationFn: resetPassword,
  });
}
