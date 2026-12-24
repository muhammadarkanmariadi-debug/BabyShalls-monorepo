import {
  buildIpaymuLineItems,
  createIpaymuRedirectPayment,
  getIpaymuConfig,
} from './ipaymu';
import {
  cancelMidtransTransaction,
  createMidtransSnapTransaction,
} from './midtrans';

export type PaymentGatewayProvider = 'ipaymu' | 'midtrans';

export function getActivePaymentGateway(): PaymentGatewayProvider {
  const raw = (process.env.PAYMENT_GATEWAY || 'midtrans').trim().toLowerCase();
  return raw === 'ipaymu' ? 'ipaymu' : 'midtrans';
}

export function getPublicSiteUrl(): string {
  const raw = (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.FRONTEND_URL ||
    'https://babyshalls.com'
  ).trim();
  return raw.replace(/\/+$/, '');
}

export function isMidtransConfigured(): boolean {
  const serverKey = process.env.MIDTRANS_SERVER_KEY || '';
  return Boolean(serverKey) && !serverKey.includes('xxxx') && !serverKey.includes('sample');
}

export interface CreateGatewayPaymentParams {
  referenceId: string;
  grandTotal: number;
  items: Array<{
    id?: string;
    name: string;
    price: number;
    quantity: number;
  }>;
  shippingCost?: number;
  shippingLabel?: string;
  discountAmount?: number;
  discountLabel?: string;
  customer: {
    name: string;
    email?: string;
    phone: string;
  };
  returnUrl?: string;
  cancelUrl?: string;
  forceGateway?: PaymentGatewayProvider;
  devTokenPrefix?: string;
}

export interface CreateGatewayPaymentResult {
  gateway: PaymentGatewayProvider;
  token: string;
  redirectUrl: string;
  isDevPlaceholder: boolean;
}

const LOCALHOST_ORIGIN_REGEX = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i;

export function resolveIpaymuNotifyUrl(params: {
  siteUrl: string;
  explicitNotifyUrl?: string;
  isProduction: boolean;
}): string {
  const candidate = (params.explicitNotifyUrl || `${params.siteUrl}/api/orders/ipaymu-webhook`).trim();
  if (!params.isProduction && LOCALHOST_ORIGIN_REGEX.test(candidate)) {
    return 'https://babyshalls.com/api/orders/ipaymu-webhook';
  }
  return candidate;
}

export async function createGatewayPayment(
  params: CreateGatewayPaymentParams
): Promise<CreateGatewayPaymentResult> {
  const gateway = params.forceGateway ?? getActivePaymentGateway();
  const siteUrl = getPublicSiteUrl();
  const roundedGrandTotal = Math.round(params.grandTotal);
  const devPrefix = params.devTokenPrefix || 'dev';

  if (gateway === 'ipaymu') {
    const config = getIpaymuConfig();
    const defaultReturn = `${siteUrl}/order-success/${encodeURIComponent(params.referenceId)}?status=paid`;
    const defaultCancel = `${siteUrl}/order-success/${encodeURIComponent(params.referenceId)}?status=pending`;

    if (!config.isConfigured) {
      return {
        gateway: 'ipaymu',
        token: `ipaymu-${devPrefix}-${params.referenceId}`,
        redirectUrl: defaultCancel,
        isDevPlaceholder: true,
      };
    }

    const lineItems = buildIpaymuLineItems({
      orderNumber: params.referenceId,
      items: params.items,
      shippingCost: params.shippingCost ?? 0,
      discountAmount: params.discountAmount ?? 0,
      grandTotal: roundedGrandTotal,
    });

    const notifyUrl = resolveIpaymuNotifyUrl({
      siteUrl,
      explicitNotifyUrl: process.env.IPAYMU_NOTIFY_URL,
      isProduction: config.isProduction,
    });

    const created = await createIpaymuRedirectPayment({
      referenceId: params.referenceId,
      lineItems,
      returnUrl: params.returnUrl || defaultReturn,
      cancelUrl: params.cancelUrl || defaultCancel,
      notifyUrl,
      buyerName: params.customer.name,
      buyerEmail: params.customer.email,
      buyerPhone: params.customer.phone,
      expiredHours: 24,
    });

    return {
      gateway: 'ipaymu',
      token: created.sessionId || `ipaymu-${params.referenceId}`,
      redirectUrl: created.redirectUrl,
      isDevPlaceholder: false,
    };
  }

  // Midtrans Snap flow (preserved)
  if (!isMidtransConfigured()) {
    return {
      gateway: 'midtrans',
      token: `snap-${devPrefix}-${params.referenceId}`,
      redirectUrl: `https://app.sandbox.midtrans.com/snap/v2/vtweb/dev-${params.referenceId}`,
      isDevPlaceholder: true,
    };
  }

  const itemDetails: Array<{
    id: string;
    price: number;
    quantity: number;
    name: string;
  }> = params.items.map((it, idx) => ({
    id: (it.id || `ITEM_${idx + 1}`).slice(0, 50),
    price: Math.round(it.price),
    quantity: it.quantity,
    name: it.name.slice(0, 50),
  }));

  const roundedShipping = Math.round(params.shippingCost ?? 0);
  if (roundedShipping > 0) {
    itemDetails.push({
      id: 'SHIPPING_FEE',
      price: roundedShipping,
      quantity: 1,
      name: (params.shippingLabel || 'Shipping Fee').slice(0, 50),
    });
  }

  const roundedDiscount = Math.round(params.discountAmount ?? 0);
  if (roundedDiscount > 0) {
    itemDetails.push({
      id: 'COUPON_DISCOUNT',
      price: -roundedDiscount,
      quantity: 1,
      name: (params.discountLabel || 'Promo Discount').slice(0, 50),
    });
  }

  const itemSum = itemDetails.reduce((s, d) => s + d.price * d.quantity, 0);

  const txSnap = await createMidtransSnapTransaction({
    transaction_details: {
      order_id: params.referenceId,
      gross_amount: roundedGrandTotal,
    },
    ...(itemSum === roundedGrandTotal ? { item_details: itemDetails } : {}),
    customer_details: {
      first_name: params.customer.name,
      email: params.customer.email,
      phone: params.customer.phone,
    },
    expiry: { unit: 'hours', duration: 24 },
  });

  return {
    gateway: 'midtrans',
    token: txSnap.token,
    redirectUrl: txSnap.redirect_url,
    isDevPlaceholder: false,
  };
}

export async function cancelGatewayPayment(
  orderNumber: string,
  gateway?: string | null
): Promise<void> {
  if (gateway === 'ipaymu') {
    // iPaymu redirect sessions auto-expire after 24 hours; no cancel API required.
    return;
  }
  if (isMidtransConfigured()) {
    await cancelMidtransTransaction(orderNumber).catch(() => null);
  }
}

