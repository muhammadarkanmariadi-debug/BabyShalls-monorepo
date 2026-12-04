import axios from 'axios';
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

export interface ProductQueryParams {
  category?: string;
  subCategory?: string;
  ageGroup?: string;
  search?: string;
  sort?: string;
  page?: number;
  limit?: number;
}

export async function fetchProducts(params?: ProductQueryParams): Promise<ProductDto[]> {
  const res = await apiClient.get<{
    success: boolean;
    data: ProductDto[];
    meta?: ProductsMeta;
  }>('/products', { params });
  return res.data.data;
}

export async function fetchStorefrontProducts(): Promise<Product[]> {
  const res = await apiClient.get<{ success: boolean; data: ProductDto[] }>('/products', {
    params: { limit: 100 },
  });
  if (Array.isArray(res.data.data)) {
    return res.data.data.map(mapProductDtoToProduct);
  }
  return [];
}

export async function fetchProductBySlug(slugOrId: string): Promise<{ product: Product } | null> {
  try {
    const res = await apiClient.get<{ success: boolean; data: ProductDto }>(
      `/products/${encodeURIComponent(slugOrId)}`
    );
    if (res.data.data) {
      return {
        product: mapProductDtoToProduct(res.data.data),
      };
    }
    return null;
  } catch (err) {
    if (axios.isAxiosError(err) && err.response?.status === 404) {
      return null;
    }
    throw err;
  }
}

