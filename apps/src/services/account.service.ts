import { apiClient } from '../lib/axios';
import type { OrderStatus } from '../lib/domain/order-status';
import type { CartItem } from '../types';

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

export interface UpdateAccountProfilePayload {
  name: string;
  avatarUrl?: string | null;
  phone?: string | null;
  parentName?: string | null;
  childName?: string | null;
  childAge?: string | null;
  emailOptIn?: boolean;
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
  status: OrderStatus;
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

export interface OrderTrackingHistoryItem {
  timestamp: string;
  date?: string;
  rawDate?: string;
  status: string;
  message: string;
  description?: string;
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

export async function fetchAccountProfile(): Promise<AccountProfile> {
  const res = await apiClient.get<{ success: boolean; data: AccountProfile }>('/account/profile');
  return res.data.data;
}

export async function updateAccountProfile(
  payload: UpdateAccountProfilePayload
): Promise<AccountProfile> {
  const res = await apiClient.patch<{ success: boolean; data: AccountProfile }>(
    '/account/profile',
    payload
  );
  return res.data.data;
}

export async function changeAccountPassword(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<void> {
  await apiClient.patch('/account/password', payload);
}

export async function requestEmailChange(payload: {
  newEmail: string;
  currentPassword: string;
}): Promise<{ newEmail: string; expiresInSeconds: number; previewOtp?: string }> {
  const res = await apiClient.post<{
    success: boolean;
    data: { newEmail: string; expiresInSeconds: number; previewOtp?: string };
  }>('/account/email/request-change', payload);
  return res.data.data;
}

export async function verifyEmailChange(payload: {
  newEmail: string;
  otp: string;
}): Promise<{ token: string; user: AccountProfile }> {
  const res = await apiClient.post<{
    success: boolean;
    data: { token: string; user: AccountProfile };
  }>('/account/email/verify-change', payload);
  return res.data.data;
}

export async function fetchAccountAddresses(): Promise<AccountAddress[]> {
  const res = await apiClient.get<{ success: boolean; data: AccountAddress[] }>(
    '/account/addresses'
  );
  return res.data.data;
}

export async function createAccountAddress(
  payload: Omit<AccountAddress, 'id'>
): Promise<AccountAddress> {
  const res = await apiClient.post<{ success: boolean; data: AccountAddress }>(
    '/account/addresses',
    payload
  );
  return res.data.data;
}

export async function updateAccountAddress(
  id: string,
  payload: Partial<Omit<AccountAddress, 'id'>>
): Promise<AccountAddress> {
  const res = await apiClient.patch<{ success: boolean; data: AccountAddress }>(
    `/account/addresses/${id}`,
    payload
  );
  return res.data.data;
}

export async function deleteAccountAddress(id: string): Promise<void> {
  await apiClient.delete(`/account/addresses/${id}`);
}

export async function fetchOrderTracking(orderNumber: string): Promise<OrderTrackingData> {
  const res = await apiClient.get<{ success: boolean; data: OrderTrackingData }>(
    `/account/orders/${encodeURIComponent(orderNumber)}/tracking`
  );
  return res.data.data;
}

export async function fetchAccountOrders(): Promise<AccountOrder[]> {
  const res = await apiClient.get<{ success: boolean; data: AccountOrder[] }>('/account/orders');
  return res.data.data;
}

export async function fetchAccountTickets(): Promise<AccountTicket[]> {
  const res = await apiClient.get<{ success: boolean; data: AccountTicket[] }>('/account/tickets');
  return res.data.data;
}

export async function fetchAccountBookRequests(): Promise<AccountBookRequest[]> {
  const res = await apiClient.get<{ success: boolean; data: AccountBookRequest[] }>(
    '/account/book-requests'
  );
  return res.data.data;
}

export async function fetchAccountWishlist(): Promise<string[]> {
  const res = await apiClient.get<{ success: boolean; data: string[] }>('/account/wishlist');
  return res.data.data;
}

export async function updateAccountWishlist(productIds: string[]): Promise<{ count: number }> {
  const res = await apiClient.put<{ success: boolean; data: { count: number } }>(
    '/account/wishlist',
    { productIds }
  );
  return res.data.data;
}

export async function requestOrderSnapToken(orderNumber: string): Promise<{
  orderNumber: string;
  paymentGateway?: 'ipaymu' | 'midtrans' | string | null;
  snapToken: string;
  redirectUrl: string;
}> {
  const res = await apiClient.post<{
    success: boolean;
    data: {
      orderNumber: string;
      paymentGateway?: 'ipaymu' | 'midtrans' | string | null;
      snapToken: string;
      redirectUrl: string;
    };
  }>(`/orders/${encodeURIComponent(orderNumber)}/snap-token`);
  return res.data.data;
}

export async function payEventTicket(registrationId: string): Promise<{
  registrationId: string;
  finalAmount: number;
  paymentGateway?: 'ipaymu' | 'midtrans' | string | null;
  snapToken: string;
  redirectUrl: string;
}> {
  const res = await apiClient.post<{
    success: boolean;
    data: {
      registrationId: string;
      finalAmount: number;
      paymentGateway?: 'ipaymu' | 'midtrans' | string | null;
      snapToken: string;
      redirectUrl: string;
    };
  }>(`/events/registrations/${encodeURIComponent(registrationId)}/pay`);
  return res.data.data;
}

export interface AccountCartSyncPayload {
  items: Array<{ productId: string; quantity: number }>;
}

interface RawAccountCartRow {
  quantity: number;
  product: {
    id: string;
    slug?: string;
    title: string;
    authorOrBrand?: string;
    price: number;
    originalPrice?: number;
    weightInGrams?: number;
    ageGroup: string;
    category: string;
    stock?: number;
    images?: string[];
    description?: string;
    isNewArrival?: boolean;
    isBestSeller?: boolean;
  };
}

export async function fetchAccountCart(): Promise<CartItem[]> {
  const res = await apiClient.get<{ success: boolean; data: RawAccountCartRow[] }>('/account/cart');
  const rows = Array.isArray(res.data.data) ? res.data.data : [];
  return rows.map((row) => {
    const p = row.product;
    const images = Array.isArray(p.images) ? p.images : [];
    return {
      quantity: Math.max(1, Number(row.quantity) || 1),
      product: {
        id: p.id,
        slug: p.slug,
        title: p.title,
        authorOrBrand: p.authorOrBrand,
        price: Number(p.price) || 0,
        originalPrice: p.originalPrice !== undefined ? Number(p.originalPrice) : undefined,
        weightInGrams: p.weightInGrams,
        ageGroup: p.ageGroup,
        category: p.category,
        stock: typeof p.stock === 'number' ? p.stock : undefined,
        inStock: typeof p.stock === 'number' ? p.stock > 0 : true,
        images,
        coverImage: images[0] || '/images/prod-boardbook.jpg',
        description: p.description || '',
        isNewArrival: p.isNewArrival,
        isBestSeller: p.isBestSeller,
      },
    };
  });
}

export async function syncAccountCart(
  items: AccountCartSyncPayload['items']
): Promise<{ count: number }> {
  const res = await apiClient.put<{ success: boolean; data: { count: number } }>(
    '/account/cart',
    { items }
  );
  return res.data.data;
}

