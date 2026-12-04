'use client';

import React from 'react';
import { useAdminGuard } from '@/hooks/useAuthGuard';
import { EventEditorView } from '@/features/admin/events/editor/EventEditorView';

export default function NewAdminEventPage() {
  const { isReady } = useAdminGuard();

  if (!isReady) return null;
  return <EventEditorView />;
}

