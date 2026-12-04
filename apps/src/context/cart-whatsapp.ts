import type { CartItem, GiftWrappingState } from '@/types';
import { formatIDR } from '@/lib/utils';

export const GIFT_PRICES = {
  birthdayCard: 15000,
  customRibbon: 10000,
  signatureBox: 35000,
} as const;

export const initialGiftWrapping: GiftWrappingState = {
  birthdayCard: false,
  cardMessage: '',
  customRibbon: false,
  signatureBox: false,
};

export interface WhatsAppOrderUrlParams {
  items: CartItem[];
  subtotal: number;
  giftWrapping: GiftWrappingState;
  giftWrappingCost: number;
  grandTotal: number;
  customerName: string;
  deliveryMethod: string;
  deliveryAddress?: string;
  customerPhone?: string;
}

/** Builds a pre-filled WhatsApp checkout summary URL for BabyShalls Malang store. */
export function buildWhatsAppOrderUrl({
  items,
  subtotal,
  giftWrapping,
  giftWrappingCost,
  grandTotal,
  customerName,
  deliveryMethod,
  deliveryAddress,
  customerPhone,
}: WhatsAppOrderUrlParams): string {
  const waNumber = '6281234567890';

  let text = `Hello BabyShalls! 🌿✨\nI would like to place an order for children's books & toys:\n\n`;

  if (items.length === 0) {
    text += `(No products selected yet)\n\n`;
  } else {
    items.forEach((item, idx) => {
      text += `${idx + 1}. *${item.product.title}* (${item.quantity}x) — ${formatIDR(item.product.price * item.quantity)}\n`;
    });
    text += `\n*Product Subtotal:* ${formatIDR(subtotal)}\n`;
  }

  const giftsChosen: string[] = [];
  if (giftWrapping.birthdayCard) giftsChosen.push(`Birthday Card (+${formatIDR(GIFT_PRICES.birthdayCard)})`);
  if (giftWrapping.customRibbon) giftsChosen.push(`Custom Gift Ribbon (+${formatIDR(GIFT_PRICES.customRibbon)})`);
  if (giftWrapping.signatureBox) giftsChosen.push(`Signature Hamper Box (+${formatIDR(GIFT_PRICES.signatureBox)})`);

  if (giftsChosen.length > 0) {
    text += `\n🎁 *Gift Wrapping Add-ons:* ${giftsChosen.join(', ')}\n`;
    text += `*Gift Wrapping Fee:* ${formatIDR(giftWrappingCost)}\n`;
    if (giftWrapping.cardMessage) {
      text += `*Card Greeting Note:*\n"${giftWrapping.cardMessage}"\n`;
    }
  }

  text += `\n💰 *Estimated Total:* ${formatIDR(grandTotal)}\n\n`;
  text += `👤 *Customer Name:* ${customerName || '-'}\n`;
  if (customerPhone) text += `📞 *WhatsApp:* ${customerPhone}\n`;
  text += `📍 *Delivery Method:* ${deliveryMethod}\n`;
  if (deliveryAddress && deliveryMethod !== 'Self Pick-up (Citraland Puncak Tidar)') {
    text += `🏠 *Delivery Address:* ${deliveryAddress}\n`;
  }

  text += `\nPlease confirm stock availability & payment details. Thank you! 🤍`;

  return `https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`;
}

