import { normaliseCopy, type LocalisedCopy } from '@/lib/copy'
import { formatPrice } from '@/lib/format'
import { isLocale, type Locale } from '@/lib/i18n/dictionaries'
import { isArranged, marketLink, marketWhen, type PickupChoice } from '@/lib/market-days'
import { pieceName, type ItemChange } from '@/lib/order-changes'

interface OrderItem {
  product_name: string
  variant_label?: string | null
  variant_value?: string | null
  quantity: number
  price: number
}

/**
 * Every text of the customer emails, editable in Textos → Emails, in both
 * languages (saved as "email.<key>" on each language's copy): each email's
 * subject, title, message and closing lines, and the parts all of them
 * share. {nome} is the customer's name and {numero} the order number, in
 * any of them. An order's emails go out in the language its customer shopped
 * in (orders.locale); these are the Portuguese.
 */
export const EMAIL_TEXT_DEFAULTS = {
  // In every email.
  brand: 'Jafui Ecobags',
  footer: 'Cada peça é única, feita de tecidos reutilizados.',
  greeting: 'Olá {nome},',
  orderNumber: 'Pedido #{numero}',
  item: 'Artigo',
  quantity: 'Qtd',
  price: 'Preço',
  subtotal: 'Subtotal',
  discount: 'Desconto',
  shipping: 'Envio',
  total: 'Total',
  // A hand-delivered order's market, chosen in the checkout (9 Dec 2026):
  // the words over it, and what goes there when none of the dates suited.
  pickupPlace: 'Levantamento',
  pickupArranged: 'Combinamos contigo o dia e o local por email.',
  pendingSubject: 'Recebemos o teu pedido | Jafui Ecobags',
  pendingTitle: 'Pedido Recebido',
  pendingMessage:
    'Obrigada pela tua encomenda! Vamos analisá-la e entraremos em contacto contigo em breve com os próximos passos.',
  pendingClosing: 'Entraremos em contacto em breve.',
  approvedSubject: 'O teu pedido foi aprovado | Jafui Ecobags',
  approvedTitle: 'Pedido Aprovado',
  approvedMessage: 'Boa notícia! O teu pedido foi aprovado. Usa o botão abaixo para concluir o pagamento.',
  approvedButton: 'Concluir Pagamento',
  approvedMethods: 'Podes pagar com cartão, Apple Pay, Google Pay ou qualquer método disponível no checkout.',
  approvedFallback: 'Se o botão não funcionar, copia este link:',
  // When she took pieces off the order or swapped them before approving it
  // (9 Dec 2026): {peca} is the piece that left, {nova} the one that came in.
  changesTitle: 'O que mudou no teu pedido',
  changeRemoved: '{peca} já não está disponível, por isso saiu do pedido.',
  changeReplaced: 'Trocámos {peca} por {nova}.',
  processingSubject: 'Pagamento recebido | Já Fui Ecobags',
  processingTitle: 'Pagamento Recebido',
  processingMessage:
    'Recebemos o teu pagamento. A tua encomenda está agora a ser preparada no atelier e avisamos-te assim que seguir.',
  processingClosing: 'Avisamos-te assim que a encomenda seguir.',
  sentSubject: 'A tua encomenda seguiu viagem | Jafui Ecobags',
  sentTitleMail: 'Encomenda Enviada',
  sentTitlePickup: 'Encomenda Entregue',
  // Two messages: sentMessage for an order handed over in person (the one
  // email there was, kept under its old key so her saved text stays put),
  // sentMessageMail for one sent by post (since 30 Nov 2026).
  sentMessage: 'A tua encomenda está pronta para ser recolhida no local acordado por e-mail! Estamos à tua espera!',
  sentMessageMail: 'A tua encomenda já saiu do atelier! Vais recebê-la em breve.',
  // Only when she typed the tracking number as she marked it sent. {site} is
  // a link to the carrier's tracking page: its words and its address are the
  // next two texts (client, 7 Dec 2026).
  sentTracking: 'Podes seguir o teu envio no {site}, usando o código {seguimento}.',
  sentTrackingSite: 'site dos CTT',
  sentTrackingUrl: 'https://www.ctt.pt/feapl_2/app/open/objectSearch/objectSearch.jspx?request_locale=pt',
  sentClosing: 'Obrigada por apoiares o trabalho artesanal e a reutilização de tecidos.',
  declinedSubject: 'Atualização sobre o teu pedido | Jafui Ecobags',
  declinedTitle: 'Atualização do Pedido',
  declinedMessage:
    'Lamentamos, mas não nos foi possível satisfazer o teu pedido neste momento devido à disponibilidade de stock.',
  declinedClosing: 'Pedimos desculpa pelo incómodo. Podes continuar a ver as nossas outras peças.',
  // An order cancelled because the time to pay ran out: this replaces the
  // declined email's subject, title and message, which talk of stock.
  expiredSubject: 'O teu pedido foi cancelado | Jafui Ecobags',
  expiredTitle: 'Pedido Cancelado',
  expiredMessage:
    'O prazo de 24 horas para o pagamento terminou sem o recebermos, por isso cancelámos o teu pedido. Se ainda quiseres a peça, podes voltar a encomendá-la na loja enquanto estiver disponível.',
  // Added to the declined email when the order had been paid.
  refundedSumUp: 'O valor que pagaste foi reembolsado por inteiro. Pode demorar alguns dias úteis a aparecer na tua conta.',
  refundedManual: 'Vamos devolver-te o valor que pagaste pelo mesmo meio que usaste para pagar.',
  returnedSubject: 'Recebemos a tua devolução | Já Fui Ecobags',
  returnedTitle: 'Devolução Recebida',
  returnedMessage:
    'A tua encomenda foi devolvida e já chegou ao atelier. Vamos tratar do reembolso e entramos em contacto contigo se precisarmos de mais alguma informação.',
  returnedClosing: 'Se tiveres alguma dúvida, responde a este email.',
}

export type EmailText = typeof EMAIL_TEXT_DEFAULTS

/** The same texts for a customer who shopped on the English site. */
export const EMAIL_TEXT_DEFAULTS_EN: EmailText = {
  brand: 'Jafui Ecobags',
  footer: 'Every piece is one of a kind, made from reclaimed fabrics.',
  greeting: 'Hello {nome},',
  orderNumber: 'Order #{numero}',
  item: 'Item',
  quantity: 'Qty',
  price: 'Price',
  subtotal: 'Subtotal',
  discount: 'Discount',
  shipping: 'Shipping',
  total: 'Total',
  pickupPlace: 'Collection',
  pickupArranged: 'We will arrange the day and place with you by email.',
  pendingSubject: 'We received your order | Jafui Ecobags',
  pendingTitle: 'Order received',
  pendingMessage:
    'Thank you for your order! We will look at it and get back to you soon with the next steps.',
  pendingClosing: 'We will be in touch soon.',
  approvedSubject: 'Your order has been approved | Jafui Ecobags',
  approvedTitle: 'Order approved',
  approvedMessage: 'Good news! Your order has been approved. Use the button below to complete your payment.',
  approvedButton: 'Complete payment',
  approvedMethods: 'You can pay by card, Apple Pay, Google Pay or any method available at checkout.',
  approvedFallback: 'If the button does not work, copy this link:',
  changesTitle: 'What changed in your order',
  changeRemoved: '{peca} is no longer available, so it has been taken off your order.',
  changeReplaced: 'We replaced {peca} with {nova}.',
  processingSubject: 'Payment received | Já Fui Ecobags',
  processingTitle: 'Payment received',
  processingMessage:
    'We have received your payment. Your order is now being prepared at the atelier, and we will let you know as soon as it ships.',
  processingClosing: 'We will let you know as soon as your order ships.',
  sentSubject: 'Your order is on its way | Jafui Ecobags',
  sentTitleMail: 'Order shipped',
  sentTitlePickup: 'Order delivered',
  sentMessage: 'Your order is ready to be collected from the location agreed by email! We’re looking forward to seeing you!',
  sentMessageMail: 'Your order has already left the studio! You’ll be receiving it soon.',
  sentTracking: 'You can track your parcel on the {site} using the code {seguimento}.',
  sentTrackingSite: 'CTT website',
  sentTrackingUrl: 'https://www.ctt.pt/feapl_2/app/open/objectSearch/objectSearch.jspx?request_locale=en',
  sentClosing: 'Thank you for supporting handmade work and the reuse of fabrics.',
  declinedSubject: 'An update on your order | Jafui Ecobags',
  declinedTitle: 'Order update',
  declinedMessage:
    'We are sorry, but we are unable to fulfil your order at the moment because the piece is no longer available.',
  declinedClosing: 'We apologise for the inconvenience. You are welcome to browse our other pieces.',
  expiredSubject: 'Your order has been cancelled | Jafui Ecobags',
  expiredTitle: 'Order cancelled',
  expiredMessage:
    'The 24 hours to pay ran out before we received your payment, so we have cancelled your order. If you would still like the piece, you can order it again from the shop while it is available.',
  refundedSumUp: 'The amount you paid has been refunded in full. It may take a few working days to appear in your account.',
  refundedManual: 'We will refund the amount you paid through the same method you used to pay.',
  returnedSubject: 'We received your return | Já Fui Ecobags',
  returnedTitle: 'Return received',
  returnedMessage:
    'Your order has been returned and has reached the atelier. We will process your refund and get in touch if we need any more information.',
  returnedClosing: 'If you have any questions, just reply to this email.',
}

/** The built-in texts, by language. */
export const EMAIL_DEFAULTS: Record<Locale, EmailText> = { pt: EMAIL_TEXT_DEFAULTS, en: EMAIL_TEXT_DEFAULTS_EN }

/**
 * The language an order's emails go out in: the one its customer shopped in.
 * Portuguese for orders from before it was kept (orders.locale).
 */
export function orderLocale(order: { locale?: unknown } | null | undefined): Locale {
  return isLocale(order?.locale) ? order.locale : 'pt'
}

/**
 * Where each email's subject and message were kept before they joined the
 * rest here: site_settings columns, written by Definições. Still read (after
 * her text in the copy, before the default), so nothing saved there is lost.
 * Textos moves them into the copy when it opens and empties them when it
 * saves, so from then on each text lives in one place.
 */
export const LEGACY_EMAIL_COLUMNS = {
  email_pending_subject: 'pendingSubject',
  email_pending_body: 'pendingMessage',
  email_approved_subject: 'approvedSubject',
  email_approved_body: 'approvedMessage',
  email_declined_subject: 'declinedSubject',
  email_declined_body: 'declinedMessage',
  email_processing_subject: 'processingSubject',
  email_processing_body: 'processingMessage',
  email_sent_subject: 'sentSubject',
  email_sent_body: 'sentMessage',
  email_returned_subject: 'returnedSubject',
  email_returned_body: 'returnedMessage',
} as const satisfies Record<string, keyof EmailText>

/** The site_settings row, or as much of it as was selected. */
type SettingsRow = { copy?: unknown } & Record<string, unknown>

const filled = (value: unknown): value is string => typeof value === 'string' && value.trim() !== ''

/**
 * The email texts in effect, in one language: hers where she has set one,
 * the defaults elsewhere. English never borrows her Portuguese: an English
 * email with a Portuguese sentence in it would be worse than the default.
 */
export function emailText(settings: SettingsRow | null | undefined, locale: Locale = 'pt'): EmailText {
  const saved = normaliseCopy(settings?.copy)[locale]?.text ?? {}
  const out = { ...EMAIL_DEFAULTS[locale] }
  // The old columns only ever held Portuguese.
  for (const [column, key] of locale === 'pt' ? Object.entries(LEGACY_EMAIL_COLUMNS) : []) {
    const value = settings?.[column]
    if (filled(value)) out[key] = value
  }
  for (const key of Object.keys(out) as (keyof EmailText)[]) {
    const value = saved[`email.${key}`]
    if (filled(value)) out[key] = value
  }
  return out
}

/**
 * For Textos: what the old columns hold, moved into the copy wherever she has
 * no text of her own there yet, so each email text is one field. A column
 * still holding the built-in text is left out, so its field shows unchanged.
 */
export function foldEmailColumns(copy: LocalisedCopy, settings: SettingsRow | null | undefined): LocalisedCopy {
  const text = { ...copy.pt?.text }
  for (const [column, key] of Object.entries(LEGACY_EMAIL_COLUMNS)) {
    const value = settings?.[column]
    const field = `email.${key}`
    if (filled(value) && !filled(text[field]) && value.trim() !== EMAIL_TEXT_DEFAULTS[key].trim()) {
      text[field] = value
    }
  }
  return { ...copy, pt: { ...copy.pt, text } }
}

/** The old columns that still hold something, for Textos to empty when it saves. */
export function heldEmailColumns(settings: SettingsRow | null | undefined): string[] {
  return Object.keys(LEGACY_EMAIL_COLUMNS).filter((column) => settings?.[column] != null)
}

/**
 * A text with {nome} and {numero} filled in for one order, and any `extra`
 * an email has of its own ({seguimento}). Still plain text.
 */
function personalise(template: string, orderId: string, customerName: string, extra: Record<string, string> = {}): string {
  const vars: Record<string, string> = { nome: customerName, numero: orderId.slice(0, 8).toUpperCase(), ...extra }
  return template.replace(/\{(\w+)\}/g, (match, key: string) => vars[key] ?? match)
}

/** Every text of an email, personalised for one order (personalise). */
function forOrder(text: EmailText, orderId: string, customerName: string, extra?: Record<string, string>): EmailText {
  const out = { ...text }
  for (const key of Object.keys(out) as (keyof EmailText)[]) out[key] = personalise(out[key], orderId, customerName, extra)
  return out
}

/** An email's subject line, personalised for its order. Plain text, not HTML. */
export function emailSubject(template: string, orderId: string, customerName: string): string {
  return personalise(template, orderId, customerName)
}

interface BaseEmailProps {
  customerName: string
  orderId: string
  items: OrderItem[]
  total: number
  /** Every text of the email; the defaults when not given. */
  text?: EmailText
  /** The order's language (orderLocale): the page's language and how prices are written. */
  locale?: Locale
  /** A hand-delivered order's market (orders.pickup_market, read with pickupChoiceFrom). */
  pickup?: PickupChoice | null
  /**
   * The coupon's discount (orders.discount_amount), so the pieces, the
   * discount and the shipping add up to the total. Only the first email had
   * it until 9 Dec 2026; the others showed the discounted subtotal.
   */
  discount?: number
}

interface ApprovedEmailProps extends BaseEmailProps {
  paymentUrl: string
  shippingFee?: number
  /** The pieces she took off or swapped before approving (orders.item_changes). */
  changes?: ItemChange[]
}

/**
 * The site's own colours (app/globals.css: the front page's sand, its ink
 * and hairline), so an email looks like the shop it comes from. They were
 * the old cream, brown and Georgia until 8 Dec 2026.
 */
const palette = {
  bg: '#EDE4D6',
  card: '#FFFFFF',
  ink: '#2B2A26',
  muted: '#5C574D',
  faint: '#8A8170',
  border: '#CFC5B4',
  green: '#6B7D37',
}

/** The site's face is Satoshi, which email apps do not load: the nearest sans they all have. */
const FONT = "'Helvetica Neue', Helvetica, Arial, sans-serif"

/** Where the shop lives, for when NEXT_PUBLIC_SITE_URL is not set where the email is sent from. */
const SHOP_URL = 'https://www.jafui.store'

/** The shop's address, without a trailing slash: the mark's image and the link at the foot of every email. */
function siteAddress(): string {
  return ((process.env.NEXT_PUBLIC_SITE_URL ?? '').trim() || SHOP_URL).replace(/\/$/, '')
}

/** Her text is written into HTML, so a "<" or "&" in it must not break the email. */
function esc(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}


/**
 * Every email's frame: the JÁ FUI mark on the sand, as the site's header
 * sets it; the email itself on a white sheet; and under it the footer line
 * and the shop's address, a link back to it (client, 8 Dec 2026).
 *
 * The mark is the site's own image, so it needs the site's address; without
 * one (a local test) the brand name stands in, as it does where an email
 * app holds images back.
 */
function base(title: string, body: string, text: EmailText, locale: Locale = 'pt') {
  const site = siteAddress()
  const host = site.replace(/^https?:\/\//, '')
  const mark = site
    ? `<a href="${esc(site)}" style="text-decoration:none;"><img src="${esc(site)}/brand/jafui-mark-black.png" width="48" height="48" alt="${esc(text.brand)}" style="display:block;border:0;width:48px;height:auto;color:${palette.ink};font-family:${FONT};font-size:13px;"></a>`
    : `<p style="margin:0;color:${palette.ink};font-size:13px;letter-spacing:2px;text-transform:uppercase;">${esc(text.brand)}</p>`
  return `<!DOCTYPE html>
<html lang="${locale}">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:${palette.bg};font-family:${FONT};color:${palette.ink};">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:${palette.bg};padding:32px 12px 40px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <!-- Header: the mark on the sand -->
        <tr><td style="padding:0 0 24px;">${mark}</td></tr>
        <!-- Body: a white sheet -->
        <tr><td style="background:${palette.card};border:1px solid ${palette.border};padding:40px 36px;">${body}</td></tr>
        <!-- Footer: the line and the way back to the shop -->
        <tr><td style="padding:24px 4px 0;">
          <p style="margin:0;color:${palette.muted};font-size:12px;line-height:1.6;">${esc(text.footer)}</p>
          ${site ? `<p style="margin:8px 0 0;font-size:12px;line-height:1.6;"><a href="${esc(site)}" style="color:${palette.ink};text-decoration:underline;">${esc(host)}</a></p>` : ''}
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`
}

/**
 * The heading, the order number, the greeting and the message every email
 * opens with. A line break she types in the message is kept.
 */
function opening(heading: string, message: string, text: EmailText) {
  return `
    <h1 style="margin:0 0 6px;font-family:${FONT};font-size:26px;line-height:1.15;font-weight:500;letter-spacing:-0.3px;color:${palette.ink};">${esc(heading)}</h1>
    <p style="margin:0 0 28px;font-size:12px;color:${palette.faint};">${esc(text.orderNumber)}</p>
    <p style="font-size:15px;color:${palette.ink};line-height:1.65;">${esc(text.greeting)}</p>
    <p style="font-size:15px;color:${palette.ink};line-height:1.65;">${esc(message).replace(/\r?\n/g, '<br>')}</p>`
}

function itemsTable(
  items: OrderItem[],
  total: number,
  text: EmailText,
  locale: Locale,
  shippingFee?: number,
  discount?: number
) {
  const money = (amount: number) => formatPrice(amount, locale)
  const rows = items.map((item) => {
    const variant = item.variant_value ? ` <span style="color:${palette.faint};font-size:13px;">(${esc(item.variant_value)})</span>` : ''
    return `<tr>
      <td style="padding:12px 0;border-bottom:1px solid ${palette.border};font-size:14px;color:${palette.ink};">${esc(item.product_name)}${variant}</td>
      <td style="padding:12px 0;border-bottom:1px solid ${palette.border};font-size:14px;color:${palette.faint};text-align:center;">${item.quantity}</td>
      <td style="padding:12px 0;border-bottom:1px solid ${palette.border};font-size:14px;color:${palette.ink};text-align:right;white-space:nowrap;">${money(item.price * item.quantity)}</td>
    </tr>`
  }).join('')

  const hasDiscount = discount != null && discount > 0
  const hasShipping = shippingFee != null && shippingFee > 0
  const subtotal = total - (shippingFee ?? 0) + (discount ?? 0)

  const line = (label: string, value: string, colour = palette.ink) => `
    <tr>
      <td colspan="2" style="padding-top:8px;font-size:13px;color:${palette.muted};">${esc(label)}</td>
      <td style="padding-top:8px;font-size:14px;color:${colour};text-align:right;white-space:nowrap;">${value}</td>
    </tr>`

  // Only worth breaking the total down when something modifies it.
  const summaryRows =
    hasDiscount || hasShipping
      ? [
          line(text.subtotal, money(subtotal)),
          hasDiscount ? line(text.discount, `−${money(discount!)}`, palette.green) : '',
          hasShipping ? line(text.shipping, money(shippingFee!)) : '',
        ].join('')
      : ''

  const th = (align: string) =>
    `text-align:${align};font-size:12px;font-weight:normal;color:${palette.faint};padding-bottom:8px;border-bottom:1px solid ${palette.ink};`

  return `<table width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;">
    <tr>
      <th style="${th('left')}">${esc(text.item)}</th>
      <th style="${th('center')}">${esc(text.quantity)}</th>
      <th style="${th('right')}">${esc(text.price)}</th>
    </tr>
    ${rows}
    ${summaryRows}
    <tr>
      <td colspan="2" style="padding-top:14px;font-size:14px;color:${palette.ink};border-top:1px solid ${palette.ink};">${esc(text.total)}</td>
      <td style="padding-top:14px;font-size:18px;color:${palette.ink};text-align:right;font-weight:500;white-space:nowrap;border-top:1px solid ${palette.ink};">${money(total)}</td>
    </tr>
  </table>`
}

/**
 * Where a hand-delivered order is collected: the market the customer chose
 * in the checkout (client, 9 Dec 2026), on the sand under the message. Its
 * name links to its page when it has one. Nothing for a posted order, nor
 * for one from before the markets were listed.
 */
function pickupBlock(choice: PickupChoice | null | undefined, text: EmailText, locale: Locale): string {
  if (!choice) return ''
  let detail: string
  if (isArranged(choice)) {
    detail = `<p style="margin:0;font-size:15px;color:${palette.ink};line-height:1.55;">${esc(text.pickupArranged)}</p>`
  } else {
    const link = marketLink(choice)
    const name = link
      ? `<a href="${esc(link)}" style="color:${palette.ink};text-decoration:underline;">${esc(choice.name)}</a>`
      : esc(choice.name)
    const rest = [marketWhen(choice, locale), choice.place?.trim()].filter(Boolean).map((line) => esc(line!)).join('<br>')
    detail = `<p style="margin:0;font-size:15px;font-weight:500;color:${palette.ink};line-height:1.55;">${name}</p>${
      rest ? `<p style="margin:2px 0 0;font-size:14px;color:${palette.muted};line-height:1.55;">${rest}</p>` : ''
    }`
  }
  return `<table width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0 0;"><tr><td style="background:${palette.bg};padding:16px 18px;">
      <p style="margin:0 0 6px;font-size:12px;color:${palette.faint};">${esc(text.pickupPlace)}</p>
      ${detail}
    </td></tr></table>`
}

/**
 * What she changed before approving: a line per piece that left or was
 * swapped, the pieces in bold. Under the message, before the pieces as they
 * now are and the new total.
 */
function changesBlock(changes: ItemChange[] | undefined, text: EmailText): string {
  if (!changes?.length) return ''
  const bold = (name: string) => `<strong style="font-weight:600;">${esc(name)}</strong>`
  const lines = changes
    .map((c) => {
      let line = esc(c.kind === 'removed' ? text.changeRemoved : text.changeReplaced).split('{peca}').join(bold(pieceName(c.item)))
      if (c.kind === 'replaced') line = line.split('{nova}').join(bold(pieceName(c.by)))
      return `<li style="margin:0 0 6px;">${line}</li>`
    })
    .join('')
  return `<table width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0 0;"><tr><td style="border-left:2px solid ${palette.ink};padding:2px 0 2px 16px;">
      <p style="margin:0 0 8px;font-size:12px;color:${palette.faint};">${esc(text.changesTitle)}</p>
      <ul style="margin:0;padding:0 0 0 18px;font-size:15px;color:${palette.ink};line-height:1.55;">${lines}</ul>
    </td></tr></table>`
}

const closing = (line: string) =>
  `<p style="font-size:14px;color:${palette.muted};line-height:1.65;margin-top:28px;">${esc(line)}</p>`

export function pendingEmail({
  customerName, orderId, items, total, discount, pickup, locale = 'pt', text: saved = EMAIL_DEFAULTS[locale],
}: BaseEmailProps & { discount?: number }) {
  const text = forOrder(saved, orderId, customerName)
  const body = `
    ${opening(text.pendingTitle, text.pendingMessage, text)}
    ${pickupBlock(pickup, text, locale)}
    ${itemsTable(items, total, text, locale, undefined, discount)}
    ${closing(text.pendingClosing)}
  `
  return base(`${text.pendingTitle} | ${text.brand}`, body, text, locale)
}

export function approvedEmail({
  customerName, orderId, items, total, paymentUrl, shippingFee, discount, pickup, changes, locale = 'pt', text: saved = EMAIL_DEFAULTS[locale],
}: ApprovedEmailProps) {
  const text = forOrder(saved, orderId, customerName)
  const body = `
    ${opening(text.approvedTitle, text.approvedMessage, text)}
    ${changesBlock(changes, text)}
    ${pickupBlock(pickup, text, locale)}
    ${itemsTable(items, total, text, locale, shippingFee, discount)}

    <table width="100%" cellpadding="0" cellspacing="0" style="margin:32px 0;"><tr><td align="center">
      <a href="${paymentUrl}" style="display:inline-block;background:${palette.ink};color:${palette.bg};text-decoration:none;font-family:${FONT};font-size:13px;font-weight:500;letter-spacing:1.8px;text-transform:uppercase;padding:16px 32px;">${esc(text.approvedButton)} &rarr;</a>
    </td></tr></table>

    <p style="font-size:13px;color:${palette.muted};text-align:center;">${esc(text.approvedMethods)}</p>
    <p style="font-size:12px;color:${palette.faint};text-align:center;margin-top:8px;word-break:break-all;">${esc(text.approvedFallback)} <a href="${paymentUrl}" style="color:${palette.muted};">${paymentUrl}</a></p>
  `
  return base(`${text.approvedTitle} | ${text.brand}`, body, text, locale)
}

/**
 * The tracking sentence: {site} becomes a link to the carrier's tracking page
 * (sentTrackingSite's words, sentTrackingUrl's address, only an http(s) one),
 * and the code is set in bold, so it is easy to copy into that page.
 */
function trackingSentence(text: EmailText, code: string): string {
  const url = text.sentTrackingUrl.trim()
  const words = esc(text.sentTrackingSite.trim() || url)
  const site = /^https?:\/\//i.test(url)
    ? `<a href="${esc(url)}" style="color:${palette.ink};text-decoration:underline;">${words}</a>`
    : words
  const bold = esc(code)
  return esc(text.sentTracking).split('{site}').join(site).split(bold).join(`<strong>${bold}</strong>`)
}

/** `trackingNumber`: typed as she marked it sent; its sentence is left out without one. */
export function sentEmail({
  customerName, orderId, items, total, shippingFee, discount, isMail, trackingNumber, pickup, locale = 'pt', text: saved = EMAIL_DEFAULTS[locale],
}: BaseEmailProps & { shippingFee?: number; isMail?: boolean; trackingNumber?: string | null }) {
  const text = forOrder(saved, orderId, customerName, trackingNumber ? { seguimento: trackingNumber } : undefined)
  const heading = isMail ? text.sentTitleMail : text.sentTitlePickup
  const message = isMail ? text.sentMessageMail : text.sentMessage
  const body = `
    ${opening(heading, message, text)}
    ${trackingNumber ? `<p style="font-size:15px;color:${palette.ink};line-height:1.65;">${trackingSentence(text, trackingNumber)}</p>` : ''}
    ${isMail ? '' : pickupBlock(pickup, text, locale)}
    ${itemsTable(items, total, text, locale, shippingFee, discount)}
    ${closing(text.sentClosing)}
  `
  return base(`${heading} | ${text.brand}`, body, text, locale)
}

/** Her payment is in and the order is being prepared. */
export function processingEmail({
  customerName, orderId, items, total, shippingFee, discount, pickup, locale = 'pt', text: saved = EMAIL_DEFAULTS[locale],
}: BaseEmailProps & { shippingFee?: number }) {
  const text = forOrder(saved, orderId, customerName)
  const body = `
    ${opening(text.processingTitle, text.processingMessage, text)}
    ${pickupBlock(pickup, text, locale)}
    ${itemsTable(items, total, text, locale, shippingFee, discount)}
    ${closing(text.processingClosing)}
  `
  return base(`${text.processingTitle} | ${text.brand}`, body, text, locale)
}

/** The order came back to the atelier. */
export function returnedEmail({
  customerName, orderId, items, total, shippingFee, discount, locale = 'pt', text: saved = EMAIL_DEFAULTS[locale],
}: BaseEmailProps & { shippingFee?: number }) {
  const text = forOrder(saved, orderId, customerName)
  const body = `
    ${opening(text.returnedTitle, text.returnedMessage, text)}
    ${itemsTable(items, total, text, locale, shippingFee, discount)}
    ${closing(text.returnedClosing)}
  `
  return base(`${text.returnedTitle} | ${text.brand}`, body, text, locale)
}

/** The declined email's subject, or the expired one's (see declinedEmail). */
export function declinedSubject(text: EmailText, expired: boolean): string {
  return expired ? text.expiredSubject : text.declinedSubject
}

/**
 * The order was refused or cancelled. `expired`: nobody paid in time, said
 * instead of the usual title and message. `refund`: it had been paid, and
 * the money went back through SumUp or goes back the way it came.
 */
export function declinedEmail({
  customerName, orderId, items, total, shippingFee, discount, expired, refund, locale = 'pt', text: saved = EMAIL_DEFAULTS[locale],
}: BaseEmailProps & { shippingFee?: number; expired?: boolean; refund?: 'sumup' | 'manual' | null }) {
  const text = forOrder(saved, orderId, customerName)
  const heading = expired ? text.expiredTitle : text.declinedTitle
  const message = expired ? text.expiredMessage : text.declinedMessage
  const refundLine = refund === 'sumup' ? text.refundedSumUp : refund === 'manual' ? text.refundedManual : null
  const body = `
    ${opening(heading, message, text)}
    ${refundLine ? `<p style="font-size:15px;color:${palette.ink};line-height:1.65;">${esc(refundLine)}</p>` : ''}
    ${itemsTable(items, total, text, locale, shippingFee, discount)}
    ${closing(text.declinedClosing)}
  `
  return base(`${heading} | ${text.brand}`, body, text, locale)
}
