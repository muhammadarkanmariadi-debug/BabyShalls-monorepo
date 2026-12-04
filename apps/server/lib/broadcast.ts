import { prisma } from './prisma';
import { buildBroadcastEmailHtml, sendEmail } from './mailer';

export interface DispatchBroadcastParams {
  type: 'PROMO' | 'EVENT' | 'CUSTOM';
  referenceId?: string | null;
  subject: string;
  badgeText?: string;
  headline?: string;
  messageHtml: string;
  highlightCode?: string | null;
  ctaLabel?: string;
  ctaUrl?: string;
}

/**
 * Dispatches an opt-in broadcast email to active USER subscribers, logs the result
 * in `BroadcastLog`, and returns delivery counts alongside the created log record.
 */
export async function dispatchBroadcastToSubscribers(params: DispatchBroadcastParams) {
  const html = buildBroadcastEmailHtml({
    badgeText: params.badgeText,
    headline: params.headline,
    messageHtml: params.messageHtml,
    highlightCode: params.highlightCode,
    ctaLabel: params.ctaLabel,
    ctaUrl: params.ctaUrl,
  });

  const subscribers = await prisma.user.findMany({
    where: { emailOptIn: true, role: 'USER' },
    select: { email: true },
  });

  const eligibleEmails = subscribers
    .map((s) => s.email)
    .filter((email) => email && !email.endsWith('@guest.babyshalls.local'));

  let sentCount = 0;
  for (const to of eligibleEmails) {
    const res = await sendEmail({
      to,
      subject: params.subject,
      html,
    });
    if (res.sent || res.previewLogged) {
      sentCount += 1;
    }
  }

  const recipientCount = eligibleEmails.length;
  const status =
    recipientCount === 0
      ? 'SKIPPED'
      : sentCount === recipientCount
        ? 'SENT'
        : sentCount > 0
          ? 'PARTIAL'
          : 'FAILED';

  const log = await prisma.broadcastLog.create({
    data: {
      type: params.type,
      referenceId: params.referenceId ?? null,
      subject: params.subject,
      recipientCount,
      sentCount,
      status,
    },
  });

  return { log, sentCount, recipientCount, status };
}

