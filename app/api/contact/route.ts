import { NextRequest, NextResponse } from 'next/server'
import { sendEmail } from '@/lib/resend'

function esc(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

export async function POST(req: NextRequest) {
  const body = await req.json()

  const { name, email, message, _hp, _ts } = body

  // Honeypot — bots fill this hidden field
  if (_hp) {
    return NextResponse.json({ ok: true })
  }

  // Time check — form must be open for at least 3 seconds
  if (!_ts || Date.now() - Number(_ts) < 3000) {
    return NextResponse.json({ error: 'Submissão demasiado rápida. Tenta novamente.' }, { status: 429 })
  }

  if (!name?.trim() || !email?.trim() || !message?.trim()) {
    return NextResponse.json({ error: 'Preenche todos os campos obrigatórios.' }, { status: 400 })
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email)) {
    return NextResponse.json({ error: 'Email inválido.' }, { status: 400 })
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
    await sendEmail(adminEmail, `Contacto de ${name} — Jafui Ecobags`, html)
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('Contact email failed:', err)
    return NextResponse.json({ error: 'Erro ao enviar mensagem. Tenta novamente mais tarde.' }, { status: 500 })
  }
}
