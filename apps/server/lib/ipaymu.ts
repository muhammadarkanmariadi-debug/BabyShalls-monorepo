import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export interface IpaymuConfig {
  isProduction: boolean;
  va: string;
  apiKey: string;
  baseUrl: string;
  isConfigured: boolean;
}

export function getIpaymuConfig(): IpaymuConfig {
  const isProduction = process.env.IPAYMU_IS_PRODUCTION === 'true';
  const va = (process.env.IPAYMU_VA || '').trim();
  const apiKey = (process.env.IPAYMU_API_KEY || '').trim();
  const baseUrl = isProduction
    ? 'https://my.ipaymu.com/api/v2'
    : 'https://sandbox.ipaymu.com/api/v2';
  const isConfigured = Boolean(
    va && apiKey && !va.includes('xxxx') && !apiKey.includes('xxxx')
  );

  return { isProduction, va, apiKey, baseUrl, isConfigured };
}

export function formatIpaymuTimestamp(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return [
    date.getUTCFullYear(),
    pad(date.getUTCMonth() + 1),
    pad(date.getUTCDate()),
    pad(date.getUTCHours()),
    pad(date.getUTCMinutes()),
    pad(date.getUTCSeconds()),
  ].join('');
}

export function signIpaymuRequest(
  method: string,
  bodyJson: string,
  va: string,
  apiKey: string
): string {
  const bodyHash = createHash('sha256').update(bodyJson).digest('hex').toLowerCase();
  const stringToSign = `${method.toUpperCase()}:${va}:${bodyHash}:${apiKey}`;
  return createHmac('sha256', apiKey).update(stringToSign).digest('hex');
}

export interface IpaymuLineItems {
  product: string[];
  qty: number[];
  price: number[];
}

export function buildIpaymuLineItems(params: {
  orderNumber: string;
  items: Array<{ name: string; price: number; quantity: number }>;
  shippingCost: number;
  discountAmount: number;
  grandTotal: number;
}): IpaymuLineItems {
  const roundedTotal = Math.round(params.grandTotal);
  const safeTotal = Math.max(0, roundedTotal);

  const fallbackSummary = (): IpaymuLineItems => ({
    product: [`BabyShalls Order ${params.orderNumber}`.slice(0, 50)],
    qty: [1],
    price: [safeTotal],
  });

  if (params.discountAmount > 0 || params.items.length === 0) {
    return fallbackSummary();
  }

  const product: string[] = [];
  const qty: number[] = [];
  const price: number[] = [];
  let sum = 0;

  for (const item of params.items) {
    const unitPrice = Math.round(item.price);
    const quantity = Math.round(item.quantity);
    if (unitPrice <= 0 || quantity <= 0) {
      return fallbackSummary();
    }
    product.push((item.name || 'Item').slice(0, 50));
    qty.push(quantity);
    price.push(unitPrice);
    sum += unitPrice * quantity;
  }

  const roundedShipping = Math.round(params.shippingCost);
  if (roundedShipping > 0) {
    product.push('Shipping Fee');
    qty.push(1);
    price.push(roundedShipping);
    sum += roundedShipping;
  }

  if (sum !== safeTotal) {
    return fallbackSummary();
  }

  return { product, qty, price };
}

export interface CreateIpaymuPaymentParams {
  referenceId: string;
  lineItems: IpaymuLineItems;
  returnUrl: string;
  cancelUrl: string;
  notifyUrl: string;
  buyerName: string;
  buyerEmail?: string;
  buyerPhone: string;
  expiredHours?: number;
}

export async function createIpaymuRedirectPayment(
  params: CreateIpaymuPaymentParams
): Promise<{ sessionId: string; redirectUrl: string }> {
  const config = getIpaymuConfig();
  if (!config.isConfigured) {
    throw new Error('iPaymu credentials (IPAYMU_VA / IPAYMU_API_KEY) are not configured.');
  }

  const payload: Record<string, unknown> = {
    product: params.lineItems.product,
    qty: params.lineItems.qty,
    price: params.lineItems.price,
    returnUrl: params.returnUrl,
    cancelUrl: params.cancelUrl,
    notifyUrl: params.notifyUrl,
    referenceId: params.referenceId,
    buyerName: params.buyerName || 'Customer',
    buyerPhone: params.buyerPhone || '081384086083',
    expired: params.expiredHours ?? 24,
    expiredType: 'hours',
  };

  if (params.buyerEmail) {
    payload.buyerEmail = params.buyerEmail;
  }

  const bodyJson = JSON.stringify(payload);
  const signature = signIpaymuRequest('POST', bodyJson, config.va, config.apiKey);
  const timestamp = formatIpaymuTimestamp();

  const res = await fetch(`${config.baseUrl}/payment`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      va: config.va,
      signature,
      timestamp,
    },
    body: bodyJson,
  });

  const rawText = await res.text();
  let json: {
    Status?: number;
    Message?: string;
    Data?: { SessionID?: string; Url?: string };
  } = {};
  try {
    json = JSON.parse(rawText);
  } catch {
    throw new Error(`iPaymu payment error (${res.status}): invalid JSON response.`);
  }

  if (!res.ok || json.Status !== 200 || !json.Data?.Url) {
    throw new Error(
      `iPaymu payment error (${res.status} / ${json.Status ?? 'unknown'}): ${json.Message || rawText}`
    );
  }

  return {
    sessionId: String(json.Data.SessionID || ''),
    redirectUrl: String(json.Data.Url),
  };
}

export interface IpaymuTransactionResponse {
  Status?: number;
  Success?: boolean;
  Message?: string;
  Data?: {
    TransactionId?: number | string;
    SessionId?: string;
    ReferenceId?: string;
    Status?: number;
    StatusDesc?: string;
    PaidStatus?: string;
    Amount?: number | string;
    PaidOff?: number | string;
    Channel?: string;
    PaymentChannel?: string;
    Via?: string;
    [key: string]: unknown;
  };
}

export async function getIpaymuTransaction(
  transactionId: string | number
): Promise<IpaymuTransactionResponse> {
  const config = getIpaymuConfig();
  if (!config.isConfigured) {
    throw new Error('iPaymu credentials (IPAYMU_VA / IPAYMU_API_KEY) are not configured.');
  }

  const numericId = Number(transactionId);
  const bodyJson = JSON.stringify({
    transactionId: Number.isFinite(numericId) && numericId > 0 ? numericId : transactionId,
  });
  const signature = signIpaymuRequest('POST', bodyJson, config.va, config.apiKey);
  const timestamp = formatIpaymuTimestamp();

  const res = await fetch(`${config.baseUrl}/transaction`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      va: config.va,
      signature,
      timestamp,
    },
    body: bodyJson,
  });

  const rawText = await res.text();
  let json: IpaymuTransactionResponse = {};
  try {
    json = JSON.parse(rawText) as IpaymuTransactionResponse;
  } catch {
    throw new Error(`iPaymu transaction lookup error (${res.status}): invalid JSON response.`);
  }

  if (!res.ok) {
    throw new Error(
      `iPaymu transaction lookup error (${res.status}): ${json.Message || rawText}`
    );
  }

  return json;
}

export function verifyIpaymuWebhookSignature(
  rawBody: string,
  signatureHeader: string | undefined | null,
  va: string
): boolean {
  if (!signatureHeader || !va) return false;
  const normalizedSig = signatureHeader.trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(normalizedSig)) return false;

  const expectedHex = createHmac('sha256', va).update(rawBody).digest('hex').toLowerCase();
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const actualBuf = Buffer.from(normalizedSig, 'hex');

  if (expectedBuf.length !== actualBuf.length) return false;
  return timingSafeEqual(expectedBuf, actualBuf);
}

export interface ParsedIpaymuWebhook {
  trxId: string | null;
  referenceId: string | null;
  sid: string | null;
  status: string;
  statusCode: number | null;
  via: string | null;
  channel: string | null;
  total: number | null;
  paidOff: number | null;
  raw: Record<string, unknown>;
}

function toOptionalNumber(val: unknown): number | null {
  if (val === undefined || val === null || String(val).trim() === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

export function parseIpaymuWebhookPayload(
  contentType: string,
  rawBody: string
): ParsedIpaymuWebhook {
  let obj: Record<string, unknown> = {};
  const trimmed = rawBody.trim();
  const lowerType = (contentType || '').toLowerCase();

  if (lowerType.includes('application/json') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        obj = parsed as Record<string, unknown>;
      }
    } catch {
      obj = {};
    }
  } else {
    const params = new URLSearchParams(trimmed);
    for (const [k, v] of params.entries()) {
      obj[k] = v;
    }
  }

  const trxRaw = obj.trx_id ?? obj.trxId ?? obj.transactionId;
  const refRaw = obj.reference_id ?? obj.referenceId;
  const sidRaw = obj.sid ?? obj.session_id ?? obj.sessionId;
  const statusRaw = obj.status ?? obj.paid_status ?? '';
  const statusCodeRaw = obj.status_code ?? obj.statusCode;
  const viaRaw = obj.via;
  const channelRaw = obj.channel ?? obj.payment_channel;
  const totalRaw = obj.total ?? obj.amount;
  const paidOffRaw = obj.paid_off ?? obj.paidOff;

  return {
    trxId: trxRaw !== undefined && trxRaw !== null && String(trxRaw).trim() ? String(trxRaw).trim() : null,
    referenceId:
      refRaw !== undefined && refRaw !== null && String(refRaw).trim()
        ? String(refRaw).trim()
        : null,
    sid: sidRaw !== undefined && sidRaw !== null && String(sidRaw).trim() ? String(sidRaw).trim() : null,
    status: String(statusRaw || '').trim().toLowerCase(),
    statusCode: toOptionalNumber(statusCodeRaw),
    via: viaRaw ? String(viaRaw).trim() : null,
    channel: channelRaw ? String(channelRaw).trim() : null,
    total: toOptionalNumber(totalRaw),
    paidOff: toOptionalNumber(paidOffRaw),
    raw: obj,
  };
}

