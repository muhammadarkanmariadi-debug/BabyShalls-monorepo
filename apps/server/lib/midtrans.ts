import { timingSafeEqual } from 'node:crypto';

/**
 * Native fetch Midtrans Snap & Core API client.
 */

function getMidtransConfig() {
  const isProduction = process.env.MIDTRANS_IS_PRODUCTION === 'true';
  const serverKey = process.env.MIDTRANS_SERVER_KEY || 'SB-Mid-server-sample';
  const snapBaseUrl = isProduction
    ? 'https://app.midtrans.com/snap/v1'
    : 'https://app.sandbox.midtrans.com/snap/v1';
  const coreBaseUrl = isProduction
    ? 'https://api.midtrans.com/v2'
    : 'https://api.sandbox.midtrans.com/v2';

  const authHeader = `Basic ${btoa(`${serverKey}:`)}`;
  return { serverKey, snapBaseUrl, coreBaseUrl, authHeader };
}

export async function createMidtransSnapTransaction(
  payload: Record<string, unknown>
): Promise<{ token: string; redirect_url: string }> {
  const { snapBaseUrl, authHeader } = getMidtransConfig();
  const res = await fetch(`${snapBaseUrl}/transactions`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: authHeader,
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Midtrans Snap error (${res.status}): ${errBody}`);
  }

  return (await res.json()) as { token: string; redirect_url: string };
}

export async function getMidtransTransactionStatus(
  orderId: string
): Promise<Record<string, unknown>> {
  const { coreBaseUrl, authHeader } = getMidtransConfig();
  const res = await fetch(`${coreBaseUrl}/${encodeURIComponent(orderId)}/status`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: authHeader,
    },
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Midtrans status error (${res.status}): ${errBody}`);
  }

  return (await res.json()) as Record<string, unknown>;
}

export async function verifyMidtransSignature(params: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  signatureKey: string;
}): Promise<boolean> {
  const normalizedSig = params.signatureKey.trim().toLowerCase();
  if (!/^[0-9a-f]{128}$/.test(normalizedSig)) {
    return false;
  }

  const { serverKey } = getMidtransConfig();
  const raw = `${params.orderId}${params.statusCode}${params.grossAmount}${serverKey}`;
  const digest = await crypto.subtle.digest('SHA-512', new TextEncoder().encode(raw));
  const expectedBuf = Buffer.from(digest);
  const actualBuf = Buffer.from(normalizedSig, 'hex');

  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }

  return timingSafeEqual(expectedBuf, actualBuf);
}

const DIRECT_REFUND_METHODS = new Set(['credit_card', 'gopay', 'shopeepay', 'qris']);

export function supportsMidtransDirectRefund(paymentMethod?: string | null): boolean {
  if (!paymentMethod) return false;
  return DIRECT_REFUND_METHODS.has(paymentMethod.trim().toLowerCase());
}

export async function cancelMidtransTransaction(orderId: string): Promise<{
  ok: boolean;
  status: number;
  data: Record<string, unknown> | null;
}> {
  const { coreBaseUrl, authHeader } = getMidtransConfig();
  const res = await fetch(`${coreBaseUrl}/${encodeURIComponent(orderId)}/cancel`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: authHeader,
    },
  });

  let data: Record<string, unknown> | null = null;
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    data = null;
  }

  return { ok: res.ok, status: res.status, data };
}

export async function refundMidtransTransaction(
  orderId: string,
  payload: {
    refund_key: string;
    amount: number;
    reason?: string;
  }
): Promise<{
  ok: boolean;
  status: number;
  unsupportedDirectRefund: boolean;
  data: Record<string, unknown> | null;
}> {
  const { coreBaseUrl, authHeader } = getMidtransConfig();
  const res = await fetch(`${coreBaseUrl}/${encodeURIComponent(orderId)}/refund`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: authHeader,
    },
    body: JSON.stringify({
      refund_key: payload.refund_key,
      amount: Math.round(payload.amount),
      reason: payload.reason || 'Customer refund request',
    }),
  });

  let data: Record<string, unknown> | null = null;
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    data = null;
  }

  return {
    ok: res.ok,
    status: res.status,
    unsupportedDirectRefund: res.status === 412,
    data,
  };
}
