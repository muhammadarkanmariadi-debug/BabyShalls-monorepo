const ALLOWED_RICH_TAG_REGEX = /<(p|ul|ol|li|h[1-6]|strong|em|b|i|u|s|br|blockquote|a)\b/i;

function escapePlainHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Strips executable HTML tags, inline event handlers, and unsafe URI schemes
 * while preserving safe formatting tags produced by Tiptap.
 */
export function sanitizeRichTextHtml(raw: string): string {
  return raw
    .replace(
      /<\s*(script|iframe|object|embed|style|meta|link|base|form|input|button|textarea|select)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi,
      ''
    )
    .replace(
      /<\s*(script|iframe|object|embed|meta|link|base|form|input|button|textarea|select)\b[^>]*\/?>/gi,
      ''
    )
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(["'])\s*(?:javascript|data|vbscript):[\s\S]*?\2/gi, '$1="#"');
}

/**
 * Detects whether a description string already uses structured rich-text HTML.
 */
export function isRichHtml(raw: string): boolean {
  if (!raw) return false;
  return ALLOWED_RICH_TAG_REGEX.test(raw);
}

/**
 * Strips HTML tags and normalizes whitespace for character counters, SEO meta descriptions,
 * and plain-text fallbacks.
 */
export function stripHtmlTags(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/\s*(p|li|h[1-6]|blockquote|div)\s*>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Converts legacy plain-text descriptions into clean `<p>` HTML paragraphs for Tiptap.
 */
export function plainTextToRichHtml(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '<p></p>';
  if (isRichHtml(trimmed)) return sanitizeRichTextHtml(trimmed);
  return trimmed
    .split(/\n{2,}/)
    .map((paragraph) => {
      const lines = paragraph
        .split('\n')
        .map((line) => escapePlainHtml(line.trim()))
        .filter(Boolean)
        .join('<br />');
      return `<p>${lines}</p>`;
    })
    .join('');
}

