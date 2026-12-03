'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, USER_TOKEN_STORAGE_KEY } from '../lib/axios';

export interface AccountProfile {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
  phone: string | null;
  parentName?: string | null;
  childName?: string | null;
  childAge?: string | null;
  emailOptIn?: boolean;
  role: 'USER' | 'ADMIN';
  createdAt?: string;
}

export interface AccountAddress {
  id: string;
  label: string;
  receiverName: string;
  receiverPhone: string;
  streetAddress: string;
  city: string;
  subdistrict: string;
  postalCode: string;
  isDefault: boolean;
}

export interface AccountOrderItem {
  id: string;
  productId: string;
  price: number;
  quantity: number;
  product: {
    id: string;
    name: string;
    slug: string;
    images: string[] | unknown;
  };
}

export interface AccountOrder {
  id: string;
  orderNumber: string;
  totalAmount: number;
  discountAmount: number;
  couponCode: string | null;
  shippingCost: number;
  grandTotal: number;
  status: 'PENDING_PAYMENT' | 'PAID' | 'PROCESSING' | 'SHIPPED' | 'COMPLETED' | 'CANCELLED';
  snapToken?: string | null;
  courierCode: string | null;
  courierService: string | null;
  waybillNumber: string | null;
  shippingAddress: {
    recipientName?: string;
    phone?: string;
    address?: string;
    city?: string;
  };
  items: AccountOrderItem[];
  createdAt: string;
}

export interface AccountTicket {
  id: string;
  eventId: string;
  participantName: string;
  childName: string;
  childAge: string;
  whatsappNumber: string;
  ticketQuantity: number;
  ticketCode: string | null;
  paymentStatus: string;
  status: string;
  createdAt: string;
  event: {
    id: string;
    title: string;
    slug: string;
    eventDate: string;
    timeString: string;
    location: string;
    price: number;
    bannerImage?: string | null;
    category?: string | null;
  } | null;
}

export interface AccountBookRequest {
  id: string;
  customerName: string | null;
  email: string | null;
  title: string;
  authorPublisher: string | null;
  notes: string | null;
  referenceImageUrl: string | null;
  whatsappNumber: string;
  status: string;
  adminNotes: string | null;
  createdAt: string;
}

export function useAccountProfile(enabled: boolean) {
  return useQuery<AccountProfile>({
    queryKey: ['account-profile'],
    enabled,
    queryFn: async () => {
      const res = await apiClient.get<{ success: boolean; data: AccountProfile }>('/account/profile');
      return res.data.data;
    },
  });
}

export function useUpdateAccountProfile() {
  const qc = useQueryClient();
  return useMutation<
    AccountProfile,
    unknown,
    {
      name: string;
      avatarUrl?: string | null;
      phone?: string | null;
      parentName?: string | null;
      childName?: string | null;
      childAge?: string | null;
      emailOptIn?: boolean;
    }
  >({
    mutationFn: async (payload) => {
      const res = await apiClient.patch<{ success: boolean; data: AccountProfile }>('/account/profile', payload);
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['account-profile'] });
      qc.invalidateQueries({ queryKey: ['current-user'] });
    },
  });
}

export function useChangeAccountPassword() {
  return useMutation<void, unknown, { currentPassword: string; newPassword: string }>({
    mutationFn: async (payload) => {
      await apiClient.patch('/account/password', payload);
    },
  });
}

export function useRequestEmailChange() {
  return useMutation<
    { newEmail: string; expiresInSeconds: number; previewOtp?: string },
    unknown,
    { newEmail: string; currentPassword: string }
  >({
    mutationFn: async (payload) => {
      const res = await apiClient.post<{
        success: boolean;
        data: { newEmail: string; expiresInSeconds: number; previewOtp?: string };
      }>('/account/email/request-change', payload);
      return res.data.data;
    },
  });
}

export function useVerifyEmailChange() {
  const qc = useQueryClient();
  return useMutation<{ token: string; user: AccountProfile }, unknown, { newEmail: string; otp: string }>({
    mutationFn: async (payload) => {
      const res = await apiClient.post<{
        success: boolean;
        data: { token: string; user: AccountProfile };
      }>('/account/email/verify-change', payload);
      if (typeof window !== 'undefined' && res.data.data.token) {
        window.localStorage.setItem(USER_TOKEN_STORAGE_KEY, res.data.data.token);
      }
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['account-profile'] });
      qc.invalidateQueries({ queryKey: ['current-user'] });
    },
  });
}

export function useAccountAddresses(enabled: boolean) {
  return useQuery<AccountAddress[]>({
    queryKey: ['account-addresses'],
    enabled,
    queryFn: async () => {
      const res = await apiClient.get<{ success: boolean; data: AccountAddress[] }>('/account/addresses');
      return res.data.data;
    },
  });
}

export function useCreateAccountAddress() {
  const qc = useQueryClient();
  return useMutation<AccountAddress, unknown, Omit<AccountAddress, 'id'>>({
    mutationFn: async (payload) => {
      const res = await apiClient.post<{ success: boolean; data: AccountAddress }>('/account/addresses', payload);
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['account-addresses'] });
    },
  });
}

export function useUpdateAccountAddress() {
  const qc = useQueryClient();
  return useMutation<
    AccountAddress,
    unknown,
    { id: string } & Partial<Omit<AccountAddress, 'id'>>
  >({
    mutationFn: async ({ id, ...payload }) => {
      const res = await apiClient.patch<{ success: boolean; data: AccountAddress }>(
        `/account/addresses/${id}`,
        payload
      );
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['account-addresses'] });
    },
  });
}

export function useDeleteAccountAddress() {
  const qc = useQueryClient();
  return useMutation<void, unknown, string>({
    mutationFn: async (id) => {
      await apiClient.delete(`/account/addresses/${id}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['account-addresses'] });
    },
  });
}

export interface OrderTrackingHistoryItem {
  timestamp: string;
  status: string;
  message: string;
  location?: string;
}

export interface OrderTrackingData {
  orderNumber: string;
  courier: string;
  courierService: string;
  waybillNumber: string | null;
  orderStatus: string;
  isDelivered: boolean;
  history: OrderTrackingHistoryItem[];
  lastCheckedAt?: string;
}

export function useOrderTracking(orderNumber: string | null, enabled = true) {
  return useQuery<OrderTrackingData>({
    queryKey: ['order-tracking', orderNumber],
    enabled: Boolean(orderNumber) && enabled,
    queryFn: async () => {
      const res = await apiClient.get<{ success: boolean; data: OrderTrackingData }>(
        `/account/orders/${encodeURIComponent(orderNumber!)}/tracking`
      );
      return res.data.data;
    },
  });
}

export function useAccountOrders(enabled: boolean) {
  return useQuery<AccountOrder[]>({
    queryKey: ['account-orders'],
    enabled,
    queryFn: async () => {
      const res = await apiClient.get<{ success: boolean; data: AccountOrder[] }>('/account/orders');
      return res.data.data;
    },
  });
}

export function useAccountTickets(enabled: boolean) {
  return useQuery<AccountTicket[]>({
    queryKey: ['account-tickets'],
    enabled,
    queryFn: async () => {
      const res = await apiClient.get<{ success: boolean; data: AccountTicket[] }>('/account/tickets');
      return res.data.data;
    },
  });
}

export function useAccountBookRequests(enabled: boolean) {
  return useQuery<AccountBookRequest[]>({
    queryKey: ['account-book-requests'],
    enabled,
    queryFn: async () => {
      const res = await apiClient.get<{ success: boolean; data: AccountBookRequest[] }>(
        '/account/book-requests'
      );
      return res.data.data;
    },
  });
}

export function useAccountWishlist(enabled: boolean) {
  return useQuery<string[]>({
    queryKey: ['account-wishlist'],
    enabled,
    queryFn: async () => {
      const res = await apiClient.get<{ success: boolean; data: string[] }>('/account/wishlist');
      return res.data.data;
    },
  });
}

export function useUpdateAccountWishlist() {
  const qc = useQueryClient();
  return useMutation<{ count: number }, unknown, string[]>({
    mutationFn: async (productIds) => {
      const res = await apiClient.put<{ success: boolean; data: { count: number } }>(
        '/account/wishlist',
        { productIds }
      );
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['account-wishlist'] });
    },
  });
}

export function useOrderSnapToken() {
  return useMutation<
    { orderNumber: string; snapToken: string; redirectUrl: string },
    unknown,
    string
  >({
    mutationFn: async (orderNumber) => {
      const res = await apiClient.post<{
        success: boolean;
        data: { orderNumber: string; snapToken: string; redirectUrl: string };
      }>(`/orders/${encodeURIComponent(orderNumber)}/snap-token`);
      return res.data.data;
    },
  });
}

export function usePayEventTicket() {
  return useMutation<
    { registrationId: string; finalAmount: number; snapToken: string; redirectUrl: string },
    unknown,
    string
  >({
    mutationFn: async (registrationId) => {
      const res = await apiClient.post<{
        success: boolean;
        data: { registrationId: string; finalAmount: number; snapToken: string; redirectUrl: string };
      }>(`/events/registrations/${encodeURIComponent(registrationId)}/pay`);
      return res.data.data;
    },
  });
}

