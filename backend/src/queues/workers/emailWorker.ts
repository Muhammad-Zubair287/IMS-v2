/**
 * Email queue worker — three transports, in priority order:
 *
 *  1. SendGrid   — SENDGRID_API_KEY is set         (production)
 *  2. SMTP       — SMTP_USER + SMTP_PASS are set   (localhost dev with real delivery)
 *                  Works with Gmail App Passwords, Outlook, any SMTP provider.
 *  3. Console    — no credentials at all           (fallback, logs to terminal)
 */
import type Bull from 'bull'
import sgMail from '@sendgrid/mail'
import nodemailer from 'nodemailer'
import type { Transporter } from 'nodemailer'
import { emailQueue } from '@/queues'

interface EmailJobData {
  type: string
  to: string
  subject: string
  text?: string
  html?: string
}

type Transport = 'sendgrid' | 'smtp' | 'console'

function resolveTransport(): { transport: Transport; smtpTransporter?: Transporter } {
  const sgKey  = process.env.SENDGRID_API_KEY
  const smtpUser = process.env.SMTP_USER
  const smtpPass = process.env.SMTP_PASS

  if (sgKey) {
    sgMail.setApiKey(sgKey)
    return { transport: 'sendgrid' }
  }

  if (smtpUser && smtpPass) {
    const smtpTransporter = nodemailer.createTransport({
      host:   process.env.SMTP_HOST   ?? 'smtp.gmail.com',
      port:   parseInt(process.env.SMTP_PORT ?? '587', 10),
      secure: process.env.SMTP_SECURE === 'true',   // true = TLS port 465
      auth: { user: smtpUser, pass: smtpPass },
    })
    return { transport: 'smtp', smtpTransporter }
  }

  return { transport: 'console' }
}

export function initEmailWorker(): void {
  const from = process.env.SMTP_FROM
    ?? process.env.SENDGRID_FROM_EMAIL
    ?? process.env.SMTP_USER
    ?? 'noreply@ims-v2.app'

  const { transport, smtpTransporter } = resolveTransport()

  const transportLabels: Record<Transport, string> = {
    sendgrid: 'SendGrid',
    smtp:     `SMTP (${process.env.SMTP_HOST ?? 'smtp.gmail.com'})`,
    console:  'Console (no credentials — set SMTP_USER + SMTP_PASS for real delivery)',
  }
  console.log(`[EmailWorker] Transport: ${transportLabels[transport]}`)

  emailQueue.process(async (job: Bull.Job<EmailJobData>) => {
    const { to, subject, text, html } = job.data

    if (transport === 'sendgrid') {
      await sgMail.send({ to, from, subject, text: text ?? '', html: html ?? text ?? '' })
      console.info(`[EmailWorker] ✉  SendGrid → ${to}`)
      return
    }

    if (transport === 'smtp' && smtpTransporter) {
      await smtpTransporter.sendMail({ from, to, subject, text, html })
      console.info(`[EmailWorker] ✉  SMTP → ${to}`)
      return
    }

    // Console fallback
    console.info(
      [
        '',
        '╔══════════════════════════════════════════════════════════════╗',
        '║  📧  DEV EMAIL  (set SMTP_USER + SMTP_PASS for real send)   ║',
        '╚══════════════════════════════════════════════════════════════╝',
        `  To:      ${to}`,
        `  Subject: ${subject}`,
        '',
        text ?? html ?? '(no body)',
        '──────────────────────────────────────────────────────────────',
        '',
      ].join('\n'),
    )
  })

  emailQueue.on('failed', (job: Bull.Job<EmailJobData>, err: Error) => {
    console.error(`[EmailWorker] Job ${job.id} failed for ${job.data.to}:`, err.message)
  })
}
