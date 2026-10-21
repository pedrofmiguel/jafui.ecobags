import { NextRequest, NextResponse } from 'next/server'
import { sendEmail } from '@/lib/resend'
import {
  isAllowedOrigin,
  clientIp,
  createRateLimiter,
  verifyTurnstile,
} from '@/lib/security'

function esc(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

const isThrottled = createRateLimiter({ windowMs: 60_000, max: 5 })

export async function POST(req: NextRequest) {
  const ip = clientIp(req)

  // ── 1. Origin ──────────────────────────────────────────────
  if (!isAllowedOrigin(req)) {
    console.warn(`[contact] blocked cross-origin post from ${ip}`)
    return NextResponse.json({ error: 'Pedido inválido.', code: 'rejected' }, { status: 403 })
  }

  // ── 2. Rate limit ──────────────────────────────────────────
  if (isThrottled(ip)) {
    console.warn(`[contact] rate limited ${ip}`)
    return NextResponse.json(
      { error: 'Demasiadas tentativas. Aguarda um momento.', code: 'tooMany' },
      { status: 429 }
    )
  }

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Pedido inválido.', code: 'rejected' }, { status: 400 })
  }

  const name = typeof body.name === 'string' ? body.name : ''
  const email = typeof body.email === 'string' ? body.email : ''
  const message = typeof body.message === 'string' ? body.message : ''
  const turnstileToken = typeof body.turnstileToken === 'string' ? body.turnstileToken : undefined
  const timestamp = body._ts

  // ── 3. Honeypot ────────────────────────────────────────────
  // Checked before Turnstile so obvious bots never cost us a network call.
  // Returns 200 so the bot believes it succeeded and stops retrying.
  if (body.company || body._hp) {
    console.warn(`[contact] honeypot tripped by ${ip}`)
    return NextResponse.json({ ok: true })
  }

  // Form must have been open for at least 3 seconds.
  if (!timestamp || Date.now() - Number(timestamp) < 3000) {
    return NextResponse.json(
      { error: 'Submissão demasiado rápida. Tenta novamente.', code: 'tooFast' },
      { status: 429 }
    )
  }

  // ── 4. Turnstile ───────────────────────────────────────────
  // Fails OPEN: if the secret is missing or Cloudflare is unreachable the
  // message still goes through. For a contact form a lost enquiry costs the
  // client real money; a spam message costs them a click. Do NOT copy this
  // to /api/orders or /api/coupons/validate — those must fail closed.
  const human = await verifyTurnstile(turnstileToken, ip, { failOpen: true })
  if (!human) {
    console.warn(`[contact] turnstile rejected ${ip}`)
    return NextResponse.json(
      { error: 'Não foi possível validar o pedido. Recarrega a página e tenta novamente.', code: 'rejected' },
      { status: 403 }
    )
  }

  // ── Validation ─────────────────────────────────────────────
  if (!name.trim() || !email.trim() || !message.trim()) {
    return NextResponse.json({ error: 'Preenche todos os campos obrigatórios.', code: 'required' }, { status: 400 })
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email)) {
    return NextResponse.json({ error: 'Email inválido.', code: 'email' }, { status: 400 })
  }

  const adminEmail = process.env.ADMIN_NOTIFY_EMAIL ?? process.env.GMAIL_USER
  if (!adminEmail) {
    return NextResponse.json({ error: 'Erro de configuração do servidor.' }, { status: 500 })
  }

  const safeName = esc(name)
  const safeEmail = esc(email)
  const safeMessage = esc(message)

  const html = `
    <div style="font-family:Georgia,serif;max-width:600px;margin:0 auto;background:#F7F3EE;padding:40px;">
      <p style="font-size:11px;letter-spacing:4px;text-transform:uppercase;color:#8C7D67;margin-bottom:24px;">Nova Mensagem — Jafui Ecobags</p>
      <table style="width:100%;border-collapse:collapse;">
        <tr>
          <td style="padding:8px 0;font-size:13px;color:#8C7D67;width:80px;">Nome</td>
          <td style="padding:8px 0;font-size:14px;color:#2C2416;">${safeName}</td>
        </tr>
        <tr>
          <td style="padding:8px 0;font-size:13px;color:#8C7D67;">Email</td>
          <td style="padding:8px 0;font-size:14px;color:#2C2416;"><a href="mailto:${safeEmail}" style="color:#2C2416;">${safeEmail}</a></td>
        </tr>
      </table>
      <div style="margin-top:24px;padding:20px;background:#EDE5D8;border:1px solid #D5C5B0;">
        <p style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#8C7D67;margin-bottom:12px;">Mensagem</p>
        <p style="font-size:14px;color:#2C2416;line-height:1.7;white-space:pre-line;">${safeMessage}</p>
      </div>
    </div>
  `

  try {
    console.info(`[contact] delivering message from ${safeEmail}`)
    await sendEmail(adminEmail, `Contacto de ${name} — Jafui Ecobags`, html)
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('Contact email failed:', err)
    return NextResponse.json({ error: 'Erro ao enviar mensagem. Tenta novamente mais tarde.' }, { status: 500 })
  }
}
