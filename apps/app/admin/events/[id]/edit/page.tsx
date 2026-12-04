'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { useAdminGuard } from '@/hooks/useAuthGuard';
import { useAdminEvent } from '@/hooks/useAdminEvents';
import { EventEditorView } from '@/features/admin/events/editor/EventEditorView';

export default function EditAdminEventPage() {
  const params = useParams<{ id: string }>();
  const { isReady: ready } = useAdminGuard();

  const { data: event, isLoading } = useAdminEvent(ready ? params?.id || null : null);

  if (!ready || isLoading) {
    return (
      <div className="min-h-screen bg-[#FFF6EA] flex items-center justify-center text-sm font-medium text-[#7A5644]">
        Loading event details...
      </div>
    );
  }

  return <EventEditorView editingEvent={event || null} />;
}
