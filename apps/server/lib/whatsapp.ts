export type WhatsAppProvider = 'fonnte' | 'meta_cloud' | 'webhook' | 'disabled';

export interface WhatsAppConfig {
  provider: WhatsAppProvider;
  apiToken: string;
  phoneNumberId: string;
  templateName: string;
  webhookUrl: string;
  isConfigured: boolean;
}

export interface SendWhatsAppResult {
  sent: boolean;
  provider: WhatsAppProvider;
  previewLogged: boolean;
  error?: string;
}

const REQUEST_TIMEOUT_MS = 8000;

function isPlaceholderToken(token: string): boolean {
  const lower = token.toLowerCase();
  return (
    !token ||
    lower.includes('your-token') ||
    lower.includes('your-api') ||
    lower.includes('change_me') ||
    lower.includes('xxxx')
  );
}

/**
 * Normalizes Indonesian phone numbers or WhatsApp group IDs for delivery.
 * Preserves group IDs ending with `@g.us`.
 */
export function normalizeWhatsAppTarget(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.includes('@g.us')) {
    return trimmed;
  }

  let digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';

  if (digits.startsWith('0')) {
    digits = `62${digits.slice(1)}`;
  } else if (digits.startsWith('8')) {
    digits = `62${digits}`;
  }
  return digits;
}

export function getWhatsAppConfig(): WhatsAppConfig {
  const rawProvider = (process.env.WHATSAPP_PROVIDER || '').trim().toLowerCase();
  const apiToken = (process.env.WHATSAPP_API_TOKEN || '').trim();
  const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const templateName = (process.env.WHATSAPP_TEMPLATE_NAME || '').trim();
  const webhookUrl = (process.env.WHATSAPP_WEBHOOK_URL || '').trim();

  let provider: WhatsAppProvider = 'fonnte';
  if (rawProvider === 'disabled' || rawProvider === 'off' || rawProvider === 'none') {
    provider = 'disabled';
  } else if (rawProvider === 'meta_cloud' || rawProvider === 'meta') {
    provider = 'meta_cloud';
  } else if (rawProvider === 'webhook' || rawProvider === 'custom') {
    provider = 'webhook';
  } else {
    provider = 'fonnte';
  }

  let isConfigured = false;
  if (provider === 'fonnte') {
    isConfigured = !isPlaceholderToken(apiToken);
  } else if (provider === 'meta_cloud') {
    isConfigured = !isPlaceholderToken(apiToken) && Boolean(phoneNumberId);
  } else if (provider === 'webhook') {
    isConfigured = Boolean(webhookUrl) && /^https?:\/\//i.test(webhookUrl);
  }

  return {
    provider,
    apiToken,
    phoneNumberId,
    templateName,
    webhookUrl,
    isConfigured,
  };
}

export function isWhatsAppConfigured(): boolean {
  return getWhatsAppConfig().isConfigured;
}

export async function sendWhatsAppMessage(params: {
  to: string;
  message: string;
  metadata?: Record<string, unknown>;
}): Promise<SendWhatsAppResult> {
  const config = getWhatsAppConfig();
  const target = normalizeWhatsAppTarget(params.to);

  if (!target) {
    return {
      sent: false,
      provider: config.provider,
      previewLogged: false,
      error: 'Empty WhatsApp target.',
    };
  }

  if (!config.isConfigured || config.provider === 'disabled') {
    console.info(
      `[WhatsApp Fallback Preview] Provider: ${config.provider} | To: ${target}\n${params.message}`
    );
    return { sent: false, provider: config.provider, previewLogged: true };
  }

  try {
    let response: Response;

    if (config.provider === 'fonnte') {
      response = await fetch('https://api.fonnte.com/send', {
        method: 'POST',
        headers: {
          Authorization: config.apiToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          target,
          message: params.message,
          countryCode: '62',
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } else if (config.provider === 'meta_cloud') {
      const payload = config.templateName
        ? {
            messaging_product: 'whatsapp',
            to: target,
            type: 'template',
            template: {
              name: config.templateName,
              language: { code: 'id' },
            },
          }
        : {
            messaging_product: 'whatsapp',
            to: target,
            type: 'text',
            text: { body: params.message },
          };

      response = await fetch(
        `https://graph.facebook.com/v21.0/${encodeURIComponent(config.phoneNumberId)}/messages`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${config.apiToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        }
      );
    } else {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (!isPlaceholderToken(config.apiToken)) {
        headers.Authorization = `Bearer ${config.apiToken}`;
      }
      response = await fetch(config.webhookUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          to: target,
          message: params.message,
          metadata: params.metadata ?? {},
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    }

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      console.warn(
        `[WhatsApp Error] Provider ${config.provider} responded ${response.status}: ${errText.slice(0, 240)}`
      );
      return {
        sent: false,
        provider: config.provider,
        previewLogged: true,
        error: `HTTP ${response.status}`,
      };
    }

    return { sent: true, provider: config.provider, previewLogged: false };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`[WhatsApp Error] Failed sending to ${target} via ${config.provider}:`, message);
    return {
      sent: false,
      provider: config.provider,
      previewLogged: true,
      error: message,
    };
  }
}

