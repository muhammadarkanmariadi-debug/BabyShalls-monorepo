'use client';

import React from 'react';
import { isRichHtml, sanitizeRichTextHtml } from '@/lib/rich-text';

interface RichTextContentProps {
  content: string | null | undefined;
  className?: string;
}

export function RichTextContent({ content, className = '' }: RichTextContentProps) {
  if (!content || !content.trim()) {
    return null;
  }

  if (isRichHtml(content)) {
    const safeHtml = sanitizeRichTextHtml(content);
    return (
      <div
        className={`[&_p]:mb-2.5 [&_p:last-child]:mb-0 [&_h2]:font-heading [&_h2]:text-base [&_h2]:font-bold [&_h2]:text-[#4A2A1C] [&_h2]:mt-3.5 [&_h2]:mb-1.5 [&_h3]:font-heading [&_h3]:text-sm [&_h3]:font-bold [&_h3]:text-[#4A2A1C] [&_h3]:mt-3 [&_h3]:mb-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_ul]:mb-2.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1 [&_ol]:mb-2.5 [&_blockquote]:border-l-2 [&_blockquote]:border-[#B05A26] [&_blockquote]:pl-3 [&_blockquote]:italic [&_a]:text-[#B05A26] [&_a]:underline [&_strong]:font-semibold [&_strong]:text-[#4A2A1C] ${className}`}
        dangerouslySetInnerHTML={{ __html: safeHtml }}
      />
    );
  }

  return <p className={`whitespace-pre-line ${className}`}>{content}</p>;
}

