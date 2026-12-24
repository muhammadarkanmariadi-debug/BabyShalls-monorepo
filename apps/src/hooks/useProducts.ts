'use client';

import { useQuery } from '@tanstack/react-query';
import { Product } from '../types';
import { queryKeys } from '../lib/query-keys';
import {
  type ProductImageDto,
  type ProductDto,
  type ProductsMeta,
  type ProductQueryParams,
  mapProductDtoToProduct,
  fetchProducts,
  fetchStorefrontProducts,
  fetchProductBySlug,
} from '../services/products.service';

export type { ProductImageDto, ProductDto, ProductsMeta, ProductQueryParams };
export { mapProductDtoToProduct };

export function useProducts(params?: ProductQueryParams) {
  return useQuery<ProductDto[]>({
    queryKey: queryKeys.products.list(params as Record<string, unknown> | undefined),
    queryFn: () => fetchProducts(params),
  });
}

export function useStorefrontProducts(initialProducts?: Product[], enabled = true) {
  const hasInitial = Boolean(initialProducts && initialProducts.length > 0);
  const query = useQuery<Product[]>({
    queryKey: queryKeys.products.storefront,
    enabled,
    queryFn: fetchStorefrontProducts,
    initialData: hasInitial ? initialProducts : undefined,
    initialDataUpdatedAt: hasInitial ? 0 : undefined,
    retry: 1,
    staleTime: 60_000,
  });

  return {
    ...query,
    products: query.data ?? [],
  };
}

export function useProductBySlug(slugOrId: string, initialProduct?: Product | null) {
  return useQuery<{ product: Product } | null>({
    queryKey: queryKeys.products.detail(slugOrId),
    enabled: Boolean(slugOrId),
    initialData: initialProduct ? { product: initialProduct } : undefined,
    staleTime: 60_000,
    queryFn: () => fetchProductBySlug(slugOrId),
  });
}
