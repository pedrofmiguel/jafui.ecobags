import nodemailer from 'nodemailer'

export async function sendEmail(to: string, subject: string, html: string) {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
    throw new Error('GMAIL_USER or GMAIL_APP_PASSWORD is not configured')
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  })

  const { rejected } = await transporter.sendMail({
    from: `Jafui Ecobags <${process.env.GMAIL_USER}>`,
    to,
    subject,
    html,
  })

  if (rejected.length > 0) {
    throw new Error(`Email rejected for: ${rejected.join(', ')}`)
  }
}
