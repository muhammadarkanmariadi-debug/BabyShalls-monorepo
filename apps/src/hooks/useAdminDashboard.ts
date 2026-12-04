'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../lib/query-keys';
import {
  type AdminStats,
  type AdminAnalytics,
  type AdminBookRequest,
  type AdminOrderItem,
  type AdminOrder,
  type PrismaAgeGroup,
  type ProductCondition,
  type ProductVariant,
  type ProductDimensions,
  type AdminProduct,
  type AdminProductPayload,
  fetchAdminStats,
  fetchAdminAnalytics,
  fetchAdminBookRequests,
  updateBookRequest,
  fetchAdminOrders,
  updateAdminOrderStatus,
  fetchAdminProducts,
  fetchAdminProduct,
  createAdminProduct,
  updateAdminProduct,
  deleteAdminProduct,
  fetchAdminCms,
  updateAdminCms,
} from '../services/admin/dashboard.service';

export type {
  AdminStats,
  AdminAnalytics,
  AdminBookRequest,
  AdminOrderItem,
  AdminOrder,
  PrismaAgeGroup,
  ProductCondition,
  ProductVariant,
  ProductDimensions,
  AdminProduct,
  AdminProductPayload,
};

export function useAdminStats(enabled: boolean) {
  return useQuery<AdminStats>({
    queryKey: queryKeys.admin.stats,
    enabled,
    queryFn: fetchAdminStats,
  });
}

export function useAdminAnalytics(enabled: boolean, startDate: string, endDate: string) {
  return useQuery<AdminAnalytics>({
    queryKey: queryKeys.admin.analytics(startDate, endDate),
    enabled: enabled && Boolean(startDate) && Boolean(endDate),
    queryFn: () => fetchAdminAnalytics(startDate, endDate),
  });
}

export function useAdminBookRequests(enabled: boolean) {
  return useQuery<AdminBookRequest[]>({
    queryKey: queryKeys.admin.bookRequests,
    enabled,
    queryFn: fetchAdminBookRequests,
  });
}

export function useUpdateBookRequest() {
  const queryClient = useQueryClient();
  return useMutation<
    AdminBookRequest,
    unknown,
    { id: string; status: AdminBookRequest['status']; adminNotes?: string | null }
  >({
    mutationFn: updateBookRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.bookRequests });
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.stats });
    },
  });
}

export function useAdminOrders(enabled: boolean) {
  return useQuery<AdminOrder[]>({
    queryKey: queryKeys.admin.orders,
    enabled,
    queryFn: fetchAdminOrders,
  });
}

export function useUpdateAdminOrderStatus() {
  const qc = useQueryClient();
  return useMutation<
    AdminOrder,
    unknown,
    { id: string; status: AdminOrder['status']; waybillNumber?: string | null }
  >({
    mutationFn: updateAdminOrderStatus,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.orders });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.stats });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.analyticsAll });
    },
  });
}

export function useAdminProducts(enabled: boolean) {
  return useQuery<AdminProduct[]>({
    queryKey: queryKeys.admin.products,
    enabled,
    queryFn: fetchAdminProducts,
  });
}

export function useAdminProduct(id: string | null) {
  return useQuery<AdminProduct>({
    queryKey: queryKeys.admin.product(id),
    enabled: Boolean(id),
    queryFn: () => fetchAdminProduct(id!),
  });
}

export function useCreateAdminProduct() {
  const qc = useQueryClient();
  return useMutation<AdminProduct, unknown, AdminProductPayload>({
    mutationFn: createAdminProduct,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.products });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.stats });
      void qc.invalidateQueries({ queryKey: queryKeys.products.all });
      void qc.invalidateQueries({ queryKey: queryKeys.products.storefront });
      void qc.invalidateQueries({ queryKey: queryKeys.products.detailAll });
    },
  });
}

export function useUpdateAdminProduct() {
  const qc = useQueryClient();
  return useMutation<AdminProduct, unknown, { id: string } & Partial<AdminProductPayload>>({
    mutationFn: ({ id, ...data }) => updateAdminProduct(id, data),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.products });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.product(variables.id) });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.stats });
      void qc.invalidateQueries({ queryKey: queryKeys.products.all });
      void qc.invalidateQueries({ queryKey: queryKeys.products.storefront });
      void qc.invalidateQueries({ queryKey: queryKeys.products.detailAll });
    },
  });
}

export function useDeleteAdminProduct() {
  const qc = useQueryClient();
  return useMutation<void, unknown, string>({
    mutationFn: deleteAdminProduct,
    onSuccess: (_data, id) => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.products });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.product(id) });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.stats });
      void qc.invalidateQueries({ queryKey: queryKeys.products.all });
      void qc.invalidateQueries({ queryKey: queryKeys.products.storefront });
      void qc.invalidateQueries({ queryKey: queryKeys.products.detailAll });
    },
  });
}

export function useAdminCms(enabled: boolean) {
  return useQuery<Record<string, string>>({
    queryKey: queryKeys.admin.cms,
    enabled,
    queryFn: fetchAdminCms,
  });
}

export function useUpdateAdminCms() {
  const queryClient = useQueryClient();
  return useMutation<void, unknown, Record<string, string>>({
    mutationFn: updateAdminCms,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.cms });
      void queryClient.invalidateQueries({ queryKey: queryKeys.cms.public });
    },
  });
}
