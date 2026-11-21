import { normaliseCopy } from '@/lib/copy'
import { formatPrice } from '@/lib/format'

interface OrderItem {
  product_name: string
  variant_label?: string | null
  variant_value?: string | null
  quantity: number
  price: number
}

/**
 * Every fixed line of the customer emails, editable in Textos → Emails
 * (saved as "email.<key>" on the Portuguese copy; the emails go out in
 * Portuguese). Each email's subject and main message are separate, in
 * Definições. {nome} is the customer's name, {numero} the order number.
 */
export const EMAIL_TEXT_DEFAULTS = {
  brand: 'Jafui Ecobags',
  footer: 'Cada peça é única — feita de tecidos reutilizados.',
  greeting: 'Olá {nome},',
  orderNumber: 'Pedido #{numero}',
  item: 'Artigo',
  quantity: 'Qtd',
  price: 'Preço',
  subtotal: 'Subtotal',
  discount: 'Desconto',
  shipping: 'Envio',
  total: 'Total',
  pendingTitle: 'Pedido Recebido',
  pendingClosing: 'Entraremos em contacto em breve.',
  approvedTitle: 'Pedido Aprovado',
  approvedButton: 'Concluir Pagamento',
  approvedMethods: 'Podes pagar com cartão, Apple Pay, Google Pay ou qualquer método disponível no checkout.',
  approvedFallback: 'Se o botão não funcionar, copia este link:',
  processingTitle: 'Pagamento Recebido',
  processingClosing: 'Avisamos-te assim que a encomenda seguir.',
  sentTitleMail: 'Encomenda Enviada',
  sentTitlePickup: 'Encomenda Entregue',
  sentClosing: 'Obrigada por apoiares o trabalho artesanal e a reutilização de tecidos.',
  declinedTitle: 'Atualização do Pedido',
  declinedClosing: 'Pedimos desculpa pelo incómodo. Podes continuar a ver as nossas outras peças.',
  // A pedido cancelled because the 48 hours to pay ran out: this replaces
  // the declined email's title and message (Definições), which talk of stock.
  expiredTitle: 'Pedido Cancelado',
  expiredMessage:
    'O prazo de 48 horas para o pagamento terminou sem o recebermos, por isso cancelámos o teu pedido. Se ainda quiseres a peça, podes voltar a encomendá-la na loja enquanto estiver disponível.',
  // Added to the declined email when the order had been paid.
  refundedSumUp: 'O valor que pagaste foi reembolsado por inteiro. Pode demorar alguns dias úteis a aparecer na tua conta.',
  refundedManual: 'Vamos devolver-te o valor que pagaste pelo mesmo meio que usaste para pagar.',
  returnedTitle: 'Devolução Recebida',
  returnedClosing: 'Se tiveres alguma dúvida, responde a este email.',
}

export type EmailText = typeof EMAIL_TEXT_DEFAULTS

/** The email lines in effect: hers where she has set one, the defaults elsewhere. */
export function emailText(rawCopy: unknown): EmailText {
  const saved = normaliseCopy(rawCopy).pt?.text ?? {}
  const out = { ...EMAIL_TEXT_DEFAULTS }
  for (const key of Object.keys(out) as (keyof EmailText)[]) {
    const value = saved[`email.${key}`]
    if (typeof value === 'string' && value.trim()) out[key] = value
  }
  return out
}

interface BaseEmailProps {
  customerName: string
  orderId: string
  items: OrderItem[]
  total: number
  bodyText: string
  /** The fixed lines; the defaults when not given. */
  text?: EmailText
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

/** Her text is written into HTML, so a "<" or "&" in it must not break the email. */
function esc(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** A line with its {placeholders} filled in, escaped for HTML. */
function fill(template: string, vars: Record<string, string> = {}): string {
  return esc(template.replace(/\{(\w+)\}/g, (match, key: string) => vars[key] ?? match))
}

function base(title: string, body: string, text: EmailText) {
  return `<!DOCTYPE html>
<html lang="pt">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:${palette.bg};font-family:Georgia,serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:${palette.bg};padding:40px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border:1px solid ${palette.border};">
        <!-- Header -->
        <tr><td style="background:${palette.ink};padding:32px 40px;">
          <p style="margin:0;color:#F7F3EE;font-size:11px;letter-spacing:4px;text-transform:uppercase;">${fill(text.brand)}</p>
        </td></tr>
        <!-- Body -->
        <tr><td style="padding:40px;">${body}</td></tr>
        <!-- Footer -->
        <tr><td style="padding:24px 40px;border-top:1px solid ${palette.border};">
          <p style="margin:0;color:${palette.muted};font-size:11px;letter-spacing:1px;">${fill(text.footer)}</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`
}

/** The heading, the order number and the greeting every email opens with. */
function opening(heading: string, orderId: string, customerName: string, bodyText: string, text: EmailText) {
  const numero = orderId.slice(0, 8).toUpperCase()
  return `
    <h1 style="margin:0 0 8px;font-size:22px;font-weight:normal;letter-spacing:2px;text-transform:uppercase;color:${palette.ink};">${fill(heading)}</h1>
    <p style="margin:0 0 24px;font-size:12px;letter-spacing:2px;color:${palette.muted};text-transform:uppercase;">${fill(text.orderNumber, { numero })}</p>
    <p style="font-size:15px;color:${palette.ink};line-height:1.7;">${fill(text.greeting, { nome: customerName })}</p>
    <p style="font-size:15px;color:${palette.ink};line-height:1.7;">${bodyText}</p>`
}

function itemsTable(items: OrderItem[], total: number, text: EmailText, shippingFee?: number, discount?: number) {
  const rows = items.map((item) => {
    const variant = item.variant_value ? ` <span style="color:${palette.muted};font-size:12px;">(${item.variant_value})</span>` : ''
    return `<tr>
      <td style="padding:10px 0;border-bottom:1px solid ${palette.border};font-size:14px;color:${palette.ink};">${item.product_name}${variant}</td>
      <td style="padding:10px 0;border-bottom:1px solid ${palette.border};font-size:14px;color:${palette.muted};text-align:center;">${item.quantity}</td>
      <td style="padding:10px 0;border-bottom:1px solid ${palette.border};font-size:14px;color:${palette.ink};text-align:right;">${formatPrice(item.price * item.quantity)}</td>
    </tr>`
  }).join('')

  const hasDiscount = discount != null && discount > 0
  const hasShipping = shippingFee != null && shippingFee > 0
  const subtotal = total - (shippingFee ?? 0) + (discount ?? 0)

  const line = (label: string, value: string, colour = palette.ink) => `
    <tr>
      <td colspan="2" style="padding-top:6px;font-size:13px;letter-spacing:2px;text-transform:uppercase;color:${palette.muted};">${fill(label)}</td>
      <td style="padding-top:6px;font-size:14px;color:${colour};text-align:right;">${value}</td>
    </tr>`

  // Only worth breaking the total down when something modifies it.
  const summaryRows =
    hasDiscount || hasShipping
      ? [
          line(text.subtotal, formatPrice(subtotal)),
          hasDiscount ? line(text.discount, `−${formatPrice(discount!)}`, '#2D6A2D') : '',
          hasShipping ? line(text.shipping, formatPrice(shippingFee!)) : '',
        ].join('')
      : ''

  const th = (align: string) =>
    `text-align:${align};font-size:10px;letter-spacing:3px;text-transform:uppercase;color:${palette.muted};padding-bottom:8px;border-bottom:1px solid ${palette.border};`

  return `<table width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;">
    <tr>
      <th style="${th('left')}">${fill(text.item)}</th>
      <th style="${th('center')}">${fill(text.quantity)}</th>
      <th style="${th('right')}">${fill(text.price)}</th>
    </tr>
    ${rows}
    ${summaryRows}
    <tr>
      <td colspan="2" style="padding-top:12px;font-size:13px;letter-spacing:2px;text-transform:uppercase;color:${palette.muted};border-top:1px solid ${palette.border};">${fill(text.total)}</td>
      <td style="padding-top:12px;font-size:16px;color:${palette.ink};text-align:right;font-weight:bold;border-top:1px solid ${palette.border};">${formatPrice(total)}</td>
    </tr>
  </table>`
}

const closing = (line: string) =>
  `<p style="font-size:13px;color:${palette.muted};line-height:1.7;margin-top:24px;">${fill(line)}</p>`

export function pendingEmail({
  customerName, orderId, items, total, bodyText, discount, text = EMAIL_TEXT_DEFAULTS,
}: BaseEmailProps & { discount?: number }) {
  const body = `
    ${opening(text.pendingTitle, orderId, customerName, bodyText, text)}
    ${itemsTable(items, total, text, undefined, discount)}
    ${closing(text.pendingClosing)}
  `
  return base(`${text.pendingTitle} — ${text.brand}`, body, text)
}

export function approvedEmail({
  customerName, orderId, items, total, bodyText, paymentUrl, shippingFee, text = EMAIL_TEXT_DEFAULTS,
}: ApprovedEmailProps) {
  const body = `
    ${opening(text.approvedTitle, orderId, customerName, bodyText, text)}
    ${itemsTable(items, total, text, shippingFee)}

    <table width="100%" cellpadding="0" cellspacing="0" style="margin:32px 0;"><tr><td align="center">
      <a href="${paymentUrl}" style="display:inline-block;background:${palette.ink};color:#F7F3EE;text-decoration:none;font-size:11px;letter-spacing:3px;text-transform:uppercase;padding:16px 40px;">${fill(text.approvedButton)}</a>
    </td></tr></table>

    <p style="font-size:12px;color:${palette.muted};text-align:center;">${fill(text.approvedMethods)}</p>
    <p style="font-size:11px;color:${palette.muted};text-align:center;margin-top:8px;">${fill(text.approvedFallback)} <a href="${paymentUrl}" style="color:${palette.muted};">${paymentUrl}</a></p>
  `
  return base(`${text.approvedTitle} — ${text.brand}`, body, text)
}

export function sentEmail({
  customerName, orderId, items, total, bodyText, shippingFee, isMail, text = EMAIL_TEXT_DEFAULTS,
}: BaseEmailProps & { shippingFee?: number; isMail?: boolean }) {
  const heading = isMail ? text.sentTitleMail : text.sentTitlePickup
  const body = `
    ${opening(heading, orderId, customerName, bodyText, text)}
    ${itemsTable(items, total, text, shippingFee)}
    ${closing(text.sentClosing)}
  `
  return base(`${heading} — ${text.brand}`, body, text)
}

/** Her payment is in and the order is being prepared. */
export function processingEmail({
  customerName, orderId, items, total, bodyText, shippingFee, text = EMAIL_TEXT_DEFAULTS,
}: BaseEmailProps & { shippingFee?: number }) {
  const body = `
    ${opening(text.processingTitle, orderId, customerName, bodyText, text)}
    ${itemsTable(items, total, text, shippingFee)}
    ${closing(text.processingClosing)}
  `
  return base(`${text.processingTitle} — ${text.brand}`, body, text)
}

/** The order came back to the atelier. */
export function returnedEmail({
  customerName, orderId, items, total, bodyText, shippingFee, text = EMAIL_TEXT_DEFAULTS,
}: BaseEmailProps & { shippingFee?: number }) {
  const body = `
    ${opening(text.returnedTitle, orderId, customerName, bodyText, text)}
    ${itemsTable(items, total, text, shippingFee)}
    ${closing(text.returnedClosing)}
  `
  return base(`${text.returnedTitle} — ${text.brand}`, body, text)
}

/**
 * The order was refused or cancelled. `expired`: nobody paid within the 48
 * hours, said instead of the usual message. `refund`: it had been paid, and
 * the money went back through SumUp or goes back the way it came.
 */
export function declinedEmail({
  customerName, orderId, items, total, bodyText, expired, refund, text = EMAIL_TEXT_DEFAULTS,
}: BaseEmailProps & { expired?: boolean; refund?: 'sumup' | 'manual' | null }) {
  const heading = expired ? text.expiredTitle : text.declinedTitle
  const message = expired ? fill(text.expiredMessage) : bodyText
  const refundLine = refund === 'sumup' ? text.refundedSumUp : refund === 'manual' ? text.refundedManual : null
  const body = `
    ${opening(heading, orderId, customerName, message, text)}
    ${refundLine ? `<p style="font-size:15px;color:${palette.ink};line-height:1.7;">${fill(refundLine)}</p>` : ''}
    ${itemsTable(items, total, text)}
    ${closing(text.declinedClosing)}
  `
  return base(`${heading} — ${text.brand}`, body, text)
}
