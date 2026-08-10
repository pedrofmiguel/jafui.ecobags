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
  paymentUrl: string
  shippingFee?: number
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
<html lang="pt">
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
          <p style="margin:0;color:${palette.muted};font-size:11px;letter-spacing:1px;">Cada peça é única — feita de tecidos reutilizados.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`
}

function itemsTable(items: OrderItem[], total: number, shippingFee?: number, discount?: number) {
  const rows = items.map((item) => {
    const variant = item.variant_value ? ` <span style="color:${palette.muted};font-size:12px;">(${item.variant_value})</span>` : ''
    return `<tr>
      <td style="padding:10px 0;border-bottom:1px solid ${palette.border};font-size:14px;color:${palette.ink};">${item.product_name}${variant}</td>
      <td style="padding:10px 0;border-bottom:1px solid ${palette.border};font-size:14px;color:${palette.muted};text-align:center;">${item.quantity}</td>
      <td style="padding:10px 0;border-bottom:1px solid ${palette.border};font-size:14px;color:${palette.ink};text-align:right;">€${(item.price * item.quantity).toFixed(2)}</td>
    </tr>`
  }).join('')

  const hasDiscount = discount != null && discount > 0
  const hasShipping = shippingFee != null && shippingFee > 0
  const subtotal = total - (shippingFee ?? 0) + (discount ?? 0)

  const line = (label: string, value: string, colour = palette.ink) => `
    <tr>
      <td colspan="2" style="padding-top:6px;font-size:13px;letter-spacing:2px;text-transform:uppercase;color:${palette.muted};">${label}</td>
      <td style="padding-top:6px;font-size:14px;color:${colour};text-align:right;">${value}</td>
    </tr>`

  // Only worth breaking the total down when something modifies it.
  const summaryRows =
    hasDiscount || hasShipping
      ? [
          line('Subtotal', `€${subtotal.toFixed(2)}`),
          hasDiscount ? line('Desconto', `−€${discount!.toFixed(2)}`, '#2D6A2D') : '',
          hasShipping ? line('Envio', `€${shippingFee!.toFixed(2)}`) : '',
        ].join('')
      : ''

  return `<table width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;">
    <tr>
      <th style="text-align:left;font-size:10px;letter-spacing:3px;text-transform:uppercase;color:${palette.muted};padding-bottom:8px;border-bottom:1px solid ${palette.border};">Artigo</th>
      <th style="text-align:center;font-size:10px;letter-spacing:3px;text-transform:uppercase;color:${palette.muted};padding-bottom:8px;border-bottom:1px solid ${palette.border};">Qtd</th>
      <th style="text-align:right;font-size:10px;letter-spacing:3px;text-transform:uppercase;color:${palette.muted};padding-bottom:8px;border-bottom:1px solid ${palette.border};">Preço</th>
    </tr>
    ${rows}
    ${summaryRows}
    <tr>
      <td colspan="2" style="padding-top:12px;font-size:13px;letter-spacing:2px;text-transform:uppercase;color:${palette.muted};border-top:1px solid ${palette.border};">Total</td>
      <td style="padding-top:12px;font-size:16px;color:${palette.ink};text-align:right;font-weight:bold;border-top:1px solid ${palette.border};">€${total.toFixed(2)}</td>
    </tr>
  </table>`
}

export function pendingEmail({
  customerName, orderId, items, total, bodyText, discount,
}: BaseEmailProps & { discount?: number }) {
  const body = `
    <h1 style="margin:0 0 8px;font-size:22px;font-weight:normal;letter-spacing:2px;text-transform:uppercase;color:${palette.ink};">Pedido Recebido</h1>
    <p style="margin:0 0 24px;font-size:12px;letter-spacing:2px;color:${palette.muted};text-transform:uppercase;">Pedido #${orderId.slice(0, 8).toUpperCase()}</p>
    <p style="font-size:15px;color:${palette.ink};line-height:1.7;">Olá ${customerName},</p>
    <p style="font-size:15px;color:${palette.ink};line-height:1.7;">${bodyText}</p>
    ${itemsTable(items, total, undefined, discount)}
    <p style="font-size:13px;color:${palette.muted};line-height:1.7;margin-top:24px;">Entraremos em contacto em breve.</p>
  `
  return base(`Pedido recebido — Jafui Ecobags`, body)
}

export function approvedEmail({
  customerName, orderId, items, total, bodyText, paymentUrl, shippingFee,
}: ApprovedEmailProps) {
  const body = `
    <h1 style="margin:0 0 8px;font-size:22px;font-weight:normal;letter-spacing:2px;text-transform:uppercase;color:${palette.ink};">Pedido Aprovado</h1>
    <p style="margin:0 0 24px;font-size:12px;letter-spacing:2px;color:${palette.muted};text-transform:uppercase;">Pedido #${orderId.slice(0, 8).toUpperCase()}</p>
    <p style="font-size:15px;color:${palette.ink};line-height:1.7;">Olá ${customerName},</p>
    <p style="font-size:15px;color:${palette.ink};line-height:1.7;">${bodyText}</p>
    ${itemsTable(items, total, shippingFee)}

    <table width="100%" cellpadding="0" cellspacing="0" style="margin:32px 0;"><tr><td align="center">
      <a href="${paymentUrl}" style="display:inline-block;background:${palette.ink};color:#F7F3EE;text-decoration:none;font-size:11px;letter-spacing:3px;text-transform:uppercase;padding:16px 40px;">Concluir Pagamento</a>
    </td></tr></table>

    <p style="font-size:12px;color:${palette.muted};text-align:center;">Podes pagar com cartão, Apple Pay, Google Pay ou qualquer método disponível no checkout.</p>
    <p style="font-size:11px;color:${palette.muted};text-align:center;margin-top:8px;">Se o botão não funcionar, copia este link: <a href="${paymentUrl}" style="color:${palette.muted};">${paymentUrl}</a></p>
  `
  return base(`O teu pedido foi aprovado — Jafui Ecobags`, body)
}

export function sentEmail({
  customerName, orderId, items, total, bodyText, shippingFee, isMail,
}: BaseEmailProps & { shippingFee?: number; isMail?: boolean }) {
  const heading = isMail ? 'Encomenda Enviada' : 'Encomenda Entregue'
  const body = `
    <h1 style="margin:0 0 8px;font-size:22px;font-weight:normal;letter-spacing:2px;text-transform:uppercase;color:${palette.ink};">${heading}</h1>
    <p style="margin:0 0 24px;font-size:12px;letter-spacing:2px;color:${palette.muted};text-transform:uppercase;">Pedido #${orderId.slice(0, 8).toUpperCase()}</p>
    <p style="font-size:15px;color:${palette.ink};line-height:1.7;">Olá ${customerName},</p>
    <p style="font-size:15px;color:${palette.ink};line-height:1.7;">${bodyText}</p>
    ${itemsTable(items, total, shippingFee)}
    <p style="font-size:13px;color:${palette.muted};line-height:1.7;margin-top:24px;">Obrigada por apoiares o trabalho artesanal e a reutilização de tecidos.</p>
  `
  return base(`${heading} — Jafui Ecobags`, body)
}

export function declinedEmail({ customerName, orderId, items, total, bodyText }: BaseEmailProps) {
  const body = `
    <h1 style="margin:0 0 8px;font-size:22px;font-weight:normal;letter-spacing:2px;text-transform:uppercase;color:${palette.ink};">Atualização do Pedido</h1>
    <p style="margin:0 0 24px;font-size:12px;letter-spacing:2px;color:${palette.muted};text-transform:uppercase;">Pedido #${orderId.slice(0, 8).toUpperCase()}</p>
    <p style="font-size:15px;color:${palette.ink};line-height:1.7;">Olá ${customerName},</p>
    <p style="font-size:15px;color:${palette.ink};line-height:1.7;">${bodyText}</p>
    ${itemsTable(items, total)}
    <p style="font-size:13px;color:${palette.muted};line-height:1.7;margin-top:24px;">Pedimos desculpa pelo incómodo. Podes continuar a ver as nossas outras peças.</p>
  `
  return base(`Atualização do pedido — Jafui Ecobags`, body)
}
