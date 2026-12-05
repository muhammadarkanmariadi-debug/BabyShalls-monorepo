'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { OrderDetailPageView } from '@/features/account/order-detail/components/OrderDetailPageView';

export default function AccountOrderDetailPage() {
  const params = useParams();
  const rawOrderNumber = typeof params?.orderNumber === 'string' ? params.orderNumber : '';
  let orderNumber = rawOrderNumber;
  try {
    orderNumber = decodeURIComponent(rawOrderNumber);
  } catch {
    orderNumber = rawOrderNumber;
  }

  return <OrderDetailPageView orderNumber={orderNumber} />;
}

