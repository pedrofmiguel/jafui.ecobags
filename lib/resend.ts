import { Resend } from 'resend'

export async function sendEmail(to: string, subject: string, html: string) {
  if (!process.env.RESEND_API_KEY) throw new Error('RESEND_API_KEY is not configured')
  const resend = new Resend(process.env.RESEND_API_KEY)
  const from = process.env.RESEND_FROM_EMAIL ?? 'onboarding@resend.dev'
  const { error } = await resend.emails.send({ from, to, subject, html })
  if (error) throw new Error(`Email send failed: ${error.message}`)
}
