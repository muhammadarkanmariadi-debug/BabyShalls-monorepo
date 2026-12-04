'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Loader2, Save } from 'lucide-react';
import type { AdminEventDto } from '@/hooks/useAdminEvents';
import { EventAgendaTicketsSections } from './EventAgendaTicketsSections';
import { EventEditorSidebar } from './EventEditorSidebar';
import { EventInfoSection } from './EventInfoSection';
import { useEventEditorForm } from './useEventEditorForm';

interface EventEditorViewProps {
  editingEvent?: AdminEventDto | null;
}

export function EventEditorView({ editingEvent }: EventEditorViewProps) {
  return <EventEditorForm key={editingEvent?.id ?? 'new'} editingEvent={editingEvent} />;
}

function EventEditorForm({ editingEvent }: EventEditorViewProps) {
  const editor = useEventEditorForm(editingEvent);

  return (
    <div className="min-h-screen bg-white text-[#4A2A1C] font-sans">
      <header className="h-[64px] bg-white border-b border-[#E6D2C0] px-4 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/admin?tab=workshops"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A5644] hover:text-[#B05A26] shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Workshops</span>
          </Link>
          <span className="text-[#E6D2C0]">/</span>
          <h1 className="font-heading text-base sm:text-lg font-bold text-[#4A2A1C] truncate">
            {editingEvent ? `Edit: ${editingEvent.title}` : 'Create Workshop Event'}
          </h1>
        </div>
        <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-[#FFFBF5] border border-[#E6D2C0] text-[11px] font-semibold text-[#7A5644] tabular-nums">
          Readiness: {editor.readinessChecklist.score}%
        </span>
      </header>

      <div className="w-full px-4 sm:px-6 lg:px-8 pt-6 pb-28 grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] gap-6 text-xs">
        <EventEditorSidebar
          readinessChecklist={editor.readinessChecklist}
          activeSection={editor.activeSection}
          onSelectSection={editor.scrollToSection}
        />

        <div className="min-w-0 space-y-5">
          <EventInfoSection
            form={editor.form}
            errors={editor.errors}
            setField={editor.setField}
            clearFieldError={editor.clearFieldError}
          />
          <EventAgendaTicketsSections
            form={editor.form}
            errors={editor.errors}
            isEditing={Boolean(editingEvent)}
            setField={editor.setField}
            clearFieldError={editor.clearFieldError}
            onAddAgendaRow={editor.addAgendaRow}
            onUpdateAgendaRow={editor.updateAgendaRow}
            onRemoveAgendaRow={editor.removeAgendaRow}
          />
        </div>
      </div>

      <div className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E6D2C0] shadow-[0_-4px_16px_rgba(74,42,28,0.06)]">
        <div className="w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <span className="hidden sm:inline text-xs text-[#7A5644]">
            Event readiness:{' '}
            <strong className="font-bold text-[#4A2A1C] tabular-nums">
              {editor.readinessChecklist.score}%
            </strong>
          </span>

          <div className="flex items-center gap-2.5 ml-auto">
            <Link
              href="/admin?tab=workshops"
              className="h-9 px-4 rounded-md border border-[#E6D2C0] bg-white hover:bg-[#FFFBF5] text-xs font-semibold text-[#4A2A1C] inline-flex items-center justify-center transition-colors"
            >
              Cancel
            </Link>
            <button
              type="button"
              disabled={editor.isSaving}
              onClick={() => void editor.submitEvent(true)}
              className="h-9 px-4 rounded-md border border-[#B05A26] bg-[#FFFBF5] hover:bg-[#FBE6D8] text-xs font-semibold text-[#B05A26] cursor-pointer disabled:opacity-60 transition-colors"
            >
              Save Draft
            </button>
            <button
              type="button"
              disabled={editor.isSaving}
              onClick={() => void editor.submitEvent(false)}
              className="h-9 px-5 rounded-md bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 transition-colors"
            >
              {editor.isSaving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>
                {editor.isSaving ? 'Saving...' : editingEvent ? 'Save Changes' : 'Publish Event'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

