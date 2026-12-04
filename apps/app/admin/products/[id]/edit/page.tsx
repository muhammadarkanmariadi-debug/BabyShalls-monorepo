'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { useAdminGuard } from '@/hooks/useAuthGuard';
import { useAdminProduct } from '@/hooks/useAdminDashboard';
import { ProductEditorView } from '@/features/admin/products/editor/ProductEditorView';

export default function EditAdminProductPage() {
  const params = useParams<{ id: string }>();
  const { isReady: ready } = useAdminGuard();

  const { data: product, isLoading } = useAdminProduct(ready ? params?.id || null : null);

  if (!ready || isLoading) {
    return (
      <div className="min-h-screen bg-[#FFF6EA] flex items-center justify-center text-sm font-medium text-[#7A5644]">
        Loading product details...
      </div>
    );
  }

  return <ProductEditorView editingProduct={product || null} />;
}
