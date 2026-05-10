import { Resend } from 'resend'

export const resend = new Resend(process.env.RESEND_API_KEY!)

export async function sendEmail(to: string, subject: string, html: string) {
  const from = process.env.RESEND_FROM_EMAIL ?? 'orders@jafui.com'
  const { error } = await resend.emails.send({ from, to, subject, html })
  if (error) throw new Error(`Email send failed: ${error.message}`)
}
