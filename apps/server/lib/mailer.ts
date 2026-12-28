import nodemailer from 'nodemailer';
import { sanitizeBroadcastHtml } from './admin-validation';

const SMTP_HOST = process.env.SMTP_HOST?.trim() || '';
const SMTP_PORT = Number(process.env.SMTP_PORT || 587);
const SMTP_SECURE = process.env.SMTP_SECURE === 'true';
const SMTP_USER = process.env.SMTP_USER?.trim() || '';
const SMTP_PASS = process.env.SMTP_PASS?.trim() || '';
const SMTP_FROM_NAME = process.env.SMTP_FROM_NAME || 'BabyShalls Malang';
const SMTP_FROM_EMAIL = process.env.SMTP_FROM_EMAIL || SMTP_USER || 'halo@babyshalls.com';
const FRONTEND_URL = (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/+$/, '');

export function isEmailConfigured(): boolean {
  return Boolean(
    SMTP_HOST &&
      SMTP_USER &&
      SMTP_PASS &&
      !SMTP_PASS.includes('your-smtp') &&
      !SMTP_PASS.includes('xxxx') &&
      !SMTP_PASS.includes('app-password')
  );
}

const transporter = isEmailConfigured()
  ? nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_SECURE,
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
      },
    })
  : null;

function formatIDR(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(value);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getLogoUrl(): string {
  return `${FRONTEND_URL}/images/brand/babyshalls-logo.webp`;
}

function wrapEmailLayout(title: string, bodyContent: string): string {
  const logoUrl = escapeHtml(getLogoUrl());
  const homeUrl = escapeHtml(FRONTEND_URL);
  const accountUrl = escapeHtml(`${FRONTEND_URL}/account`);
  const shopUrl = escapeHtml(`${FRONTEND_URL}/shop`);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#FFF6EA;font-family:'Poppins','Segoe UI',Tahoma,Geneva,Verdana,sans-serif;color:#4A2A1C;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FFF6EA;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#FFFFFF;border:1px solid #E6D2C0;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="padding:20px 28px;background-color:#FFFFFF;border-bottom:1px solid #F2E4D6;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td valign="middle">
                    <table role="presentation" cellspacing="0" cellpadding="0">
                      <tr>
                        <td valign="middle" style="padding-right:12px;">
                          <img src="${logoUrl}" alt="BabyShalls" height="36" style="display:block;height:36px;width:auto;border:0;" />
                        </td>
                        <td valign="middle">
                          <div style="font-family:'Quicksand','Poppins',sans-serif;font-size:18px;font-weight:700;color:#4A2A1C;line-height:1.15;">BabyShalls</div>
                          <div style="font-size:11px;color:#7A5644;margin-top:2px;">Curated Children&rsquo;s Books &amp; Educational Wooden Toys</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td align="right" valign="middle">
                    <span style="display:inline-block;padding:5px 10px;background-color:#FFFBF5;border:1px solid #F2E4D6;border-radius:999px;font-size:11px;font-weight:600;color:#7A5644;white-space:nowrap;">
                      Malang Boutique
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              ${bodyContent}
            </td>
          </tr>
          <tr>
            <td style="background-color:#FFFBF5;padding:20px 28px;border-top:1px solid #F2E4D6;text-align:center;font-size:11px;line-height:1.65;color:#7A5644;">
              <div style="font-weight:600;color:#4A2A1C;">BabyShalls Boutique Malang</div>
              <div style="margin-top:2px;">Citraland Puncak Tidar Blok HH-26, Malang City, East Java &middot; Open Daily 10:00 AM &ndash; 5:00 PM WIB</div>
              <div style="margin-top:8px;">
                <a href="${shopUrl}" style="color:#B05A26;text-decoration:none;font-weight:600;">Visit Storefront</a>
                <span style="color:#C9B3A5;margin:0 8px;">&middot;</span>
                <a href="${accountUrl}" style="color:#B05A26;text-decoration:none;font-weight:600;">Track Order</a>
                <span style="color:#C9B3A5;margin:0 8px;">&middot;</span>
                <a href="${homeUrl}" style="color:#B05A26;text-decoration:none;font-weight:600;">BabyShalls Home</a>
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendEmail(options: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}): Promise<{ sent: boolean; previewLogged: boolean }> {
  if (!transporter) {
    console.info(`[SMTP Fallback Preview] To: ${options.to} | Subject: ${options.subject}`);
    return { sent: false, previewLogged: true };
  }

  try {
    await transporter.sendMail({
      from: `"${SMTP_FROM_NAME}" <${SMTP_FROM_EMAIL}>`,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    });
    return { sent: true, previewLogged: false };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`[SMTP Error] Failed sending email to ${options.to}:`, message);
    console.info(`[SMTP Fallback Preview] To: ${options.to} | Subject: ${options.subject}`);
    return { sent: false, previewLogged: true };
  }
}

export function buildOtpEmailHtml(params: {
  name: string;
  otpCode: string;
  magicLinkUrl?: string;
  expiresInMinutes?: number;
}): string {
  const ttlMinutes = params.expiresInMinutes ?? 5;
  const spacedOtp = params.otpCode.trim().split('').join(' ');
  const magicLinkSection = params.magicLinkUrl
    ? `<div style="margin:22px 0 0;text-align:center;">
         <a href="${escapeHtml(params.magicLinkUrl)}" style="display:inline-block;padding:13px 28px;background-color:#B05A26;color:#FFFFFF;text-decoration:none;border-radius:8px;font-size:13px;font-weight:600;">
           Sign In Automatically
         </a>
       </div>`
    : '';

  return wrapEmailLayout(
    'BabyShalls Verification Code',
    `
    <div style="display:inline-block;padding:4px 12px;background-color:#E4ECFB;border:1px solid #92B2F3;color:#3F5FA0;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;">
      Account Verification
    </div>
    <h1 style="margin:14px 0 0;font-family:'Quicksand','Poppins',sans-serif;font-size:22px;line-height:1.3;font-weight:700;color:#4A2A1C;">
      Verify Your Sign-In Request
    </h1>
    <p style="margin:12px 0 0;font-size:13.5px;line-height:1.7;color:#7A5644;">
      Hello <strong style="color:#4A2A1C;">${escapeHtml(params.name)}</strong>, use the 6-digit one-time verification code below to confirm your BabyShalls account access:
    </p>
    <div style="margin:20px 0 0;padding:20px 18px;background-color:#FFFBF5;border:1px solid #E6D2C0;border-radius:10px;text-align:center;">
      <div style="font-size:11px;font-weight:600;color:#7A5644;letter-spacing:0.06em;text-transform:uppercase;">
        6-Digit Verification Code
      </div>
      <div style="margin-top:8px;font-family:'Courier New',Courier,monospace;font-size:32px;font-weight:700;letter-spacing:6px;color:#4A2A1C;">
        ${escapeHtml(spacedOtp)}
      </div>
      <div style="margin-top:8px;font-size:11.5px;color:#7A5644;">
        Expires in <strong style="color:#4A2A1C;">${ttlMinutes} minutes</strong> &middot; Single-use code
      </div>
    </div>
    ${magicLinkSection}
    <div style="margin:22px 0 0;padding:12px 14px;background-color:#FFFBF5;border-left:3px solid #B05A26;border-radius:4px;font-size:12px;line-height:1.6;color:#7A5644;">
      <strong style="color:#4A2A1C;">Security Notice:</strong> BabyShalls will never ask for this code via phone or WhatsApp. If you did not request this sign-in, you may safely ignore this email or update your password in Account Settings.
    </div>
    `
  );
}

export async function sendOtpEmail(params: {
  to: string;
  name: string;
  otpCode: string;
  magicLinkUrl?: string;
  expiresInMinutes?: number;
}) {
  const ttlMinutes = params.expiresInMinutes ?? 5;
  console.info(
    `\n========================================\n[OTP CODE] To: ${params.to} | OTP Code: ${params.otpCode}\n========================================\n`
  );

  const html = buildOtpEmailHtml(params);

  return sendEmail({
    to: params.to,
    subject: `[BabyShalls] Your Verification OTP Code: ${params.otpCode}`,
    html,
    text: `Hello ${params.name}, your BabyShalls OTP verification code is ${params.otpCode} (valid for ${ttlMinutes} minutes).`,
  });
}

export function buildPasswordResetEmailHtml(params: {
  name: string;
  otpCode: string;
  resetLinkUrl?: string;
  expiresInMinutes?: number;
}): string {
  const ttlMinutes = params.expiresInMinutes ?? 5;
  const spacedOtp = params.otpCode.trim().split('').join(' ');
  const resetLinkBlock = params.resetLinkUrl
    ? `<div style="margin:22px 0 0;text-align:center;">
         <a href="${escapeHtml(params.resetLinkUrl)}" style="display:inline-block;padding:13px 28px;background-color:#B05A26;color:#FFFFFF;text-decoration:none;border-radius:8px;font-size:13px;font-weight:600;">
           Reset Password Now
         </a>
       </div>`
    : '';

  return wrapEmailLayout(
    'BabyShalls Password Reset',
    `
    <div style="display:inline-block;padding:4px 12px;background-color:#FFF1C7;border:1px solid #F7C94B;color:#8A5A00;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;">
      Password Reset
    </div>
    <h1 style="margin:14px 0 0;font-family:'Quicksand','Poppins',sans-serif;font-size:22px;line-height:1.3;font-weight:700;color:#4A2A1C;">
      Reset Your Account Password
    </h1>
    <p style="margin:12px 0 0;font-size:13.5px;line-height:1.7;color:#7A5644;">
      Hello <strong style="color:#4A2A1C;">${escapeHtml(params.name)}</strong>, enter the 6-digit verification code below to set a new password for your BabyShalls account:
    </p>
    <div style="margin:20px 0 0;padding:20px 18px;background-color:#FFFBF5;border:1px solid #E6D2C0;border-radius:10px;text-align:center;">
      <div style="font-size:11px;font-weight:600;color:#7A5644;letter-spacing:0.06em;text-transform:uppercase;">
        Password Reset Code
      </div>
      <div style="margin-top:8px;font-family:'Courier New',Courier,monospace;font-size:32px;font-weight:700;letter-spacing:6px;color:#4A2A1C;">
        ${escapeHtml(spacedOtp)}
      </div>
      <div style="margin-top:8px;font-size:11.5px;color:#7A5644;">
        Expires in <strong style="color:#4A2A1C;">${ttlMinutes} minutes</strong> &middot; Single-use code
      </div>
    </div>
    ${resetLinkBlock}
    <div style="margin:22px 0 0;padding:12px 14px;background-color:#FFFBF5;border-left:3px solid #B05A26;border-radius:4px;font-size:12px;line-height:1.6;color:#7A5644;">
      <strong style="color:#4A2A1C;">Security Notice:</strong> If you did not request a password reset, please ignore this email—your existing password remains unchanged.
    </div>
    `
  );
}

export async function sendPasswordResetEmail(params: {
  to: string;
  name: string;
  otpCode: string;
  resetLinkUrl?: string;
  expiresInMinutes?: number;
}) {
  const html = buildPasswordResetEmailHtml(params);

  return sendEmail({
    to: params.to,
    subject: `[BabyShalls] Account Password Reset (Code: ${params.otpCode})`,
    html,
    text: `Hello ${params.name}, your BabyShalls password reset code is ${params.otpCode}.`,
  });
}

function getOrderBadgeColors(statusLabel: string): {
  bg: string;
  border: string;
  text: string;
} {
  const s = statusLabel.toUpperCase();
  if (s.includes('CANCEL')) {
    return { bg: '#FDF0ED', border: '#F5C2B8', text: '#C0392B' };
  }
  if (s.includes('PENDING') || s.includes('AWAIT')) {
    return { bg: '#FFF1C7', border: '#F7C94B', text: '#8A5A00' };
  }
  return { bg: '#DDF1E5', border: '#82BC85', text: '#2A6E37' };
}

export function buildOrderReceiptEmailHtml(params: {
  customerName: string;
  orderNumber: string;
  statusLabel: string;
  items: Array<{ name: string; quantity: number; price: number }>;
  subtotal: number;
  shippingCost: number;
  discountAmount?: number;
  couponCode?: string | null;
  totalAmount: number;
  shippingCourier?: string | null;
  shippingService?: string | null;
  paymentMethod?: string | null;
  shippingAddress: string;
  orderDate?: string | Date;
}): string {
  const badge = getOrderBadgeColors(params.statusLabel);
  const formattedDate = params.orderDate
    ? new Date(params.orderDate).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });

  const courierLabel = params.shippingCourier
    ? `${params.shippingCourier.toUpperCase()}${params.shippingService ? ` ${params.shippingService}` : ''} (Malang Origin)`
    : 'BabyShalls Store Courier (Malang)';
  const paymentLabel = params.paymentMethod || 'Online Payment Gateway';
  const receiptUrl = `${FRONTEND_URL}/order-success/${encodeURIComponent(params.orderNumber)}`;

  const rowsHtml = params.items
    .map(
      (item) => `
      <tr style="border-bottom:1px solid #F2E4D6;">
        <td style="padding:10px 4px;font-size:12.5px;font-weight:600;color:#4A2A1C;">
          ${escapeHtml(item.name)}
        </td>
        <td align="center" style="padding:10px 4px;font-size:12.5px;color:#7A5644;">
          ${item.quantity}
        </td>
        <td align="right" style="padding:10px 4px;font-size:12.5px;font-weight:600;color:#4A2A1C;white-space:nowrap;">
          ${formatIDR(item.price * item.quantity)}
        </td>
      </tr>`
    )
    .join('');

  const discountRow =
    params.discountAmount && params.discountAmount > 0
      ? `<tr>
           <td style="padding:3px 0;font-size:12.5px;color:#2A6E37;">
             Voucher Discount${params.couponCode ? ` (${escapeHtml(params.couponCode)})` : ''}
           </td>
           <td align="right" style="padding:3px 0;font-size:12.5px;font-weight:600;color:#2A6E37;white-space:nowrap;">
             -${formatIDR(params.discountAmount)}
           </td>
         </tr>`
      : '';

  return wrapEmailLayout(
    `Order Confirmation ${params.orderNumber}`,
    `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
      <tr>
        <td align="left">
          <span style="display:inline-block;padding:4px 12px;background-color:#FBE6D8;border:1px solid #EFA27A;color:#8E431A;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;">
            Order Confirmation
          </span>
        </td>
        <td align="right">
          <span style="display:inline-block;padding:4px 12px;background-color:${badge.bg};border:1px solid ${badge.border};color:${badge.text};border-radius:999px;font-size:11px;font-weight:700;text-transform:uppercase;">
            ${escapeHtml(params.statusLabel)}
          </span>
        </td>
      </tr>
    </table>

    <h1 style="margin:14px 0 0;font-family:'Quicksand','Poppins',sans-serif;font-size:22px;line-height:1.3;font-weight:700;color:#4A2A1C;">
      Thank you for your order, ${escapeHtml(params.customerName)}!
    </h1>
    <p style="margin:8px 0 0;font-size:13px;line-height:1.65;color:#7A5644;">
      Our Malang boutique team is reviewing your order details and preparing your curated package with care.
    </p>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:18px;background-color:#FFFBF5;border:1px solid #E6D2C0;border-radius:8px;padding:12px 14px;">
      <tr>
        <td width="50%" valign="top" style="padding:4px 6px;">
          <div style="font-size:10.5px;color:#7A5644;">Order Number</div>
          <div style="font-family:'Courier New',Courier,monospace;font-size:12.5px;font-weight:700;color:#4A2A1C;margin-top:2px;">${escapeHtml(params.orderNumber)}</div>
        </td>
        <td width="50%" valign="top" style="padding:4px 6px;">
          <div style="font-size:10.5px;color:#7A5644;">Order Date</div>
          <div style="font-size:12.5px;font-weight:600;color:#4A2A1C;margin-top:2px;">${escapeHtml(formattedDate)}</div>
        </td>
      </tr>
      <tr>
        <td width="50%" valign="top" style="padding:8px 6px 4px;">
          <div style="font-size:10.5px;color:#7A5644;">Shipping Courier</div>
          <div style="font-size:12.5px;font-weight:600;color:#4A2A1C;margin-top:2px;">${escapeHtml(courierLabel)}</div>
        </td>
        <td width="50%" valign="top" style="padding:8px 6px 4px;">
          <div style="font-size:10.5px;color:#7A5644;">Payment Method</div>
          <div style="font-size:12.5px;font-weight:600;color:#4A2A1C;margin-top:2px;">${escapeHtml(paymentLabel)}</div>
        </td>
      </tr>
    </table>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;margin-top:18px;">
      <thead>
        <tr style="border-bottom:1px solid #E6D2C0;color:#7A5644;font-size:11px;text-transform:uppercase;letter-spacing:0.04em;">
          <th align="left" style="padding:8px 4px;">Item</th>
          <th align="center" style="padding:8px 4px;">Qty</th>
          <th align="right" style="padding:8px 4px;">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:14px;padding:12px 16px;background-color:#FFFBF5;border:1px solid #F2E4D6;border-radius:8px;">
      <tr>
        <td style="padding:3px 0;font-size:12.5px;color:#7A5644;">Items Subtotal</td>
        <td align="right" style="padding:3px 0;font-size:12.5px;font-weight:600;color:#4A2A1C;white-space:nowrap;">${formatIDR(params.subtotal)}</td>
      </tr>
      ${discountRow}
      <tr>
        <td style="padding:3px 0 8px;font-size:12.5px;color:#7A5644;">Shipping Fee</td>
        <td align="right" style="padding:3px 0 8px;font-size:12.5px;font-weight:600;color:#4A2A1C;white-space:nowrap;">${formatIDR(params.shippingCost)}</td>
      </tr>
      <tr>
        <td style="padding:10px 0 0;border-top:1px solid #E6D2C0;font-family:'Quicksand','Poppins',sans-serif;font-size:15px;font-weight:700;color:#4A2A1C;">Total Paid</td>
        <td align="right" style="padding:10px 0 0;border-top:1px solid #E6D2C0;font-family:'Quicksand','Poppins',sans-serif;font-size:16px;font-weight:700;color:#B05A26;white-space:nowrap;">${formatIDR(params.totalAmount)}</td>
      </tr>
    </table>

    <div style="margin-top:14px;padding:12px 14px;background-color:#FFFFFF;border:1px solid #F2E4D6;border-radius:8px;font-size:12px;color:#7A5644;line-height:1.6;">
      <strong style="color:#4A2A1C;display:block;margin-bottom:2px;">Delivery Address</strong>
      ${escapeHtml(params.shippingAddress)}
    </div>

    <div style="margin-top:22px;text-align:center;">
      <a href="${escapeHtml(receiptUrl)}" style="display:inline-block;padding:12px 26px;background-color:#B05A26;color:#FFFFFF;text-decoration:none;border-radius:8px;font-size:13px;font-weight:600;">
        View &amp; Print Official Receipt
      </a>
    </div>
    `
  );
}

export async function sendOrderReceiptEmail(params: {
  to: string;
  customerName: string;
  orderNumber: string;
  statusLabel: string;
  items: Array<{ name: string; quantity: number; price: number }>;
  subtotal: number;
  shippingCost: number;
  discountAmount?: number;
  couponCode?: string | null;
  totalAmount: number;
  shippingCourier?: string | null;
  shippingService?: string | null;
  paymentMethod?: string | null;
  shippingAddress: string;
  orderDate?: string | Date;
}) {
  const html = buildOrderReceiptEmailHtml(params);

  return sendEmail({
    to: params.to,
    subject: `[BabyShalls] Order Confirmation ${params.orderNumber} (${params.statusLabel})`,
    html,
    text: `Hello ${params.customerName}, order ${params.orderNumber} is currently ${params.statusLabel}. Total: ${formatIDR(params.totalAmount)}.`,
  });
}

export interface SellerNewOrderEmailParams {
  to: string;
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
  items: Array<{
    name: string;
    sku?: string | null;
    condition?: string | null;
    prelovedGrade?: string | null;
    quantity: number;
    price: number;
  }>;
}

function normalizeWaHref(raw?: string | null): string | null {
  if (!raw) return null;
  let digits = raw.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('0')) digits = `62${digits.slice(1)}`;
  else if (digits.startsWith('8')) digits = `62${digits}`;
  return `https://wa.me/${digits}`;
}

export function buildSellerNewOrderEmailHtml(
  params: Omit<SellerNewOrderEmailParams, 'to'>
): string {
  const paidDateLabel = (params.paidAt ? new Date(params.paidAt) : new Date()).toLocaleString(
    'en-US',
    {
      timeZone: 'Asia/Jakarta',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }
  );
  const courierLabel = params.shippingCourier
    ? `${params.shippingCourier.toUpperCase()}${params.shippingService ? ` ${params.shippingService}` : ''}`
    : 'Malang Boutique Pickup / Store Courier';
  const paymentLabel = params.paymentMethod || 'Online Payment Gateway';
  const adminOrdersUrl = `${FRONTEND_URL}/admin?tab=orders`;
  const waHref = normalizeWaHref(params.customerPhone);
  const totalUnits = params.items.reduce((sum, it) => sum + (it.quantity || 1), 0);

  const itemRowsHtml = params.items
    .map((item) => {
      const meta = [
        item.sku ? `SKU: ${escapeHtml(item.sku)}` : null,
        item.condition
          ? item.condition === 'PRELOVED'
            ? `Preloved${item.prelovedGrade ? ` (${escapeHtml(item.prelovedGrade)})` : ''}`
            : 'New'
          : null,
      ]
        .filter(Boolean)
        .join(' &middot; ');

      return `
      <tr style="border-bottom:1px solid #F2E4D6;">
        <td style="padding:10px 6px;font-size:12.5px;color:#4A2A1C;">
          <div style="font-weight:600;">${escapeHtml(item.name)}</div>
          ${meta ? `<div style="font-size:11px;color:#7A5644;margin-top:2px;">${meta}</div>` : ''}
        </td>
        <td align="center" style="padding:10px 6px;font-size:12.5px;font-weight:600;color:#4A2A1C;white-space:nowrap;">
          ${item.quantity}
        </td>
        <td align="right" style="padding:10px 6px;font-size:12.5px;font-weight:600;color:#4A2A1C;white-space:nowrap;">
          ${formatIDR(item.price * item.quantity)}
        </td>
      </tr>`;
    })
    .join('');

  const noteCallout =
    params.isGift || params.giftNote || params.orderNotes
      ? `<div style="margin-top:16px;padding:12px 14px;background-color:#FFF1C7;border:1px solid #F7C94B;border-radius:8px;font-size:12px;color:#8A5A00;line-height:1.6;">
           <strong style="display:block;color:#4A2A1C;margin-bottom:2px;">Packing &amp; Gift Notes</strong>
           ${params.isGift ? `<div><strong>Gift Wrap Requested</strong>${params.giftNote ? `: ${escapeHtml(params.giftNote)}` : ''}</div>` : ''}
           ${params.orderNotes ? `<div><strong>Customer Note:</strong> ${escapeHtml(params.orderNotes)}</div>` : ''}
         </div>`
      : '';

  const discountRow =
    params.discountAmount && params.discountAmount > 0
      ? `<tr>
           <td style="padding:3px 0;font-size:12.5px;color:#2A6E37;">
             Promo Voucher${params.couponCode ? ` (${escapeHtml(params.couponCode)})` : ''}
           </td>
           <td align="right" style="padding:3px 0;font-size:12.5px;font-weight:600;color:#2A6E37;white-space:nowrap;">
             -${formatIDR(params.discountAmount)}
           </td>
         </tr>`
      : '';

  return wrapEmailLayout(
    `New Paid Order ${params.orderNumber}`,
    `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
      <tr>
        <td align="left">
          <span style="display:inline-block;padding:4px 12px;background-color:#DDF1E5;border:1px solid #82BC85;color:#2A6E37;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;">
            New Paid Order
          </span>
        </td>
        <td align="right" style="font-size:11.5px;color:#7A5644;">
          ${escapeHtml(paidDateLabel)} WIB
        </td>
      </tr>
    </table>

    <h1 style="margin:14px 0 0;font-family:'Quicksand','Poppins',sans-serif;font-size:22px;line-height:1.3;font-weight:700;color:#4A2A1C;">
      Ready to Pack: ${escapeHtml(params.orderNumber)}
    </h1>
    <p style="margin:6px 0 0;font-size:13px;line-height:1.6;color:#7A5644;">
      Payment of <strong style="color:#B05A26;">${formatIDR(params.totalAmount)}</strong> via <strong style="color:#4A2A1C;">${escapeHtml(paymentLabel)}</strong> has been verified.
    </p>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:16px;background-color:#FFFBF5;border:1px solid #E6D2C0;border-radius:8px;padding:12px 14px;">
      <tr>
        <td width="50%" valign="top" style="padding:4px 6px;">
          <div style="font-size:10.5px;text-transform:uppercase;letter-spacing:0.06em;color:#7A5644;font-weight:700;">Customer</div>
          <div style="font-size:13px;font-weight:700;color:#4A2A1C;margin-top:2px;">${escapeHtml(params.customerName)}</div>
          ${params.customerPhone ? `<div style="font-size:12px;color:#7A5644;margin-top:2px;">${escapeHtml(params.customerPhone)}${waHref ? ` &middot; <a href="${escapeHtml(waHref)}" style="color:#2A6E37;font-weight:600;text-decoration:none;">Chat WA</a>` : ''}</div>` : ''}
          ${params.customerEmail ? `<div style="font-size:12px;color:#7A5644;">${escapeHtml(params.customerEmail)}</div>` : ''}
        </td>
        <td width="50%" valign="top" style="padding:4px 6px;">
          <div style="font-size:10.5px;text-transform:uppercase;letter-spacing:0.06em;color:#7A5644;font-weight:700;">Shipping</div>
          <div style="font-size:13px;font-weight:700;color:#4A2A1C;margin-top:2px;">${escapeHtml(courierLabel)}</div>
          <div style="font-size:12px;color:#7A5644;line-height:1.5;margin-top:2px;">${escapeHtml(params.shippingAddress)}</div>
        </td>
      </tr>
    </table>

    ${noteCallout}

    <div style="margin-top:18px;font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#7A5644;">
      Packing Checklist (${totalUnits} ${totalUnits === 1 ? 'item' : 'items'})
    </div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;margin-top:6px;">
      <thead>
        <tr style="border-top:1px solid #E6D2C0;border-bottom:1px solid #E6D2C0;background-color:#FFFBF5;color:#7A5644;font-size:10.5px;text-transform:uppercase;letter-spacing:0.04em;">
          <th align="left" style="padding:8px 6px;">Item</th>
          <th align="center" style="padding:8px 6px;white-space:nowrap;">Qty</th>
          <th align="right" style="padding:8px 6px;white-space:nowrap;">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${itemRowsHtml}
      </tbody>
    </table>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:14px;padding:12px 14px;background-color:#FFFBF5;border:1px solid #F2E4D6;border-radius:8px;">
      <tr>
        <td style="padding:3px 0;font-size:12.5px;color:#7A5644;">Items Subtotal</td>
        <td align="right" style="padding:3px 0;font-size:12.5px;font-weight:600;color:#4A2A1C;white-space:nowrap;">${formatIDR(params.subtotal)}</td>
      </tr>
      ${discountRow}
      <tr>
        <td style="padding:3px 0 8px;font-size:12.5px;color:#7A5644;">Shipping Fee</td>
        <td align="right" style="padding:3px 0 8px;font-size:12.5px;font-weight:600;color:#4A2A1C;white-space:nowrap;">${formatIDR(params.shippingCost)}</td>
      </tr>
      <tr>
        <td style="padding:10px 0 0;border-top:1px solid #E6D2C0;font-family:'Quicksand','Poppins',sans-serif;font-size:15px;font-weight:700;color:#4A2A1C;">Total Paid</td>
        <td align="right" style="padding:10px 0 0;border-top:1px solid #E6D2C0;font-family:'Quicksand','Poppins',sans-serif;font-size:16px;font-weight:700;color:#B05A26;white-space:nowrap;">${formatIDR(params.totalAmount)}</td>
      </tr>
    </table>

    <div style="margin-top:22px;text-align:center;">
      <a href="${escapeHtml(adminOrdersUrl)}" style="display:inline-block;padding:12px 26px;background-color:#B05A26;color:#FFFFFF;text-decoration:none;border-radius:8px;font-size:13px;font-weight:600;">
        Open Order in Admin Panel
      </a>
    </div>
    `
  );
}

export async function sendSellerNewOrderEmail(params: SellerNewOrderEmailParams) {
  const html = buildSellerNewOrderEmailHtml(params);
  return sendEmail({
    to: params.to,
    subject: `[New Paid Order] ${params.orderNumber} — ${formatIDR(params.totalAmount)} (${params.customerName})`,
    html,
    text: `New paid order ${params.orderNumber} from ${params.customerName}. Total: ${formatIDR(params.totalAmount)}. Courier: ${params.shippingCourier || 'Store Courier'}.`,
  });
}

/**
 * @deprecated Legacy HTML builder kept for mailer-receipt tests. Promotional broadcasts now use in-app notifications.
 */
export function buildBroadcastEmailHtml(params: {
  badgeText?: string;
  headline?: string;
  messageHtml: string;
  highlightCode?: string | null;
  ctaLabel?: string;
  ctaUrl?: string;
}): string {
  const badge = params.badgeText?.trim() || 'BABYSHALLS NEWS';
  const headline = params.headline?.trim();
  const safeBody = sanitizeBroadcastHtml(params.messageHtml || '');
  const codeBlock = params.highlightCode?.trim()
    ? `<div style="margin:20px 0 0;padding:16px 20px;background-color:#FFF6EA;border:2px dashed #B05A26;border-radius:10px;text-align:center;">
         <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;color:#7A5644;text-transform:uppercase;">Exclusive Voucher Code</div>
         <div style="margin-top:6px;font-family:'Courier New',Courier,monospace;font-size:22px;font-weight:700;letter-spacing:3px;color:#4A2A1C;">${escapeHtml(params.highlightCode.trim().toUpperCase())}</div>
         <div style="margin-top:4px;font-size:11px;color:#7A5644;">Apply this code at checkout on babyshalls.com</div>
       </div>`
    : '';
  const ctaBlock = params.ctaUrl
    ? `<div style="margin-top:24px;text-align:center;">
         <a href="${escapeHtml(params.ctaUrl)}" style="display:inline-block;padding:13px 28px;background-color:#B05A26;color:#FFFFFF;text-decoration:none;border-radius:8px;font-size:13px;font-weight:600;">
           ${escapeHtml(params.ctaLabel || 'Explore Curated Collection')}
         </a>
       </div>`
    : '';

  return wrapEmailLayout(
    headline || badge,
    `
    <div style="display:inline-block;padding:4px 12px;background-color:#FBE6D8;border:1px solid #EFA27A;color:#8E431A;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;">
      ${escapeHtml(badge)}
    </div>
    ${
      headline
        ? `<h1 style="margin:14px 0 0;font-family:'Quicksand','Poppins',sans-serif;font-size:22px;line-height:1.3;font-weight:700;color:#4A2A1C;">${escapeHtml(headline)}</h1>`
        : ''
    }
    <div style="margin-top:12px;font-size:13.5px;line-height:1.7;color:#7A5644;">
      ${safeBody}
    </div>
    ${codeBlock}
    ${ctaBlock}
    `
  );
}
