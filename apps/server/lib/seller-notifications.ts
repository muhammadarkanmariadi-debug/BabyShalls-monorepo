import { sendSellerNewOrderEmail } from './mailer';
import { normalizeWhatsAppTarget, sendWhatsAppMessage } from './whatsapp';

const FRONTEND_URL = (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/+$/, '');

export interface SellerPaidOrderItem {
  name: string;
  sku?: string | null;
  condition?: string | null;
  prelovedGrade?: string | null;
  quantity: number;
  price: number;
}

export interface SellerPaidOrderPayload {
  orderNumber: string;
  customerName: string;
  customerEmail?: string | null;
  customerPhone?: string | null;
  shippingAddress: string;
  shippingCourier?: string | null;
  shippingService?: string | null;
  paymentMethod?: string | null;
  paidAt?: string | Date | null;
  subtotal: number;
  discountAmount?: number;
  couponCode?: string | null;
  shippingCost: number;
  totalAmount: number;
  isGift?: boolean;
  giftNote?: string | null;
  orderNotes?: string | null;
  items: SellerPaidOrderItem[];
}

function formatIDR(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(value);
}

export function parseRecipientList(raw?: string | null): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const results: string[] = [];
  for (const part of raw.split(/[,;]/)) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    results.push(trimmed);
  }
  return results;
}

export function resolveSellerNotificationEmails(): string[] {
  const configured = parseRecipientList(process.env.SELLER_NOTIFICATION_EMAIL);
  if (configured.length > 0) return configured;
  const fallbackAdmin = parseRecipientList(process.env.SEED_ADMIN_EMAIL);
  if (fallbackAdmin.length > 0) return fallbackAdmin;
  return parseRecipientList(process.env.SMTP_FROM_EMAIL || 'babyshalls8@gmail.com');
}

export function resolveSellerNotificationWhatsApps(): string[] {
  const configured = parseRecipientList(process.env.SELLER_NOTIFICATION_WA);
  if (configured.length > 0) {
    return Array.from(new Set(configured.map(normalizeWhatsAppTarget).filter(Boolean)));
  }
  const fallbackWa = parseRecipientList(process.env.NEXT_PUBLIC_WA_NUMBER);
  return Array.from(new Set(fallbackWa.map(normalizeWhatsAppTarget).filter(Boolean)));
}

export function buildSellerOrderWhatsAppMessage(order: SellerPaidOrderPayload): string {
  const courierLabel = order.shippingCourier
    ? `${order.shippingCourier.toUpperCase()}${order.shippingService ? ` ${order.shippingService}` : ''}`
    : 'Malang Boutique Pickup / Store Courier';
  const paymentLabel = order.paymentMethod || 'Online Payment Gateway';
  const totalUnits = order.items.reduce((sum, it) => sum + (it.quantity || 1), 0);

  const itemLines = order.items.map((it) => {
    const cond = it.condition
      ? it.condition === 'PRELOVED'
        ? `Preloved${it.prelovedGrade ? ` - ${it.prelovedGrade}` : ''}`
        : 'New'
      : '';
    const skuPart = it.sku ? ` (${it.sku})` : '';
    const condPart = cond ? ` [${cond}]` : '';
    return `- ${it.quantity}x ${it.name}${skuPart}${condPart}`;
  });

  const sections: string[] = [
    '*NEW PAID ORDER - BabyShalls*',
    `Order: ${order.orderNumber}`,
    `Total: ${formatIDR(order.totalAmount)} (${paymentLabel})`,
    '',
    `Customer: ${order.customerName}${order.customerPhone ? ` (${order.customerPhone})` : ''}`,
    `Courier: ${courierLabel}`,
    `Address: ${order.shippingAddress}`,
    '',
    `Items (${totalUnits} ${totalUnits === 1 ? 'pc' : 'pcs'}):`,
    ...itemLines,
  ];

  const noteParts: string[] = [];
  if (order.isGift) {
    noteParts.push(order.giftNote ? `Gift Wrap: ${order.giftNote}` : 'Gift Wrap requested');
  }
  if (order.orderNotes) {
    noteParts.push(`Note: ${order.orderNotes}`);
  }
  if (noteParts.length > 0) {
    sections.push('', ...noteParts);
  }

  sections.push('', `Admin: ${FRONTEND_URL}/admin?tab=orders`);
  return sections.join('\n');
}

/**
 * Dispatches paid-order alerts to seller email(s) and WhatsApp recipient(s)
 * in parallel without throwing, so payment webhooks always succeed promptly.
 */
export async function notifySellerPaidOrder(order: SellerPaidOrderPayload): Promise<{
  emailsSent: number;
  whatsappSent: number;
}> {
  const emailTargets = resolveSellerNotificationEmails();
  const waTargets = resolveSellerNotificationWhatsApps();
  const waMessage = buildSellerOrderWhatsAppMessage(order);

  const emailTasks = emailTargets.map((to) =>
    sendSellerNewOrderEmail({
      to,
      ...order,
    })
  );

  const waTasks = waTargets.map((to) =>
    sendWhatsAppMessage({
      to,
      message: waMessage,
      metadata: {
        event: 'order.paid',
        orderNumber: order.orderNumber,
        grandTotal: order.totalAmount,
        customerName: order.customerName,
      },
    })
  );

  const [emailResults, waResults] = await Promise.all([
    Promise.allSettled(emailTasks),
    Promise.allSettled(waTasks),
  ]);

  const emailsSent = emailResults.filter((r) => r.status === 'fulfilled' && r.value.sent).length;
  const whatsappSent = waResults.filter((r) => r.status === 'fulfilled' && r.value.sent).length;

  return { emailsSent, whatsappSent };
}

