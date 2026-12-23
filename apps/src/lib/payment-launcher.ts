'use client';

import {
  openMidtransSnap,
  type MidtransSnapCallbacks,
} from '@/lib/midtrans-snap';

export interface LaunchPaymentParams {
  gateway?: string | null;
  snapToken?: string | null;
  redirectUrl?: string | null;
  callbacks?: MidtransSnapCallbacks;
}

export type LaunchPaymentMode = 'snap' | 'redirect' | 'dev' | 'unavailable';

function isIpaymuUrl(url?: string | null): boolean {
  if (!url) return false;
  return /^https:\/\/(?:my|sandbox)\.ipaymu\.com\//i.test(url.trim());
}

export function launchPayment({
  gateway,
  snapToken,
  redirectUrl,
  callbacks,
}: LaunchPaymentParams): LaunchPaymentMode {
  if (typeof window === 'undefined') return 'unavailable';

  const normalizedGateway = (gateway || '').trim().toLowerCase();
  const isIpaymu = normalizedGateway === 'ipaymu' || isIpaymuUrl(redirectUrl);

  if (isIpaymu) {
    if (snapToken && snapToken.startsWith('ipaymu-dev-')) {
      callbacks?.onPending?.({ status_message: 'iPaymu development placeholder active' });
      return 'dev';
    }
    if (redirectUrl) {
      window.location.assign(redirectUrl);
      return 'redirect';
    }
    return 'unavailable';
  }

  return openMidtransSnap(snapToken, redirectUrl, callbacks);
}

