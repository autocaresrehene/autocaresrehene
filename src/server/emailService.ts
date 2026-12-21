import nodemailer from 'nodemailer';
import type { Language, QuotationSnapshot } from '../types/booking.ts';

export interface EmailSendResult {
  status: 'sent' | 'queued_no_smtp' | 'failed';
  ownerCopyEmail?: string | null;
  errorMessage?: string;
}

const SUBJECTS: Record<Language, (ref: string) => string> = {
  en: (ref) => `AUTOCARES REHENE — Bus Rental Quotation ${ref}`,
  fr: (ref) => `AUTOCARES REHENE — Devis de Location d'Autocar ${ref}`,
  es: (ref) => `AUTOCARES REHENE — Presupuesto de Alquiler de Autocar ${ref}`,
};

function sanitizeRefForFilename(ref: string): string {
  return ref.replace(/[^A-Za-z0-9_-]/g, '') || 'quotation';
}

export async function sendQuotationEmail(
  recipientEmail: string,
  snapshot: QuotationSnapshot,
  pdfBuffer: Buffer,
  options?: { ownerCopyEmail?: string | null }
): Promise<EmailSendResult> {
  const host = process.env['SMTP_HOST']?.trim();
  const user = process.env['SMTP_USER']?.trim();
  const pass = process.env['SMTP_PASS'];
  const port = Number(process.env['SMTP_PORT'] || 587);
  const secure = process.env['SMTP_SECURE'] === 'true';
  const from = process.env['SMTP_FROM']?.trim() || 'AUTOCARES REHENE <info@autocaresrehene.com>';

  const normalizedRecipient = recipientEmail.trim().toLowerCase();
  const rawOwnerCopy = options?.ownerCopyEmail?.trim().toLowerCase() || null;
  const ccRecipient =
    rawOwnerCopy && rawOwnerCopy !== normalizedRecipient ? rawOwnerCopy : undefined;

  const lang: Language =
    snapshot.language === 'fr' || snapshot.language === 'es' ? snapshot.language : 'en';
  const subject = SUBJECTS[lang](snapshot.reference);

  if (!host || !user || !pass) {
    return {
      status: 'queued_no_smtp',
      ownerCopyEmail: rawOwnerCopy,
      errorMessage:
        'SMTP_HOST, SMTP_USER, and SMTP_PASS environment variables are not configured yet.',
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });

    const routeLine =
      snapshot.destination && snapshot.destination.trim()
        ? `${snapshot.departureLocation} -> ${snapshot.destination}`
        : snapshot.departureLocation;

    const scheduleLines = [
      `Outbound: ${snapshot.outboundDate} at ${snapshot.outboundTime}`,
      ...(snapshot.returnDate
        ? [`Return: ${snapshot.returnDate}${snapshot.returnTime ? ` at ${snapshot.returnTime}` : ''}`]
        : []),
    ];

    const safeFileRef = sanitizeRefForFilename(snapshot.reference);

    await transporter.sendMail({
      from,
      to: normalizedRecipient,
      cc: ccRecipient,
      replyTo: rawOwnerCopy || undefined,
      subject,
      text: [
        `Hello ${snapshot.customer.fullName},`,
        '',
        `Please find attached your official bus rental quotation (${snapshot.reference}) from AUTOCARES REHENE.`,
        '',
        `Customer: ${snapshot.customer.fullName}${snapshot.customer.companyName ? ` (${snapshot.customer.companyName})` : ''}`,
        `Customer Email: ${snapshot.customer.email}`,
        `Customer Phone: ${snapshot.customer.phone}`,
        `Route: ${routeLine}`,
        ...scheduleLines,
        `Passengers: ${snapshot.passengers} | Luggage: ${snapshot.luggageCount}`,
        `Coach: ${snapshot.vehicleName} (${snapshot.vehicleSeats} seats)`,
        `Total Quotation: EUR ${Number(snapshot.totalAmount).toFixed(2)}`,
        ...(snapshot.comments ? [`Comments: ${snapshot.comments}`] : []),
        '',
        'To confirm or discuss your booking, reply to this email or contact us on WhatsApp: +34 692 38 01 85.',
        '',
        'AUTOCARES REHENE',
      ].join('\n'),
      attachments: [
        {
          filename: `AUTOCARES-REHENE-Quotation-${safeFileRef}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf',
        },
      ],
    });

    return { status: 'sent', ownerCopyEmail: rawOwnerCopy };
  } catch (err) {
    console.error('SMTP email send failed:', err);
    return {
      status: 'failed',
      ownerCopyEmail: rawOwnerCopy,
      errorMessage: err instanceof Error ? err.message : 'SMTP delivery failed',
    };
  }
}
