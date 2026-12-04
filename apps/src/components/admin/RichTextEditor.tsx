'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import LinkExtension from '@tiptap/extension-link';
import { isRichHtml, plainTextToRichHtml, stripHtmlTags } from '@/lib/rich-text';
import { RichTextToolbar } from './RichTextToolbar';

export interface RichTextTemplate {
  label: string;
  html: string;
}

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  maxLength?: number;
  error?: string;
  templates?: RichTextTemplate[];
  minHeightClass?: string;
}

export function RichTextEditor({
  value,
  onChange,
  placeholder,
  maxLength,
  error,
  templates,
  minHeightClass = 'min-h-[180px]',
}: RichTextEditorProps) {
  const [linkInputOpen, setLinkInputOpen] = useState(false);
  const [linkUrlDraft, setLinkUrlDraft] = useState('https://');
  const lastEmittedRef = useRef<string>(value);

  const initialHtml = value
    ? isRichHtml(value)
      ? value
      : plainTextToRichHtml(value)
    : '<p></p>';

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      Underline,
      LinkExtension.configure({
        openOnClick: false,
        HTMLAttributes: {
          rel: 'noopener noreferrer',
          target: '_blank',
          class: 'text-[#B05A26] underline font-semibold',
        },
      }),
    ],
    content: initialHtml,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: `${minHeightClass} max-h-[360px] overflow-y-auto px-4 py-3 text-xs text-[#4A2A1C] focus:outline-none [&_p]:mb-2 [&_p:last-child]:mb-0 [&_h2]:font-heading [&_h2]:text-sm [&_h2]:font-bold [&_h2]:text-[#4A2A1C] [&_h2]:mt-2.5 [&_h2]:mb-1 [&_h3]:font-heading [&_h3]:text-xs [&_h3]:font-bold [&_h3]:text-[#4A2A1C] [&_h3]:mt-2 [&_h3]:mb-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1 [&_blockquote]:border-l-2 [&_blockquote]:border-[#B05A26] [&_blockquote]:pl-3 [&_blockquote]:italic [&_a]:text-[#B05A26] [&_a]:underline`,
      },
    },
    onUpdate: ({ editor: ed }) => {
      const nextHtml = ed.getHTML();
      lastEmittedRef.current = nextHtml;
      onChange(nextHtml);
    },
  });

  useEffect(() => {
    if (!editor) return;
    if (value === lastEmittedRef.current) return;

    const targetHtml = value
      ? isRichHtml(value)
        ? value
        : plainTextToRichHtml(value)
      : '<p></p>';

    if (editor.getHTML() !== targetHtml) {
      editor.commands.setContent(targetHtml, { emitUpdate: false });
      lastEmittedRef.current = value;
    }
  }, [value, editor]);

  const plainLength = stripHtmlTags(value).length;

  if (!editor) {
    return (
      <div className="min-h-[220px] rounded-md border border-[#E6D2C0] bg-[#FFFBF5] animate-pulse" />
    );
  }

  const openLinkPopover = () => {
    const prevUrl = String(editor.getAttributes('link').href || 'https://');
    setLinkUrlDraft(prevUrl);
    setLinkInputOpen((prev) => !prev);
  };

  const applyLink = () => {
    const trimmed = linkUrlDraft.trim();
    if (!trimmed) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      setLinkInputOpen(false);
      return;
    }
    const safeHref = /^https?:\/\/|^mailto:|^\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    editor.chain().focus().extendMarkRange('link').setLink({ href: safeHref }).run();
    setLinkInputOpen(false);
  };

  const applyTemplate = (templateHtml: string) => {
    const isEmpty = stripHtmlTags(editor.getHTML()).length === 0;
    const nextHtml = isEmpty ? templateHtml : `${editor.getHTML()}${templateHtml}`;
    editor.commands.setContent(nextHtml, { emitUpdate: true });
    editor.commands.focus('end');
  };

  const isOverLimit = typeof maxLength === 'number' && plainLength > maxLength;

  return (
    <div
      className={`border rounded-md overflow-hidden bg-white transition-colors ${
        error || isOverLimit
          ? 'border-[#C0392B]'
          : 'border-[#E6D2C0] focus-within:border-[#B05A26]'
      }`}
    >
      <RichTextToolbar
        editor={editor}
        templates={templates}
        linkInputOpen={linkInputOpen}
        linkUrlDraft={linkUrlDraft}
        onToggleLinkPopover={openLinkPopover}
        onLinkUrlChange={setLinkUrlDraft}
        onApplyLink={applyLink}
        onCloseLinkPopover={() => setLinkInputOpen(false)}
        onApplyTemplate={applyTemplate}
      />

      <div className="relative">
        {plainLength === 0 && placeholder && (
          <div className="pointer-events-none absolute top-3 left-4 right-4 text-xs text-[#C9B3A5]">
            {placeholder}
          </div>
        )}
        <EditorContent editor={editor} />
      </div>

      <div className="px-3 py-1.5 bg-[#FFFBF5] border-t border-[#F2E4D6] flex items-center justify-between text-[11px] text-[#7A5644]">
        <span>Supports headings, bold text, bullet points &amp; links</span>
        <span className={`tabular-nums font-medium ${isOverLimit ? 'text-[#C0392B]' : ''}`}>
          {typeof maxLength === 'number' ? `${plainLength}/${maxLength} chars` : `${plainLength} chars`}
        </span>
      </div>
    </div>
  );
}
