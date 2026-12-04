'use client';

import React from 'react';
import type { Editor } from '@tiptap/react';
import {
  Bold,
  Check,
  Heading2,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Sparkles,
  Strikethrough,
  Underline as UnderlineIcon,
  Undo2,
  X,
} from 'lucide-react';
import type { RichTextTemplate } from './RichTextEditor';

function ToolbarBtn({
  active,
  onClick,
  title,
  children,
}: {
  active?: boolean;
  onClick: () => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
        active ? 'bg-[#B05A26] text-white' : 'text-[#4A2A1C] hover:bg-[#FFF6EA]'
      }`}
    >
      {children}
    </button>
  );
}

interface RichTextToolbarProps {
  editor: Editor;
  templates?: RichTextTemplate[];
  linkInputOpen: boolean;
  linkUrlDraft: string;
  onToggleLinkPopover: () => void;
  onLinkUrlChange: (url: string) => void;
  onApplyLink: () => void;
  onCloseLinkPopover: () => void;
  onApplyTemplate: (html: string) => void;
}

export function RichTextToolbar({
  editor,
  templates,
  linkInputOpen,
  linkUrlDraft,
  onToggleLinkPopover,
  onLinkUrlChange,
  onApplyLink,
  onCloseLinkPopover,
  onApplyTemplate,
}: RichTextToolbarProps) {
  return (
    <>
      <div className="px-3 py-2 bg-[#FFFBF5] border-b border-[#E6D2C0] flex flex-wrap items-center gap-1">
        <ToolbarBtn
          active={editor.isActive('bold')}
          onClick={() => editor.chain().focus().toggleBold().run()}
          title="Bold"
        >
          <Bold className="w-3.5 h-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive('italic')}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          title="Italic"
        >
          <Italic className="w-3.5 h-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive('underline')}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          title="Underline"
        >
          <UnderlineIcon className="w-3.5 h-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive('strike')}
          onClick={() => editor.chain().focus().toggleStrike().run()}
          title="Strikethrough"
        >
          <Strikethrough className="w-3.5 h-3.5" />
        </ToolbarBtn>

        <span className="w-px h-4 bg-[#E6D2C0] mx-1" />

        <ToolbarBtn
          active={editor.isActive('heading', { level: 2 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          title="Heading"
        >
          <Heading2 className="w-3.5 h-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive('bulletList')}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          title="Bullet List"
        >
          <List className="w-3.5 h-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive('orderedList')}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          title="Numbered List"
        >
          <ListOrdered className="w-3.5 h-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive('blockquote')}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          title="Blockquote"
        >
          <Quote className="w-3.5 h-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive('link') || linkInputOpen}
          onClick={onToggleLinkPopover}
          title="Insert Link"
        >
          <Link2 className="w-3.5 h-3.5" />
        </ToolbarBtn>

        <span className="w-px h-4 bg-[#E6D2C0] mx-1" />

        <ToolbarBtn onClick={() => editor.chain().focus().undo().run()} title="Undo">
          <Undo2 className="w-3.5 h-3.5" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => editor.chain().focus().redo().run()} title="Redo">
          <Redo2 className="w-3.5 h-3.5" />
        </ToolbarBtn>
      </div>

      {templates && templates.length > 0 && (
        <div className="px-3 py-1.5 bg-[#FFF6EA] border-b border-[#F2E4D6] flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#7A5644]">
            <Sparkles className="w-3 h-3 text-[#B05A26]" />
            <span>Quick Template:</span>
          </span>
          {templates.map((tpl) => (
            <button
              key={tpl.label}
              type="button"
              onClick={() => onApplyTemplate(tpl.html)}
              className="px-2 py-0.5 rounded-md bg-white border border-[#E6D2C0] hover:border-[#B05A26] hover:text-[#B05A26] text-[11px] font-medium text-[#4A2A1C] transition-colors cursor-pointer"
            >
              + {tpl.label}
            </button>
          ))}
        </div>
      )}

      {linkInputOpen && (
        <div className="px-3 py-2 bg-[#FFF6EA] border-b border-[#E6D2C0] flex items-center gap-2 text-xs">
          <input
            type="url"
            value={linkUrlDraft}
            onChange={(e) => onLinkUrlChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                onApplyLink();
              } else if (e.key === 'Escape') {
                onCloseLinkPopover();
              }
            }}
            placeholder="https://babyshalls.com/shop"
            aria-label="Link URL"
            className="flex-1 h-8 px-2.5 rounded-md border border-[#E6D2C0] bg-white text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
          />
          <button
            type="button"
            onClick={onApplyLink}
            aria-label="Apply link"
            className="h-8 px-2.5 rounded-md bg-[#B05A26] hover:bg-[#8E431A] text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" /> Apply
          </button>
          <button
            type="button"
            onClick={onCloseLinkPopover}
            aria-label="Cancel link"
            className="h-8 px-2 rounded-md border border-[#E6D2C0] bg-white text-[#7A5644] hover:text-[#4A2A1C] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </>
  );
}

