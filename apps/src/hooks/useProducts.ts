'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../lib/axios';
import { Product } from '../types';
import {
  ProductImageDto,
  ProductDto,
  mapProductDtoToProduct,
} from '../lib/product-mapper';

export type { ProductImageDto, ProductDto };
export { mapProductDtoToProduct };

export interface ProductsMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function useProducts(params?: {
  category?: string;
  subCategory?: string;
  ageGroup?: string;
  search?: string;
  sort?: string;
  page?: number;
  limit?: number;
}) {
  return useQuery<ProductDto[]>({
    queryKey: ['products', params],
    queryFn: async () => {
      const res = await apiClient.get<{
        success: boolean;
        data: ProductDto[];
        meta?: ProductsMeta;
      }>('/products', {
        params,
      });
      return res.data.data;
    },
  });
}

export function useStorefrontProducts(initialProducts?: Product[]) {
  const hasInitial = Boolean(initialProducts && initialProducts.length > 0);
  const query = useQuery<Product[]>({
    queryKey: ['storefront-products'],
    queryFn: async () => {
      const res = await apiClient.get<{ success: boolean; data: ProductDto[] }>('/products', {
        params: { limit: 100 },
      });
      if (Array.isArray(res.data.data)) {
        return res.data.data.map(mapProductDtoToProduct);
      }
      return [];
    },
    initialData: hasInitial ? initialProducts : undefined,
    staleTime: 60_000,
  });

  return {
    ...query,
    products: query.data ?? [],
  };
}

export function useProductBySlug(slugOrId: string, initialProduct?: Product | null) {
  return useQuery<{ product: Product } | null>({
    queryKey: ['product-detail', slugOrId],
    enabled: Boolean(slugOrId),
    initialData: initialProduct ? { product: initialProduct } : undefined,
    staleTime: 60_000,
    queryFn: async () => {
      try {
        const res = await apiClient.get<{ success: boolean; data: ProductDto }>(
          `/products/${encodeURIComponent(slugOrId)}`
        );
        if (res.data.data) {
          return {
            product: mapProductDtoToProduct(res.data.data),
          };
        }
      } catch {
        return null;
      }
      return null;
    },
  });
}
