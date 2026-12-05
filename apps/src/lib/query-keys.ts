export interface CouponValidateKeyPayload {
  code: string;
  subtotal: number;
  shippingCost: number;
  itemsKey: string;
}

export const queryKeys = {
  products: {
    all: ['products'] as const,
    list: (params?: Record<string, unknown>) => ['products', params] as const,
    storefront: ['storefront-products'] as const,
    detailAll: ['product-detail'] as const,
    detail: (slugOrId: string) => ['product-detail', slugOrId] as const,
  },
  events: {
    all: ['events'] as const,
    detailAll: ['event'] as const,
    detail: (idOrSlug: string) => ['event', idOrSlug] as const,
  },
  coupons: {
    active: ['active-coupons'] as const,
    validate: (payload: CouponValidateKeyPayload) => ['coupon-validate', payload] as const,
  },
  shipping: {
    regions: (query: string) => ['shipping-regions', query.trim().toLowerCase()] as const,
    rates: (destinationId: string, roundedKg: number) =>
      ['shipping-rates', destinationId, roundedKg] as const,
    track: (courier: string | null, waybillNumber: string | null) =>
      ['track-waybill', courier, waybillNumber] as const,
    quota: ['logistics-quota'] as const,
  },
  orders: {
    detail: (orderNumber: string) => ['order-detail', orderNumber] as const,
  },
  cms: {
    public: ['public-cms'] as const,
  },
  reviews: {
    google: ['google-reviews'] as const,
  },
  auth: {
    currentUser: ['current-user'] as const,
  },
  account: {
    all: ['account'] as const,
    profile: ['account', 'profile'] as const,
    addresses: ['account', 'addresses'] as const,
    orders: ['account', 'orders'] as const,
    orderTracking: (orderNumber: string | null) =>
      ['account', 'order-tracking', orderNumber] as const,
    tickets: ['account', 'tickets'] as const,
    bookRequests: ['account', 'book-requests'] as const,
    wishlist: ['account', 'wishlist'] as const,
  },
  notifications: {
    all: ['notifications'] as const,
    list: (params?: { category?: string; unreadOnly?: boolean; page?: number; limit?: number }) =>
      ['notifications', 'list', params ?? {}] as const,
    unreadCount: ['notifications', 'unread-count'] as const,
  },
  admin: {
    all: ['admin'] as const,
    stats: ['admin', 'stats'] as const,
    analyticsAll: ['admin', 'analytics'] as const,
    analytics: (startDate: string, endDate: string) =>
      ['admin', 'analytics', startDate, endDate] as const,
    bookRequests: ['admin', 'book-requests'] as const,
    orders: ['admin', 'orders'] as const,
    refundRequests: ['admin', 'refund-requests'] as const,
    products: ['admin', 'products'] as const,
    product: (id: string | null) => ['admin', 'product', id] as const,
    cms: ['admin', 'cms'] as const,
    events: ['admin', 'events'] as const,
    event: (id: string | null) => ['admin', 'event', id] as const,
    eventRegistrationsAll: ['admin', 'event-registrations'] as const,
    eventRegistrations: (eventId: string | null) =>
      ['admin', 'event-registrations', eventId] as const,
    coupons: ['admin', 'coupons'] as const,
    shortlinks: ['admin', 'shortlinks'] as const,
    broadcasts: ['admin', 'broadcasts'] as const,
    users: ['admin', 'users'] as const,
  },
} as const;

