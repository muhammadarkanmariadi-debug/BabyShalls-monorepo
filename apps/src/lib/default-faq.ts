export interface DefaultFaqItem {
  id: string;
  category: string;
  question: string;
  answer: string;
  isActive?: boolean;
}

export const DEFAULT_FAQ_ITEMS: DefaultFaqItem[] = [
  {
    id: 'faq-1',
    category: 'shopping',
    question: 'How do I place an order at BabyShalls?',
    answer:
      'Select your favorite books or toys from the catalog, specify the quantity, and click "+ Add to Cart". On the checkout page, enter your delivery address and choose your payment method (QRIS, Virtual Account, or Credit Card). Our Malang team will carefully prepare and dispatch your package.',
    isActive: true,
  },
  {
    id: 'faq-2',
    category: 'shopping',
    question: 'Can I include a gift wrap and handwritten greeting card?',
    answer:
      'Absolutely! In the Cart and Checkout pages, check the gift packaging option. We provide custom handwritten greeting cards with your personal message and our signature BabyShalls gift box.',
    isActive: true,
  },
  {
    id: 'faq-3',
    category: 'shipping',
    question: 'What courier options are available?',
    answer:
      'We partner with verified couriers via KiriminAja (JNE, J&T, SiCepat) for nationwide shipping. For the Greater Malang area, instant same-day delivery via GoSend / GrabExpress is available. You can also choose "Self Pick-up at Citraland Malang Boutique" with zero shipping fee.',
    isActive: true,
  },
  {
    id: 'faq-4',
    category: 'shipping',
    question: 'Where can I track my shipment waybill number?',
    answer:
      'The waybill tracking number updates automatically under My Account > Order History as soon as the courier picks up the package. You will also receive dispatch status notifications.',
    isActive: true,
  },
  {
    id: 'faq-5',
    category: 'returns',
    question: 'What if a book arrives damaged or has printing defects?',
    answer:
      'We provide a 100% replacement guarantee for misprinted or transit-damaged books. Simply take a photo of the defect and contact our admin via WhatsApp within 48 hours of delivery.',
    isActive: true,
  },
  {
    id: 'faq-6',
    category: 'events',
    question: 'How does workshop registration and QR e-ticketing work?',
    answer:
      'Visit the Workshops & Events page, choose your desired session, and complete the registration form. An instant QR e-ticket will be generated in your account. On workshop day at our Citraland Malang boutique, simply show the QR code at the counter for quick check-in.',
    isActive: true,
  },
];

