interface OrderItem {
  product_name: string
  variant_label?: string | null
  variant_value?: string | null
  quantity: number
  price: number
}

interface BaseEmailProps {
  customerName: string
  orderId: string
  items: OrderItem[]
  total: number
  bodyText: string
}

interface ApprovedEmailProps extends BaseEmailProps {
  multibancoEntity: string
  multibancoReference: string
  multibancoExpires: string
  cardUrl: string
}

const palette = {
  bg: '#F7F3EE',
  ink: '#2C2416',
  muted: '#8C7D67',
  border: '#D5C5B0',
  accent: '#C4B49C',
}

function base(title: string, body: string) {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head>
<body style="margin:0;padding:0;background:${palette.bg};font-family:Georgia,serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:${palette.bg};padding:40px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border:1px solid ${palette.border};">
        <!-- Header -->
        <tr><td style="background:${palette.ink};padding:32px 40px;">
          <p style="margin:0;color:#F7F3EE;font-size:11px;letter-spacing:4px;text-transform:uppercase;">Jafui Ecobags</p>
        </td></tr>
        <!-- Body -->
        <tr><td style="padding:40px;">${body}</td></tr>
        <!-- Footer -->
        <tr><td style="padding:24px 40px;border-top:1px solid ${palette.border};">
          <p style="margin:0;color:${palette.muted};font-size:11px;letter-spacing:1px;">Each piece is unique — made from upcycled fabrics.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`
}

function itemsTable(items: OrderItem[], total: number) {
  const rows = items.map((item) => {
    const variant = item.variant_value ? ` <span style="color:${palette.muted};font-size:12px;">(${item.variant_value})</span>` : ''
    return `<tr>
      <td style="padding:10px 0;border-bottom:1px solid ${palette.border};font-size:14px;color:${palette.ink};">${item.product_name}${variant}</td>
      <td style="padding:10px 0;border-bottom:1px solid ${palette.border};font-size:14px;color:${palette.muted};text-align:center;">${item.quantity}</td>
      <td style="padding:10px 0;border-bottom:1px solid ${palette.border};font-size:14px;color:${palette.ink};text-align:right;">€${(item.price * item.quantity).toFixed(2)}</td>
    </tr>`
  }).join('')

  return `<table width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;">
    <tr>
      <th style="text-align:left;font-size:10px;letter-spacing:3px;text-transform:uppercase;color:${palette.muted};padding-bottom:8px;border-bottom:1px solid ${palette.border};">Item</th>
      <th style="text-align:center;font-size:10px;letter-spacing:3px;text-transform:uppercase;color:${palette.muted};padding-bottom:8px;border-bottom:1px solid ${palette.border};">Qty</th>
      <th style="text-align:right;font-size:10px;letter-spacing:3px;text-transform:uppercase;color:${palette.muted};padding-bottom:8px;border-bottom:1px solid ${palette.border};">Price</th>
    </tr>
    ${rows}
    <tr>
      <td colspan="2" style="padding-top:12px;font-size:13px;letter-spacing:2px;text-transform:uppercase;color:${palette.muted};">Total</td>
      <td style="padding-top:12px;font-size:16px;color:${palette.ink};text-align:right;font-weight:bold;">€${total.toFixed(2)}</td>
    </tr>
  </table>`
}

export function pendingEmail({ customerName, orderId, items, total, bodyText }: BaseEmailProps) {
  const body = `
    <h1 style="margin:0 0 8px;font-size:22px;font-weight:normal;letter-spacing:2px;text-transform:uppercase;color:${palette.ink};">Order Received</h1>
    <p style="margin:0 0 24px;font-size:12px;letter-spacing:2px;color:${palette.muted};text-transform:uppercase;">Order #${orderId.slice(0, 8).toUpperCase()}</p>
    <p style="font-size:15px;color:${palette.ink};line-height:1.7;">Hi ${customerName},</p>
    <p style="font-size:15px;color:${palette.ink};line-height:1.7;">${bodyText}</p>
    ${itemsTable(items, total)}
    <p style="font-size:13px;color:${palette.muted};line-height:1.7;margin-top:24px;">We'll be in touch soon.</p>
  `
  return base(`Order received — Jafui Ecobags`, body)
}

export function approvedEmail({
  customerName, orderId, items, total, bodyText,
  multibancoEntity, multibancoReference, multibancoExpires, cardUrl,
}: ApprovedEmailProps) {
  const body = `
    <h1 style="margin:0 0 8px;font-size:22px;font-weight:normal;letter-spacing:2px;text-transform:uppercase;color:${palette.ink};">Order Approved</h1>
    <p style="margin:0 0 24px;font-size:12px;letter-spacing:2px;color:${palette.muted};text-transform:uppercase;">Order #${orderId.slice(0, 8).toUpperCase()}</p>
    <p style="font-size:15px;color:${palette.ink};line-height:1.7;">Hi ${customerName},</p>
    <p style="font-size:15px;color:${palette.ink};line-height:1.7;">${bodyText}</p>
    ${itemsTable(items, total)}

    <!-- Multibanco -->
    <table width="100%" cellpadding="0" cellspacing="0" style="margin:32px 0;background:${palette.bg};border:1px solid ${palette.border};">
      <tr><td style="padding:20px 24px;border-bottom:1px solid ${palette.border};">
        <p style="margin:0;font-size:10px;letter-spacing:3px;text-transform:uppercase;color:${palette.muted};">Pay via Multibanco</p>
      </td></tr>
      <tr><td style="padding:24px;">
        <table cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding-right:40px;">
              <p style="margin:0 0 4px;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:${palette.muted};">Entity</p>
              <p style="margin:0;font-size:28px;letter-spacing:4px;color:${palette.ink};">${multibancoEntity}</p>
            </td>
            <td>
              <p style="margin:0 0 4px;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:${palette.muted};">Reference</p>
              <p style="margin:0;font-size:28px;letter-spacing:4px;color:${palette.ink};">${multibancoReference}</p>
            </td>
          </tr>
        </table>
        <p style="margin:16px 0 0;font-size:12px;color:${palette.muted};">Amount: <strong style="color:${palette.ink};">€${total.toFixed(2)}</strong> &nbsp;·&nbsp; Pay before: <strong style="color:${palette.ink};">${multibancoExpires}</strong></p>
      </td></tr>
    </table>

    <!-- Card -->
    <p style="font-size:14px;color:${palette.muted};text-align:center;margin:0 0 12px;">Prefer to pay by card?</p>
    <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
      <a href="${cardUrl}" style="display:inline-block;background:${palette.ink};color:#F7F3EE;text-decoration:none;font-size:11px;letter-spacing:3px;text-transform:uppercase;padding:14px 32px;">Pay by Card</a>
    </td></tr></table>

    <p style="font-size:12px;color:${palette.muted};text-align:center;margin-top:24px;">Please complete payment within the indicated deadline.</p>
  `
  return base(`Your order is approved — Jafui Ecobags`, body)
}

export function declinedEmail({ customerName, orderId, items, total, bodyText }: BaseEmailProps) {
  const body = `
    <h1 style="margin:0 0 8px;font-size:22px;font-weight:normal;letter-spacing:2px;text-transform:uppercase;color:${palette.ink};">Order Update</h1>
    <p style="margin:0 0 24px;font-size:12px;letter-spacing:2px;color:${palette.muted};text-transform:uppercase;">Order #${orderId.slice(0, 8).toUpperCase()}</p>
    <p style="font-size:15px;color:${palette.ink};line-height:1.7;">Hi ${customerName},</p>
    <p style="font-size:15px;color:${palette.ink};line-height:1.7;">${bodyText}</p>
    ${itemsTable(items, total)}
    <p style="font-size:13px;color:${palette.muted};line-height:1.7;margin-top:24px;">We're sorry for the inconvenience. Feel free to browse our other pieces.</p>
  `
  return base(`Order update — Jafui Ecobags`, body)
}
