export interface ReceiptOrderItem {
  name: string;
  sku?: string | null;
  condition?: string | null;
  prelovedGrade?: string | null;
  quantity: number;
  unitPrice: number;
}

export interface ReceiptOrderData {
  orderNumber: string;
  createdAt?: string;
  status: string;
  customerName: string;
  customerEmail?: string | null;
  customerPhone?: string | null;
  shippingAddress: string;
  courierCode?: string | null;
  courierService?: string | null;
  waybillNumber?: string | null;
  paymentMethod?: string | null;
  paidAt?: string | null;
  couponCode?: string | null;
  subtotal: number;
  discountAmount: number;
  shippingCost: number;
  grandTotal: number;
  items: ReceiptOrderItem[];
}

export function escapeReceiptHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatReceiptIDR(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(value);
}

export function getReceiptStatusMeta(status: string): {
  label: string;
  bg: string;
  border: string;
  text: string;
  badgeClass: string;
} {
  const s = (status || '').toUpperCase();
  if (s === 'CANCELLED') {
    return {
      label: 'CANCELLED',
      bg: '#FDF0ED',
      border: '#F5C2B8',
      text: '#C0392B',
      badgeClass: 'bg-[#FDF0ED] border-[#F5C2B8] text-[#C0392B]',
    };
  }
  if (s === 'PENDING_PAYMENT' || s === 'PENDING') {
    return {
      label: 'AWAITING PAYMENT',
      bg: '#FFF1C7',
      border: '#F7C94B',
      text: '#8A5A00',
      badgeClass: 'bg-[#FFF1C7] border-[#F7C94B] text-[#8A5A00]',
    };
  }
  if (s === 'PROCESSING') {
    return {
      label: 'PAID · PROCESSING',
      bg: '#FBE6D8',
      border: '#EFA27A',
      text: '#8E431A',
      badgeClass: 'bg-[#FBE6D8] border-[#EFA27A] text-[#8E431A]',
    };
  }
  if (s === 'SHIPPED') {
    return {
      label: 'PAID · SHIPPED',
      bg: '#E4ECFB',
      border: '#92B2F3',
      text: '#3F5FA0',
      badgeClass: 'bg-[#E4ECFB] border-[#92B2F3] text-[#3F5FA0]',
    };
  }
  if (s === 'COMPLETED') {
    return {
      label: 'PAID · COMPLETED',
      bg: '#DDF1E5',
      border: '#82BC85',
      text: '#2A6E37',
      badgeClass: 'bg-[#DDF1E5] border-[#82BC85] text-[#2A6E37]',
    };
  }
  return {
    label: 'PAID · VERIFIED',
    bg: '#DDF1E5',
    border: '#82BC85',
    text: '#2A6E37',
    badgeClass: 'bg-[#DDF1E5] border-[#82BC85] text-[#2A6E37]',
  };
}

export function buildPrintableReceiptHtml(order: ReceiptOrderData, siteOrigin = ''): string {
  const cleanOrigin = siteOrigin.replace(/\/+$/, '');
  const logoSrc = cleanOrigin
    ? `${cleanOrigin}/images/brand/babyshalls-logo.webp`
    : '/images/brand/babyshalls-logo.webp';
  const statusMeta = getReceiptStatusMeta(order.status);

  const issuedDate = order.createdAt
    ? new Date(order.createdAt).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : new Date().toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

  const paidDate = order.paidAt
    ? new Date(order.paidAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : null;

  const courierDisplay = order.courierCode
    ? `${order.courierCode.toUpperCase()}${order.courierService ? ` ${order.courierService}` : ''}`
    : 'BabyShalls Malang Delivery';

  const totalUnits = order.items.reduce((sum, item) => sum + (item.quantity || 1), 0);

  const itemRowsHtml =
    order.items.length > 0
      ? order.items
          .map((item, idx) => {
            const subMeta = [
              item.sku ? `SKU: ${escapeReceiptHtml(item.sku)}` : null,
              item.condition
                ? `Condition: ${escapeReceiptHtml(
                    item.condition === 'PRELOVED'
                      ? `Preloved${item.prelovedGrade ? ` (${item.prelovedGrade})` : ''}`
                      : 'New'
                  )}`
                : null,
            ]
              .filter(Boolean)
              .join(' &middot; ');

            return `
              <tr>
                <td class="num" style="color:#7A5644;">${idx + 1}</td>
                <td>
                  <div class="item-name">${escapeReceiptHtml(item.name)}</div>
                  ${subMeta ? `<div class="item-sub">${subMeta}</div>` : ''}
                </td>
                <td align="center" class="num">${item.quantity}</td>
                <td align="right" class="num">${formatReceiptIDR(item.unitPrice)}</td>
                <td align="right" class="num" style="font-weight:600;color:#4A2A1C;">${formatReceiptIDR(
                  item.unitPrice * item.quantity
                )}</td>
              </tr>`;
          })
          .join('')
      : `
        <tr>
          <td class="num" style="color:#7A5644;">1</td>
          <td>
            <div class="item-name">BabyShalls Curated Order (${escapeReceiptHtml(order.orderNumber)})</div>
            <div class="item-sub">Consolidated purchase receipt</div>
          </td>
          <td align="center" class="num">1</td>
          <td align="right" class="num">${formatReceiptIDR(order.grandTotal)}</td>
          <td align="right" class="num" style="font-weight:600;color:#4A2A1C;">${formatReceiptIDR(order.grandTotal)}</td>
        </tr>`;

  const discountRowHtml =
    order.discountAmount > 0
      ? `<div class="total-discount">
           <span>Promo Voucher${order.couponCode ? ` (${escapeReceiptHtml(order.couponCode)})` : ''}</span>
           <span class="num">-${formatReceiptIDR(order.discountAmount)}</span>
         </div>`
      : '';

  const customerContactLine = [
    order.customerPhone ? escapeReceiptHtml(order.customerPhone) : null,
    order.customerEmail ? escapeReceiptHtml(order.customerEmail) : null,
  ]
    .filter(Boolean)
    .join(' &middot; ');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Official Receipt - ${escapeReceiptHtml(order.orderNumber)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&family=Quicksand:wght@600;700&display=swap" rel="stylesheet" />
  <style>
    @page { size: A4; margin: 12mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background-color: #FFF6EA;
      color: #4A2A1C;
      font-family: 'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      padding: 24px;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    h1, h2, h3 { font-family: 'Quicksand', 'Poppins', sans-serif; }
    .sheet {
      max-width: 794px;
      margin: 0 auto;
      background-color: #FFFFFF;
      border: 1px solid #E6D2C0;
      border-radius: 10px;
      padding: 36px 40px;
    }
    .letterhead {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 24px;
      padding-bottom: 22px;
      border-bottom: 1px solid #E6D2C0;
    }
    .lh-brand { display: flex; gap: 16px; align-items: flex-start; }
    .lh-logo { height: 48px; width: auto; object-fit: contain; margin-top: 2px; }
    .lh-title { font-size: 20px; font-weight: 700; color: #4A2A1C; line-height: 1.15; }
    .lh-meta { font-size: 11px; color: #7A5644; line-height: 1.55; margin-top: 4px; }
    .lh-right { text-align: right; flex-shrink: 0; }
    .doc-label {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.12em;
      color: #7A5644;
      text-transform: uppercase;
    }
    .doc-number {
      margin-top: 4px;
      font-family: 'Courier New', Courier, monospace;
      font-size: 15px;
      font-weight: 700;
      color: #4A2A1C;
    }
    .doc-date { margin-top: 4px; font-size: 11px; color: #7A5644; line-height: 1.45; }
    .status-pill {
      display: inline-block;
      margin-top: 8px;
      padding: 3px 12px;
      border-radius: 999px;
      background-color: ${statusMeta.bg};
      border: 1px solid ${statusMeta.border};
      color: ${statusMeta.text};
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.04em;
    }
    .info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      padding: 20px 0;
      border-bottom: 1px solid #F2E4D6;
    }
    .info-title {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #7A5644;
      margin-bottom: 6px;
    }
    .customer-name { font-size: 13px; font-weight: 600; color: #4A2A1C; margin-bottom: 3px; }
    .info-copy { font-size: 12px; color: #7A5644; line-height: 1.6; }
    .kv-list {
      display: grid;
      grid-template-columns: 84px 1fr;
      row-gap: 5px;
      column-gap: 12px;
      font-size: 12px;
      line-height: 1.5;
    }
    .kv-label { color: #7A5644; }
    .kv-val { color: #4A2A1C; font-weight: 500; }
    .items-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 22px;
      font-size: 12px;
    }
    .items-table thead {
      background-color: #FFFBF5;
      border-top: 1px solid #E6D2C0;
      border-bottom: 1px solid #E6D2C0;
    }
    .items-table th {
      padding: 10px 12px;
      font-size: 10px;
      font-weight: 700;
      color: #7A5644;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      white-space: nowrap;
    }
    .items-table td {
      padding: 13px 12px;
      border-bottom: 1px solid #F2E4D6;
      vertical-align: top;
    }
    .item-name { font-weight: 600; color: #4A2A1C; line-height: 1.35; }
    .item-sub { font-size: 11px; color: #7A5644; margin-top: 2px; }
    .num { font-variant-numeric: tabular-nums; white-space: nowrap; }
    .bottom-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      margin-top: 22px;
      align-items: start;
    }
    .care-note {
      font-size: 11px;
      line-height: 1.65;
      color: #7A5644;
    }
    .care-note-title {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #4A2A1C;
      margin-bottom: 6px;
    }
    .totals-wrap { font-size: 12px; }
    .total-row {
      display: flex;
      justify-content: space-between;
      gap: 16px;
      padding: 0 12px 7px;
      color: #7A5644;
    }
    .total-row .val { color: #4A2A1C; font-weight: 500; }
    .total-discount {
      display: flex;
      justify-content: space-between;
      gap: 16px;
      padding: 0 12px 7px;
      color: #2A6E37;
      font-weight: 500;
    }
    .grand-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      margin-top: 6px;
      padding: 10px 12px;
      background-color: #FFFBF5;
      border: 1px solid #F2E4D6;
      border-radius: 6px;
      font-family: 'Quicksand', 'Poppins', sans-serif;
      font-size: 15px;
      font-weight: 700;
    }
    .receipt-footer {
      margin-top: 28px;
      padding-top: 14px;
      border-top: 1px solid #F2E4D6;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 11px;
      color: #7A5644;
    }
    @media print {
      body { background-color: #FFFFFF; padding: 0; }
      .sheet { border: none; border-radius: 0; padding: 0; max-width: 100%; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="letterhead">
      <div class="lh-brand">
        <img src="${escapeReceiptHtml(logoSrc)}" alt="BabyShalls" class="lh-logo" />
        <div>
          <h1 class="lh-title">BabyShalls Boutique</h1>
          <div class="lh-meta">
            Curated Children&rsquo;s Books &amp; Educational Wooden Toys<br/>
            Citraland Puncak Tidar Blok HH-26, Malang City, East Java<br/>
            halo@babyshalls.com &middot; +62 813-8408-6083
          </div>
        </div>
      </div>
      <div class="lh-right">
        <div class="doc-label">Official Receipt</div>
        <div class="doc-number">${escapeReceiptHtml(order.orderNumber)}</div>
        <div class="doc-date">
          Issued: ${escapeReceiptHtml(issuedDate)}${paidDate ? `<br/>Paid: ${escapeReceiptHtml(paidDate)}` : ''}
        </div>
        <span class="status-pill">${escapeReceiptHtml(statusMeta.label)}</span>
      </div>
    </div>

    <div class="info-grid">
      <div>
        <div class="info-title">Billed &amp; Shipped To</div>
        <div class="customer-name">${escapeReceiptHtml(order.customerName || 'BabyShalls Customer')}</div>
        ${customerContactLine ? `<div class="info-copy">${customerContactLine}</div>` : ''}
        <div class="info-copy" style="margin-top:2px;">${escapeReceiptHtml(order.shippingAddress || 'Malang Boutique Pickup')}</div>
      </div>
      <div>
        <div class="info-title">Shipping &amp; Payment</div>
        <div class="kv-list">
          <span class="kv-label">Origin</span>
          <span class="kv-val">Kota Malang Boutique Hub</span>
          <span class="kv-label">Courier</span>
          <span class="kv-val">${escapeReceiptHtml(courierDisplay)}</span>
          <span class="kv-label">Waybill</span>
          <span class="kv-val" style="font-family:'Courier New',monospace;color:#B05A26;font-weight:600;">${escapeReceiptHtml(order.waybillNumber || 'Pending Courier Handover')}</span>
          <span class="kv-label">Payment</span>
          <span class="kv-val">${escapeReceiptHtml(order.paymentMethod || 'Online Payment Gateway')}</span>
        </div>
      </div>
    </div>

    <table class="items-table">
      <thead>
        <tr>
          <th align="left" style="width:40px;">#</th>
          <th align="left">Item Description</th>
          <th align="center" style="width:64px;">Qty</th>
          <th align="right" style="width:128px;">Unit Price</th>
          <th align="right" style="width:128px;">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${itemRowsHtml}
      </tbody>
    </table>

    <div class="bottom-grid">
      <div class="care-note">
        <div class="care-note-title">Curation &amp; Quality Assurance</div>
        Every order is carefully hand-packed with protective wrap at our Malang boutique. All preloved books undergo page-by-page inspection and UV-C sterilization prior to dispatch. Keep this receipt as your proof of purchase for support inquiries.
      </div>

      <div class="totals-wrap">
        <div class="total-row">
          <span>Items Subtotal (${totalUnits || 1} ${(totalUnits || 1) === 1 ? 'item' : 'items'})</span>
          <span class="val num">${formatReceiptIDR(order.subtotal)}</span>
        </div>
        ${discountRowHtml}
        <div class="total-row">
          <span>Shipping Fee (${escapeReceiptHtml(courierDisplay)})</span>
          <span class="val num">${formatReceiptIDR(order.shippingCost)}</span>
        </div>
        <div class="grand-row">
          <span style="color:#4A2A1C;">Total Amount</span>
          <span class="num" style="color:#B05A26;">${formatReceiptIDR(order.grandTotal)}</span>
        </div>
      </div>
    </div>

    <div class="receipt-footer">
      <span>Official computer-generated receipt from BabyShalls Boutique Malang</span>
      <span style="font-weight:600;color:#4A2A1C;">babyshalls.com</span>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Triggers a clean A4 print dialog using an isolated hidden iframe so surrounding
 * store/admin UI chrome is never printed.
 */
export function printOrderReceipt(order: ReceiptOrderData): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  const html = buildPrintableReceiptHtml(order, window.location.origin);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const frameDoc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!frameDoc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    const popup = window.open('', '_blank', 'width=900,height=1000');
    if (!popup) return false;
    popup.document.open();
    popup.document.write(html);
    popup.document.close();
    popup.focus();
    setTimeout(() => popup.print(), 250);
    return true;
  }

  let printed = false;
  const triggerPrint = () => {
    if (printed) return;
    printed = true;
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      setTimeout(() => {
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      }, 2000);
    }
  };

  iframe.onload = () => setTimeout(triggerPrint, 250);
  frameDoc.open();
  frameDoc.write(html);
  frameDoc.close();
  // Safety fallback if onload already fired synchronously
  setTimeout(triggerPrint, 600);
  return true;
}
