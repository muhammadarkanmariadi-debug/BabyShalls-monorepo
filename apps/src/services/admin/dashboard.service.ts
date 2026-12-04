import { apiClient } from '../../lib/axios';
import type { PrismaAgeGroup, ProductCondition } from '../../lib/domain/catalog-taxonomy';
import type { OrderStatus } from '../../lib/domain/order-status';

export type { PrismaAgeGroup, ProductCondition };

export interface AdminStats {
  totalRevenue: number;
  totalOrders: number;
  pendingOrdersCount?: number;
  totalEventRegistrations: number;
  totalBookRequests: number;
  pendingBookRequests?: number;
  totalProducts: number;
}

export interface AdminAnalytics {
  range: '7d' | '30d' | '12m';
  series: Array<{ label: string; revenue: number; orders: number }>;
  statusBreakdown: Array<{ status: string; count: number }>;
  lowStockProducts: Array<{ id: string; name: string; stock: number; category: string }>;
  summary?: {
    paidOrdersCount: number;
    totalRevenueInRange: number;
    averageOrderValue: number;
    repeatBuyerRate: number;
  };
  topProducts?: Array<{
    id: string;
    name: string;
    category: string;
    stock: number;
    soldQty: number;
    revenue: number;
    image: string;
  }>;
  categorySales?: Array<{
    category: string;
    soldQty: number;
    revenue: number;
  }>;
  ageGroupSales?: Array<{
    ageGroup: string;
    label: string;
    soldQty: number;
    revenue: number;
  }>;
  workshopOccupancy?: Array<{
    id: string;
    title: string;
    quota: number;
    registeredCount: number;
    checkedInCount: number;
    paidRevenue: number;
    eventDate: string;
  }>;
  topWishlisted?: Array<{
    id: string;
    name: string;
    category: string;
    stock: number;
    wishlistCount: number;
  }>;
}

export interface AdminBookRequest {
  id: string;
  customerName: string | null;
  email?: string | null;
  title: string;
  authorPublisher: string | null;
  notes: string | null;
  referenceImageUrl: string | null;
  whatsappNumber: string;
  status: 'PENDING' | 'QUOTED' | 'ORDERED' | 'COMPLETED';
  adminNotes: string | null;
  createdAt: string;
}

export interface AdminOrderItem {
  id: string;
  productId: string;
  price: number;
  quantity: number;
  product?: {
    name: string;
    slug?: string;
    sku?: string | null;
    condition?: string | null;
    prelovedGrade?: string | null;
  };
}

export interface AdminOrder {
  id: string;
  orderNumber: string;
  totalAmount: number;
  discountAmount: number;
  couponCode: string | null;
  shippingCost: number;
  grandTotal: number;
  status: OrderStatus;
  paymentMethod?: string | null;
  paidAt?: string | null;
  courierCode: string | null;
  courierService: string | null;
  waybillNumber: string | null;
  user: { name: string; email: string; phone?: string | null } | null;
  shippingAddress: {
    recipientName?: string;
    receiverName?: string;
    receiverPhone?: string;
    phone?: string;
    address?: string;
    streetAddress?: string;
    subdistrict?: string;
    city?: string;
    postalCode?: string;
  };
  items?: AdminOrderItem[];
  createdAt: string;
}

export interface ProductVariant {
  name: string;
  price: number;
  stock: number;
  weight: number;
}

export interface ProductDimensions {
  lengthCm?: number | null;
  widthCm?: number | null;
  heightCm?: number | null;
}

export interface AdminProduct {
  id: string;
  name: string;
  slug: string;
  sku?: string | null;
  description: string;
  price: number;
  originalPrice?: number | null;
  authorOrBrand?: string | null;
  condition?: ProductCondition;
  prelovedGrade?: string | null;
  conditionNote?: string | null;
  stock: number;
  weight: number;
  dimensions?: ProductDimensions | null;
  variants?: ProductVariant[] | null;
  publisher?: string | null;
  isbn?: string | null;
  pages?: number | null;
  ageGroup: PrismaAgeGroup;
  category: string;
  subCategory?: string | null;
  images: string[];
  features?: string[] | null;
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  createdAt?: string;
}

export type AdminProductPayload = {
  name: string;
  sku?: string | null;
  description?: string;
  price: number;
  originalPrice?: number | null;
  authorOrBrand?: string | null;
  condition?: ProductCondition;
  prelovedGrade?: string | null;
  conditionNote?: string | null;
  stock: number;
  weight?: number;
  dimensions?: ProductDimensions | null;
  variants?: ProductVariant[] | null;
  publisher?: string | null;
  isbn?: string | null;
  pages?: number | null;
  ageGroup?: PrismaAgeGroup;
  category: string;
  subCategory?: string | null;
  images?: string[];
  features?: string[];
  isFeatured?: boolean;
  isNewArrival?: boolean;
  isBestSeller?: boolean;
};

export interface CsvImportProductRowPayload {
  name: string;
  sku: string | null;
  category: string;
  subCategory: string | null;
  ageGroup: string;
  condition: string;
  price: number;
  originalPrice: number | null;
  stock: number;
  weight: number;
  authorOrBrand: string | null;
  description?: string;
}

export async function fetchAdminStats(): Promise<AdminStats> {
  const response = await apiClient.get<{ success: boolean; data: AdminStats }>('/admin/stats');
  return response.data.data;
}

export async function fetchAdminAnalytics(
  startDate: string,
  endDate: string
): Promise<AdminAnalytics> {
  const response = await apiClient.get<{ success: boolean; data: AdminAnalytics }>(
    `/admin/analytics?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`
  );
  return response.data.data;
}

export async function fetchAdminBookRequests(): Promise<AdminBookRequest[]> {
  const response = await apiClient.get<{ success: boolean; data: AdminBookRequest[] }>(
    '/admin/book-requests'
  );
  return response.data.data;
}

export async function updateBookRequest(payload: {
  id: string;
  status: AdminBookRequest['status'];
  adminNotes?: string | null;
}): Promise<AdminBookRequest> {
  const response = await apiClient.patch<{ success: boolean; data: AdminBookRequest }>(
    `/admin/book-requests/${payload.id}`,
    { status: payload.status, adminNotes: payload.adminNotes }
  );
  return response.data.data;
}

export async function fetchAdminOrders(): Promise<AdminOrder[]> {
  const res = await apiClient.get<{ success: boolean; data: AdminOrder[] }>('/admin/orders');
  return res.data.data;
}

export async function updateAdminOrderStatus(payload: {
  id: string;
  status: AdminOrder['status'];
  waybillNumber?: string | null;
}): Promise<AdminOrder> {
  const res = await apiClient.patch<{ success: boolean; data: AdminOrder }>(
    `/admin/orders/${payload.id}/status`,
    { status: payload.status, waybillNumber: payload.waybillNumber }
  );
  return res.data.data;
}

export async function fetchAdminProducts(): Promise<AdminProduct[]> {
  const res = await apiClient.get<{ success: boolean; data: AdminProduct[] }>('/admin/products');
  return res.data.data;
}

export async function fetchAdminProduct(id: string): Promise<AdminProduct> {
  const res = await apiClient.get<{ success: boolean; data: AdminProduct }>(`/admin/products/${id}`);
  return res.data.data;
}

export async function createAdminProduct(payload: AdminProductPayload): Promise<AdminProduct> {
  const res = await apiClient.post<{ success: boolean; data: AdminProduct }>(
    '/admin/products',
    payload
  );
  return res.data.data;
}

export async function updateAdminProduct(
  id: string,
  data: Partial<AdminProductPayload>
): Promise<AdminProduct> {
  const res = await apiClient.patch<{ success: boolean; data: AdminProduct }>(
    `/admin/products/${id}`,
    data
  );
  return res.data.data;
}

export async function deleteAdminProduct(id: string): Promise<void> {
  await apiClient.delete(`/admin/products/${id}`);
}

export async function fetchAdminCms(): Promise<Record<string, string>> {
  const response = await apiClient.get<{ success: boolean; data: Record<string, string> }>(
    '/admin/cms'
  );
  return response.data.data;
}

export async function updateAdminCms(payload: Record<string, string>): Promise<void> {
  await apiClient.put('/admin/cms', payload);
}

export async function importProductsCsv(
  rows: CsvImportProductRowPayload[]
): Promise<{ success: boolean; message?: string }> {
  const res = await apiClient.post<{ success: boolean; message?: string }>(
    '/admin/import-export/products',
    { rows }
  );
  return res.data;
}

export async function exportAdminCsv(endpoint: string): Promise<Blob> {
  const res = await apiClient.get<Blob>(endpoint, { responseType: 'blob' });
  return res.data;
}

