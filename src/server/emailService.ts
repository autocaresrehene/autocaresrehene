import nodemailer from 'nodemailer';
import type { Language, QuotationSnapshot } from '../types/booking.ts';

export interface EmailSendResult {
  status: 'sent' | 'queued_no_smtp' | 'failed';
  ownerCopyEmail?: string | null;
  errorMessage?: string;
}

function normalizeLanguage(raw: unknown): Language {
  const code = String(raw ?? 'es').trim().toLowerCase().slice(0, 2);
  if (code === 'en') return 'en';
  if (code === 'fr') return 'fr';
  return 'es';
}

const SUBJECTS: Record<Language, (ref: string) => string> = {
  en: (ref) => `AUTOCARES REHENE — Bus Rental Quotation ${ref}`,
  fr: (ref) => `AUTOCARES REHENE — Devis de Location d'Autocar ${ref}`,
  es: (ref) => `AUTOCARES REHENE — Presupuesto de Alquiler de Autocar ${ref}`,
};

function buildEmailBody(lang: Language, snapshot: QuotationSnapshot, routeLine: string): string {
  const scheduleLines =
    lang === 'fr'
      ? [
          `Aller : ${snapshot.outboundDate} à ${snapshot.outboundTime}`,
          ...(snapshot.returnDate
            ? [`Retour : ${snapshot.returnDate}${snapshot.returnTime ? ` à ${snapshot.returnTime}` : ''}`]
            : []),
        ]
      : lang === 'es'
        ? [
            `Salida: ${snapshot.outboundDate} a las ${snapshot.outboundTime}`,
            ...(snapshot.returnDate
              ? [`Regreso: ${snapshot.returnDate}${snapshot.returnTime ? ` a las ${snapshot.returnTime}` : ''}`]
              : []),
          ]
        : [
            `Outbound: ${snapshot.outboundDate} at ${snapshot.outboundTime}`,
            ...(snapshot.returnDate
              ? [`Return: ${snapshot.returnDate}${snapshot.returnTime ? ` at ${snapshot.returnTime}` : ''}`]
              : []),
          ];

  if (lang === 'fr') {
    return [
      `Bonjour ${snapshot.customer.fullName},`,
      '',
      `Veuillez trouver ci-joint votre devis officiel de location d'autocar (${snapshot.reference}) de AUTOCARES REHENE.`,
      '',
      `Client : ${snapshot.customer.fullName}${snapshot.customer.companyName ? ` (${snapshot.customer.companyName})` : ''}`,
      `Email : ${snapshot.customer.email}`,
      `Téléphone : ${snapshot.customer.phone}`,
      `Itinéraire : ${routeLine}`,
      ...scheduleLines,
      `Passagers : ${snapshot.passengers} | Bagages : ${snapshot.luggageCount}`,
      `Autocar : ${snapshot.vehicleName} (${snapshot.vehicleSeats} places)`,
      `Montant total : EUR ${Number(snapshot.totalAmount).toFixed(2)}`,
      ...(snapshot.comments ? [`Remarques : ${snapshot.comments}`] : []),
      '',
      'Pour confirmer ou discuter de votre réservation, répondez à cet email ou contactez-nous sur WhatsApp : +34 692 38 01 85.',
      '',
      'AUTOCARES REHENE',
    ].join('\n');
  }

  if (lang === 'es') {
    return [
      `Hola ${snapshot.customer.fullName},`,
      '',
      `Adjuntamos su presupuesto oficial de alquiler de autocar (${snapshot.reference}) de AUTOCARES REHENE.`,
      '',
      `Cliente: ${snapshot.customer.fullName}${snapshot.customer.companyName ? ` (${snapshot.customer.companyName})` : ''}`,
      `Email: ${snapshot.customer.email}`,
      `Teléfono: ${snapshot.customer.phone}`,
      `Itinerario: ${routeLine}`,
      ...scheduleLines,
      `Pasajeros: ${snapshot.passengers} | Equipaje: ${snapshot.luggageCount}`,
      `Autocar: ${snapshot.vehicleName} (${snapshot.vehicleSeats} plazas)`,
      `Importe total: EUR ${Number(snapshot.totalAmount).toFixed(2)}`,
      ...(snapshot.comments ? [`Observaciones: ${snapshot.comments}`] : []),
      '',
      'Para confirmar o comentar su reserva, responda a este correo o escríbanos por WhatsApp: +34 692 38 01 85.',
      '',
      'AUTOCARES REHENE',
    ].join('\n');
  }

  return [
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
  ].join('\n');
}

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

  const lang = normalizeLanguage(snapshot.language);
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

    const safeFileRef = sanitizeRefForFilename(snapshot.reference);

    await transporter.sendMail({
      from,
      to: normalizedRecipient,
      cc: ccRecipient,
      replyTo: rawOwnerCopy || undefined,
      subject,
      text: buildEmailBody(lang, snapshot, routeLine),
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
