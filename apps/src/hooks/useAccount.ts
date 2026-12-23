'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { setCustomerToken } from '../lib/auth-storage';
import { queryKeys } from '../lib/query-keys';
import {
  type AccountProfile,
  type UpdateAccountProfilePayload,
  type AccountAddress,
  type AccountOrderItem,
  type AccountOrder,
  type AccountTicket,
  type AccountBookRequest,
  type OrderTrackingHistoryItem,
  type OrderTrackingData,
  fetchAccountProfile,
  updateAccountProfile,
  changeAccountPassword,
  requestEmailChange,
  verifyEmailChange,
  fetchAccountAddresses,
  createAccountAddress,
  updateAccountAddress,
  deleteAccountAddress,
  fetchOrderTracking,
  fetchAccountOrders,
  fetchAccountTickets,
  fetchAccountBookRequests,
  fetchAccountWishlist,
  updateAccountWishlist,
  requestOrderSnapToken,
  payEventTicket,
} from '../services/account.service';

export type {
  AccountProfile,
  UpdateAccountProfilePayload,
  AccountAddress,
  AccountOrderItem,
  AccountOrder,
  AccountTicket,
  AccountBookRequest,
  OrderTrackingHistoryItem,
  OrderTrackingData,
};

export function useAccountProfile(enabled: boolean) {
  return useQuery<AccountProfile>({
    queryKey: queryKeys.account.profile,
    enabled,
    queryFn: fetchAccountProfile,
  });
}

export function useUpdateAccountProfile() {
  const qc = useQueryClient();
  return useMutation<AccountProfile, unknown, UpdateAccountProfilePayload>({
    mutationFn: updateAccountProfile,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.account.profile });
      void qc.invalidateQueries({ queryKey: queryKeys.auth.currentUser });
    },
  });
}

export function useChangeAccountPassword() {
  return useMutation<void, unknown, { currentPassword: string; newPassword: string }>({
    mutationFn: changeAccountPassword,
  });
}

export function useRequestEmailChange() {
  return useMutation<
    { newEmail: string; expiresInSeconds: number; previewOtp?: string },
    unknown,
    { newEmail: string; currentPassword: string }
  >({
    mutationFn: requestEmailChange,
  });
}

export function useVerifyEmailChange() {
  const qc = useQueryClient();
  return useMutation<
    { token: string; user: AccountProfile },
    unknown,
    { newEmail: string; otp: string }
  >({
    mutationFn: async (payload) => {
      const data = await verifyEmailChange(payload);
      if (data.token) {
        setCustomerToken(data.token);
      }
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.account.profile });
      void qc.invalidateQueries({ queryKey: queryKeys.auth.currentUser });
    },
  });
}

export function useAccountAddresses(enabled: boolean) {
  return useQuery<AccountAddress[]>({
    queryKey: queryKeys.account.addresses,
    enabled,
    queryFn: fetchAccountAddresses,
  });
}

export function useCreateAccountAddress() {
  const qc = useQueryClient();
  return useMutation<AccountAddress, unknown, Omit<AccountAddress, 'id'>>({
    mutationFn: createAccountAddress,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.account.addresses });
    },
  });
}

export function useUpdateAccountAddress() {
  const qc = useQueryClient();
  return useMutation<AccountAddress, unknown, { id: string } & Partial<Omit<AccountAddress, 'id'>>>({
    mutationFn: ({ id, ...payload }) => updateAccountAddress(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.account.addresses });
    },
  });
}

export function useDeleteAccountAddress() {
  const qc = useQueryClient();
  return useMutation<void, unknown, string>({
    mutationFn: deleteAccountAddress,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.account.addresses });
    },
  });
}

export function useOrderTracking(orderNumber: string | null, enabled = true) {
  return useQuery<OrderTrackingData>({
    queryKey: queryKeys.account.orderTracking(orderNumber),
    enabled: Boolean(orderNumber) && enabled,
    queryFn: () => fetchOrderTracking(orderNumber!),
  });
}

export function useAccountOrders(enabled: boolean) {
  return useQuery<AccountOrder[]>({
    queryKey: queryKeys.account.orders,
    enabled,
    queryFn: fetchAccountOrders,
  });
}

export function useAccountTickets(enabled: boolean) {
  return useQuery<AccountTicket[]>({
    queryKey: queryKeys.account.tickets,
    enabled,
    queryFn: fetchAccountTickets,
  });
}

export function useAccountBookRequests(enabled: boolean) {
  return useQuery<AccountBookRequest[]>({
    queryKey: queryKeys.account.bookRequests,
    enabled,
    queryFn: fetchAccountBookRequests,
  });
}

export function useAccountWishlist(enabled: boolean) {
  return useQuery<string[]>({
    queryKey: queryKeys.account.wishlist,
    enabled,
    queryFn: fetchAccountWishlist,
  });
}

export function useUpdateAccountWishlist() {
  const qc = useQueryClient();
  return useMutation<{ count: number }, unknown, string[]>({
    mutationFn: updateAccountWishlist,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.account.wishlist });
    },
  });
}

export function useOrderSnapToken() {
  return useMutation<
    {
      orderNumber: string;
      paymentGateway?: 'ipaymu' | 'midtrans' | string | null;
      snapToken: string;
      redirectUrl: string;
    },
    unknown,
    string
  >({
    mutationFn: requestOrderSnapToken,
  });
}

export function usePayEventTicket() {
  return useMutation<
    {
      registrationId: string;
      finalAmount: number;
      paymentGateway?: 'ipaymu' | 'midtrans' | string | null;
      snapToken: string;
      redirectUrl: string;
    },
    unknown,
    string
  >({
    mutationFn: payEventTicket,
  });
}
