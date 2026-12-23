import React from 'react';
import Script from 'next/script';

export function MidtransSnapScript() {
  const activeGateway = (process.env.NEXT_PUBLIC_PAYMENT_GATEWAY || 'midtrans')
    .trim()
    .toLowerCase();
  if (activeGateway === 'ipaymu') return null;

  const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY;
  if (!clientKey) return null;

  const isProd = process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === 'true';

  return (
    <Script
      src={
        isProd
          ? 'https://app.midtrans.com/snap/snap.js'
          : 'https://app.sandbox.midtrans.com/snap/snap.js'
      }
      data-client-key={clientKey}
      strategy="afterInteractive"
    />
  );
}

