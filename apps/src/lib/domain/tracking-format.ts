export interface TrackingStepLike {
  timestamp?: string | null;
  date?: string | null;
  rawDate?: string | null;
  status?: string | null;
  message?: string | null;
  description?: string | null;
  location?: string | null;
}

function parseSafeDate(raw: string): Date | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const ymd = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (ymd) {
    const [, y, m, d, hh, mm, ss = '00'] = ymd;
    const candidate = new Date(`${y}-${m}-${d}T${hh}:${mm}:${ss}+07:00`);
    return Number.isNaN(candidate.getTime()) ? null : candidate;
  }

  const dmy = trimmed.match(/^(\d{2})[-/](\d{2})[-/](\d{4})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/);
  if (dmy) {
    const [, d, m, y, hh = '00', mm = '00', ss = '00'] = dmy;
    const candidate = new Date(`${y}-${m}-${d}T${hh}:${mm}:${ss}+07:00`);
    return Number.isNaN(candidate.getTime()) ? null : candidate;
  }

  const ms = Date.parse(trimmed);
  if (!Number.isNaN(ms)) {
    return new Date(ms);
  }
  return null;
}

/**
 * Safely formats a courier tracking checkpoint timestamp without ever returning "Invalid Date".
 */
export function formatTrackingDate(
  step: TrackingStepLike,
  options: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  },
  locale = 'en-US'
): string {
  const raw = String(step.timestamp || step.date || step.rawDate || '').trim();
  if (!raw) return '';
  const parsed = parseSafeDate(raw);
  if (!parsed) return raw;
  return parsed.toLocaleString(locale, options);
}

export function getTrackingMessage(step: TrackingStepLike): string {
  return String(step.message || step.description || '').trim();
}

export function getTrackingStatus(step: TrackingStepLike): string {
  if (step.status && step.status.trim()) {
    return step.status.trim().replace(/_/g, ' ');
  }
  const msg = getTrackingMessage(step).toLowerCase();
  if (msg.includes('delivered') || msg.includes('terkirim') || msg.includes('diterima oleh')) {
    return 'DELIVERED';
  }
  if (msg.includes('courier') || msg.includes('antar') || msg.includes('on delivery')) {
    return 'OUT FOR DELIVERY';
  }
  if (msg.includes('return') || msg.includes('retur')) {
    return 'RETURNED';
  }
  if (msg.includes('manifest') || msg.includes('pickup') || msg.includes('pick up')) {
    return 'PICKED UP';
  }
  return 'IN TRANSIT';
}

