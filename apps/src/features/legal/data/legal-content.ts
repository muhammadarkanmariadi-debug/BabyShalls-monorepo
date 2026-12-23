export interface LegalSection {
  id: string;
  number: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
  note?: string;
}

export interface LegalHighlight {
  label: string;
  value: string;
  detail: string;
}

export const LEGAL_LAST_UPDATED = 'December 24, 2026';

export const TERMS_HIGHLIGHTS: LegalHighlight[] = [
  {
    label: 'Merchant',
    value: "Baby Shall's Books & Gifts",
    detail: 'Citraland Puncak Tidar Blok HH-26, Malang',
  },
  {
    label: 'Payment Security',
    value: 'iPaymu Licensed Gateway',
    detail: 'QRIS, Virtual Accounts, E-Wallets & Cards',
  },
  {
    label: 'Shipping Origin',
    value: 'Kota Malang, East Java',
    detail: 'Nationwide couriers & free boutique pick-up',
  },
  {
    label: 'Data Protection',
    value: 'Privacy & UU PDP Aligned',
    detail: 'No stored card numbers or sold personal data',
  },
];

export const TERMS_AND_POLICY_SECTIONS: LegalSection[] = [
  {
    id: 'merchant-identity',
    number: '01',
    title: 'Merchant Identity & Scope',
    paragraphs: [
      'Welcome to BabyShalls ("Baby Shall\'s Books & Gifts", "we", "our", or "us"). These Terms of Service and Privacy Policy govern your access to and purchases made through our official website at https://babyshalls.com and our physical boutique located at Citraland Puncak Tidar Blok HH-26, Kota Malang, Jawa Timur 65146, Indonesia.',
      'By browsing our catalog, registering a customer account, booking a family workshop, submitting a custom book request, or placing an order, you confirm that you have read, understood, and agreed to these terms.',
    ],
    bullets: [
      'Business Name: Baby Shall\'s Books & Gifts (BabyShalls)',
      'Store Address: Citraland Puncak Tidar Blok HH-26, Kota Malang, Jawa Timur 65146, Indonesia',
      'Registered Phone / WhatsApp: 081384086083 (+62 813-8408-6083)',
      'Operating Hours: Daily, 10:00 AM – 5:00 PM WIB',
      'Official Support Email: halo@babyshalls.com',
      'Official Website: https://babyshalls.com',
    ],
  },
  {
    id: 'account-eligibility',
    number: '02',
    title: 'Customer Accounts & Eligibility',
    paragraphs: [
      'To place orders, save delivery addresses, view waybill tracking, or manage event e-tickets, you may register an account using a valid email address or Google Sign-In. You are responsible for keeping your login credentials confidential and ensuring all contact and delivery details are accurate.',
      'Purchases must be made by individuals aged 18 years or older, or under the supervision of a parent or legal guardian. We reserve the right to suspend or cancel accounts involved in fraudulent activity, payment abuse, or misuse of promotional vouchers.',
    ],
  },
  {
    id: 'products-pricing',
    number: '03',
    title: 'Products, Curation & Pricing',
    paragraphs: [
      'BabyShalls curates new children\'s books, Montessori-inspired educational wooden toys, customizable gift hampers, UV-C sterilized preloved children\'s books, and in-store weekend workshops. All prices displayed on our website are listed in Indonesian Rupiah (IDR) and are subject to change without prior notice prior to order confirmation.',
      'While we make every effort to display accurate stock availability, product photography, and condition descriptions, occasional discrepancies may occur. If an ordered item becomes unexpectedly unavailable after payment, we will notify you promptly to arrange an alternative title or a full refund.',
    ],
    bullets: [
      'Brand-New Items: Factory-sealed or publisher-new condition.',
      'Curated Preloved Books: Individually inspected for page completeness, cleaned with child-safe sanitizers, sterilized using UV-C light, and graded transparently.',
      'Promotional Vouchers: Unless explicitly stated otherwise, promo codes cannot be stacked with discounted sale prices; checkout totals are always validated server-side.',
    ],
  },
  {
    id: 'orders-payments',
    number: '04',
    title: 'Orders & Payment Processing',
    paragraphs: [
      'All online payments on BabyShalls are securely processed through our integrated licensed Indonesian payment gateway, iPaymu (with support for other licensed Indonesian payment gateway partners such as Midtrans). Supported payment methods include Bank Virtual Accounts (BCA, BNI, BRI, Mandiri, Permata, and others), QRIS, E-Wallets, Convenience Stores, and Credit/Debit Cards.',
      'An order is considered confirmed once payment settlement is verified directly with our payment gateway server. Unpaid orders remain in Pending Payment status for 24 hours; if payment is not completed before expiry, the order is automatically cancelled and reserved stock is released back to inventory.',
    ],
    note: 'BabyShalls never asks for your banking PIN, OTP code, or full card details via chat or phone. All transactions occur exclusively through the official hosted checkout page of iPaymu or our active licensed payment gateway partner.',
  },
  {
    id: 'shipping-delivery',
    number: '05',
    title: 'Shipping, Delivery & Boutique Pick-Up',
    paragraphs: [
      'All physical orders are packed and dispatched from our boutique in Kota Malang, East Java. Shipping rates are calculated automatically at checkout based on package weight, destination district, and selected courier service.',
    ],
    bullets: [
      'Dispatch Schedule: Confirmed orders are typically processed and handed over to the courier within 1–2 business days (excluding national public holidays).',
      'Nationwide Couriers: Delivery across Indonesia via verified partners including JNE, J&T Express, SiCepat, and other supported couriers.',
      'Greater Malang Instant Delivery: Same-day courier options available within Malang service coverage.',
      'Self Pick-Up at Boutique: Complimentary pick-up at Citraland Puncak Tidar Blok HH-26, Malang during operating hours once your order status shows ready for collection.',
    ],
  },
  {
    id: 'workshops-requests',
    number: '06',
    title: 'Workshops, Events & Book Requests',
    paragraphs: [
      'Workshop and event bookings are subject to seat quota availability. Upon successful registration and payment, a digital QR e-ticket is issued in your account for smooth check-in at our Citraland Malang boutique.',
      'Custom Book Requests (sourcing titles not currently listed in our catalog) are fulfilled based on publisher and import availability. Pricing and estimated arrival timelines are confirmed via WhatsApp before any payment commitment is required.',
    ],
  },
  {
    id: 'returns-refunds-ref',
    number: '07',
    title: 'Cancellations, Returns & Refunds',
    paragraphs: [
      'We stand behind the quality of every book, wooden toy, and hamper we send. Unpaid orders may be cancelled instantly from your account, while paid orders before shipment can be requested for cancellation with a 48-hour review SLA.',
      'For items that arrive damaged, misprinted, or incorrect, you may submit a Return & Refund request within 3 calendar days of delivery/order completion with photo or unboxing video evidence. Full eligibility rules, timelines, and refund channels are detailed in our dedicated Refund & Return Policy page.',
    ],
  },
  {
    id: 'intellectual-property',
    number: '08',
    title: 'Intellectual Property & Acceptable Use',
    paragraphs: [
      'All original content on babyshalls.com—including logos, mascot illustrations, store photography, editorial copy, layout design, and software—is the property of BabyShalls or its licensors and is protected under applicable Indonesian intellectual property laws.',
      'You agree not to copy, scrape, redistribute, reverse-engineer, or exploit any part of our platform for commercial purposes without prior written consent, nor attempt to interfere with site security or payment workflows.',
    ],
  },
  {
    id: 'privacy-policy',
    number: '09',
    title: 'Privacy Policy & Personal Data Protection',
    paragraphs: [
      'Your family\'s privacy matters deeply to us. We collect, process, and safeguard personal data in accordance with Indonesia\'s Personal Data Protection Law (UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi / UU PDP).',
    ],
    bullets: [
      'Information We Collect: Full name, email address, phone/WhatsApp number, saved shipping addresses, order & workshop booking history, and any photos/videos voluntarily uploaded for return or refund claims.',
      'How We Use Your Data: To verify and fulfill orders, generate shipping waybills, process payments and refunds, issue workshop QR e-tickets, send order status notifications, and provide customer care.',
      'Payment Data Security: We do not store raw credit/debit card numbers, CVV codes, or e-wallet credentials on our servers. All sensitive payment inputs are encrypted and handled directly by iPaymu (or our active licensed payment gateway partner such as Midtrans).',
      'Limited Third-Party Sharing: Personal data is shared strictly on a need-to-know basis with iPaymu and licensed payment gateway partners (payment processing), shipping/logistics partners (delivery & tracking), and transactional email providers. We never sell or rent your personal data to third parties.',
      'Cookies & Local Storage: Used solely to preserve shopping cart items, secure login sessions, and essential storefront functionality.',
      'Your Rights: You may view or update your profile and addresses anytime under My Account, or contact halo@babyshalls.com to request data correction, marketing opt-out, or account deletion.',
    ],
  },
  {
    id: 'governing-law',
    number: '10',
    title: 'Limitation of Liability, Updates & Governing Law',
    paragraphs: [
      'To the maximum extent permitted by law, BabyShalls shall not be liable for indirect or consequential delays caused by force majeure events, natural disasters, or third-party logistics disruptions beyond our reasonable control, though our support team will always assist in resolving courier claims.',
      'These Terms & Policy are governed by and construed in accordance with the laws of the Republic of Indonesia. Any dispute arising out of transactions on babyshalls.com will first be resolved amicably through our Customer Support team. We may update this page periodically; the "Last Updated" date reflects the latest active version.',
    ],
  },
];

export const REFUND_HIGHLIGHTS: LegalHighlight[] = [
  {
    label: 'Return Window',
    value: 'Within 3 Days',
    detail: 'From delivery / order completion (48h ideal for damage)',
  },
  {
    label: 'Review SLA',
    value: '48h – 72h',
    detail: '48h for cancellations, 72h for return & refund claims',
  },
  {
    label: 'Refund Timeline',
    value: '2–5 / 3–14 Days',
    detail: '2–5 biz days bank transfer; 3–14 for gateway reversals',
  },
  {
    label: 'Defective Items',
    value: '100% Covered',
    detail: 'Replacement or full refund + return shipping on us',
  },
];

export const REFUND_POLICY_SECTIONS: LegalSection[] = [
  {
    id: 'order-cancellation',
    number: '01',
    title: 'Order Cancellation Policy',
    paragraphs: [
      'Plans can change, and we aim to make order cancellations clear and fair depending on your order\'s fulfillment stage:',
    ],
    bullets: [
      'Pending Payment (Unpaid): You can cancel immediately at any time from My Account → Order History with no charge.',
      'Paid or Processing (Before Waybill Issued): You may submit a Cancellation Request directly from your Order Detail page. Our team reviews requests within 48 hours. Once approved, a full 100% refund is initiated.',
      'Shipped (Waybill Issued / Handed to Courier): Once a parcel has been picked up by the courier, it can no longer be cancelled mid-transit. Please wait for delivery and submit a Return & Refund request if eligible.',
    ],
  },
  {
    id: 'return-eligibility',
    number: '02',
    title: 'Return & Refund Eligibility',
    paragraphs: [
      'You may request a Return & Refund or Refund Only through your account while an order is in Shipped status or within 3 calendar days after the order is delivered or marked Completed. For transit damage or printing defects, we recommend reporting within 48 hours of receipt so we can expedite replacement or courier claims.',
    ],
    bullets: [
      'Transit Damage: Books with torn/crushed pages, water damage, or wooden toys arriving broken due to courier handling.',
      'Manufacturing or Printing Defects: Missing pages, misprinted/upside-down bindings, or defective toy components.',
      'Wrong or Missing Items: Receiving an incorrect title, variant, or quantity different from your confirmed order.',
      'Out-of-Stock After Payment: Rare inventory discrepancies where a paid item cannot be fulfilled.',
    ],
  },
  {
    id: 'non-refundable-items',
    number: '03',
    title: 'Non-Returnable & Non-Refundable Cases',
    paragraphs: [
      'To keep our books and toys hygienic and safe for children, the following items are not eligible for return or refund unless they arrive defective or incorrect:',
    ],
    bullets: [
      'Change-of-mind returns after shrink-wrap seals or product packaging have been opened.',
      'Minor cosmetic wear on Curated Preloved books that was transparently disclosed in the product condition grade and photos prior to purchase.',
      'Custom gift hampers and personalized handwritten greeting cards once assembly has begun (damaged items inside a hamper remain covered).',
      'Claims submitted past the 3-day post-delivery eligibility window or without supporting photo/video evidence.',
    ],
  },
  {
    id: 'how-to-request',
    number: '04',
    title: 'How to Submit a Return or Refund Request',
    paragraphs: [
      'Every cancellation, return, and refund request is tracked transparently inside your BabyShalls account with a unique resolution reference number (RF-YYYYMMDD-XXXXXX).',
    ],
    bullets: [
      'Step 1: Sign in and open My Account → Order History, then select the relevant order.',
      'Step 2: Click "Request Cancel" (for pre-shipment orders) or "Request Return / Refund" (for shipped/completed orders).',
      'Step 3: Select the affected item(s), quantity, resolution type (Refund Only or Return & Refund), and reason.',
      'Step 4: Upload 1 to 6 clear photos or a continuous unboxing video showing the shipping label, outer parcel, and product defect.',
      'Step 5: If you paid via Virtual Account or a method requiring manual transfer, enter your Indonesian bank account details (Bank Name, Account Number, Account Holder Name).',
      'Step 6: Our team will review your submission within 72 hours and notify you via account notification and email.',
    ],
    note: 'Need help filing a claim? You may also reach our Customer Care team via WhatsApp or email at halo@babyshalls.com with your Order Number and unboxing evidence.',
  },
  {
    id: 'return-shipping',
    number: '05',
    title: 'Return Shipping & Inspection',
    paragraphs: [
      'If your request is approved as Return & Refund, please pack the item securely in its original packaging and ship it back to our Malang boutique:',
    ],
    bullets: [
      'Return Address: Baby Shall\'s Books & Gifts, Citraland Puncak Tidar Blok HH-26, Kota Malang, Jawa Timur 65146, Indonesia.',
      'Waybill Submission: After sending the return parcel, enter the return courier name and tracking waybill number on your Order Detail page so our team can track its arrival.',
      'Return Shipping Cost: BabyShalls covers 100% of return shipping costs when the return is due to our error, printing defect, or verified transit damage.',
      'Inspection: Once the parcel arrives at our boutique, our team verifies item condition within 1–2 business days and proceeds immediately to refund disbursement or replacement.',
    ],
  },
  {
    id: 'refund-calculation-timelines',
    number: '06',
    title: 'Refund Calculation & Disbursement Timelines',
    paragraphs: [
      'Approved refunds are calculated accurately and processed via one of two verified disbursement channels depending on your original payment method:',
    ],
    bullets: [
      'Pro-Rata Discount Calculation: For partial refunds on orders that used a voucher/coupon, the voucher discount is prorated proportionally across the refunded item(s).',
      'Original Shipping Fees: Refunded in full for pre-shipment cancellations or verified full-order returns caused by store error or defective items.',
      'Manual Bank Transfer Refund (iPaymu, Virtual Accounts & Other Channels): Transferred directly to the Indonesian bank account you provided within 2–5 business days after approval/return verification. Transfer reference proof is attached to your order resolution record.',
      'Direct Gateway Reversal (Cards / Eligible E-Wallets Where Supported): Where supported by the active payment gateway (such as Midtrans) and card issuer, refunds may be returned directly to your original payment instrument within 3–14 business days depending on your bank.',
    ],
  },
  {
    id: 'workshop-event-refunds',
    number: '07',
    title: 'Workshop & Event Ticket Policy',
    paragraphs: [
      'Because workshop seats, craft materials, and facilitator slots are reserved per child in advance, our event refund rules are structured as follows:',
    ],
    bullets: [
      'Cancellation by BabyShalls: If we cancel or reschedule a workshop and you cannot attend the new date, you will receive a 100% full refund.',
      'Cancellation by Participant (48+ Hours Before Event): Eligible for a full refund or free reschedule to another upcoming session.',
      'Less Than 24 Hours Before Event: Non-refundable, but you may transfer your QR e-ticket to a friend or sibling at no extra cost by notifying us via WhatsApp prior to check-in.',
    ],
  },
  {
    id: 'dispute-support',
    number: '08',
    title: 'Customer Support & Dispute Resolution',
    paragraphs: [
      'Our team in Malang is committed to resolving every concern fairly and promptly. If you have questions about an active refund request, bank transfer proof, or payment settlement status, please contact us daily between 10:00 AM and 5:00 PM WIB via Phone/WhatsApp at 081384086083 (+62 813-8408-6083) or email at halo@babyshalls.com.',
    ],
  },
];

