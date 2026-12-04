'use client';

import React from 'react';
import { useAdminGuard } from '@/hooks/useAuthGuard';
import { ProductEditorView } from '@/features/admin/products/editor/ProductEditorView';

export default function NewAdminProductPage() {
  const { isReady } = useAdminGuard();

  if (!isReady) return null;
  return <ProductEditorView />;
}

