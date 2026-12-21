import nodemailer from 'nodemailer';
import type { Language, QuotationSnapshot } from '../types/booking.ts';
import { buildWhatsAppUrl } from '../utils/pricing.ts';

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

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtEur(n: number): string {
  return `€${Number(n || 0).toLocaleString('en-IE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDateDDMMYYYY(dateStr?: string | null): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const [year, month, day] = parts;
    return `${day}-${month}-${year}`;
  }
  return dateStr;
}

function sanitizeRefForFilename(ref: string): string {
  return ref.replace(/[^A-Za-z0-9_-]/g, '') || 'quotation';
}

interface EmailCopy {
  subject: (ref: string) => string;
  filePrefix: string;
  badge: string;
  greeting: (name: string) => string;
  intro: (ref: string) => string;
  customerHeading: string;
  nameLabel: string;
  emailLabel: string;
  phoneLabel: string;
  tripHeading: string;
  routeLabel: string;
  outboundLabel: string;
  returnLabel: string;
  atWord: string;
  coachLabel: string;
  seatsUnit: string;
  passengersLabel: string;
  luggageLabel: string;
  commentsLabel: string;
  deadheadLabel: (km: string) => string;
  wheelchairLabel: (pct: number, count: number) => string;
  extraSuitcaseLabel: (count: number) => string;
  tollsLabel: string;
  subtotalExVatLabel: string;
  vatLabel: (pct: number) => string;
  totalLabel: string;
  vatIncludedNote: string;
  ctaHeading: string;
  ctaButton: string;
  validityNote: string;
  footerContact: string;
}

const EMAIL_COPY: Record<Language, EmailCopy> = {
  es: {
    subject: (ref) => `AUTOCARES REHENE — Presupuesto de Alquiler de Autocar ${ref}`,
    filePrefix: 'AUTOCARES-REHENE-Presupuesto',
    badge: 'PRESUPUESTO OFICIAL',
    greeting: (name) => `Hola ${name},`,
    intro: (ref) =>
      `Adjuntamos su presupuesto oficial de alquiler de autocar (<strong>${escapeHtml(ref)}</strong>) de AUTOCARES REHENE en formato PDF.`,
    customerHeading: 'Datos del cliente',
    nameLabel: 'Cliente',
    emailLabel: 'Correo electrónico',
    phoneLabel: 'Teléfono',
    tripHeading: 'Detalles del viaje',
    routeLabel: 'Itinerario',
    outboundLabel: 'Salida',
    returnLabel: 'Regreso',
    atWord: 'a las',
    coachLabel: 'Autocar',
    seatsUnit: 'plazas',
    passengersLabel: 'Pasajeros',
    luggageLabel: 'Equipaje',
    commentsLabel: 'Observaciones',
    deadheadLabel: (km) => `Desplazamiento desde parking (${km} km)`,
    wheelchairLabel: (pct, count) => `Recargo silla de ruedas (+${pct}% fijo · ${count} usuario(s))`,
    extraSuitcaseLabel: (count) => `Maletas extra (${count})`,
    tollsLabel: 'Peajes y aparcamiento',
    subtotalExVatLabel: 'Subtotal (sin IVA)',
    vatLabel: (pct) => `IVA (${pct}%)`,
    totalLabel: 'Importe total',
    vatIncludedNote: 'IVA incluido · Sujeto a disponibilidad de flota',
    ctaHeading: '¿Desea confirmar o ajustar su reserva? Responda a este correo o contáctenos por WhatsApp:',
    ctaButton: 'Contactar por WhatsApp',
    validityNote: 'Validez del presupuesto: 14 días desde la fecha de emisión.',
    footerContact: 'AUTOCARES REHENE · WhatsApp / Tel: +34 692 38 01 85 · info@autocaresrehene.com',
  },
  en: {
    subject: (ref) => `AUTOCARES REHENE — Bus Rental Quotation ${ref}`,
    filePrefix: 'AUTOCARES-REHENE-Quotation',
    badge: 'OFFICIAL QUOTATION',
    greeting: (name) => `Hello ${name},`,
    intro: (ref) =>
      `Please find attached your official bus rental quotation (<strong>${escapeHtml(ref)}</strong>) from AUTOCARES REHENE in PDF format.`,
    customerHeading: 'Customer details',
    nameLabel: 'Customer',
    emailLabel: 'Email',
    phoneLabel: 'Phone',
    tripHeading: 'Journey details',
    routeLabel: 'Route',
    outboundLabel: 'Outbound',
    returnLabel: 'Return',
    atWord: 'at',
    coachLabel: 'Coach',
    seatsUnit: 'seats',
    passengersLabel: 'Passengers',
    luggageLabel: 'Luggage',
    commentsLabel: 'Notes',
    deadheadLabel: (km) => `Positioning from parking (${km} km)`,
    wheelchairLabel: (pct, count) => `Wheelchair access (+${pct}% flat · ${count} user(s))`,
    extraSuitcaseLabel: (count) => `Extra suitcases (${count})`,
    tollsLabel: 'Tolls & parking',
    subtotalExVatLabel: 'Subtotal (excl. VAT)',
    vatLabel: (pct) => `VAT (${pct}%)`,
    totalLabel: 'Total amount',
    vatIncludedNote: 'VAT included · Subject to fleet availability',
    ctaHeading: 'To confirm or adjust your booking, reply to this email or message us on WhatsApp:',
    ctaButton: 'Chat on WhatsApp',
    validityNote: 'Quotation validity: 14 days from issue date.',
    footerContact: 'AUTOCARES REHENE · WhatsApp / Tel: +34 692 38 01 85 · info@autocaresrehene.com',
  },
  fr: {
    subject: (ref) => `AUTOCARES REHENE — Devis de Location d'Autocar ${ref}`,
    filePrefix: 'AUTOCARES-REHENE-Devis',
    badge: 'DEVIS OFFICIEL',
    greeting: (name) => `Bonjour ${name},`,
    intro: (ref) =>
      `Veuillez trouver ci-joint votre devis officiel de location d'autocar (<strong>${escapeHtml(ref)}</strong>) de AUTOCARES REHENE au format PDF.`,
    customerHeading: 'Coordonnées client',
    nameLabel: 'Client',
    emailLabel: 'Email',
    phoneLabel: 'Téléphone',
    tripHeading: 'Détails du trajet',
    routeLabel: 'Itinéraire',
    outboundLabel: 'Aller',
    returnLabel: 'Retour',
    atWord: 'à',
    coachLabel: 'Autocar',
    seatsUnit: 'places',
    passengersLabel: 'Passagers',
    luggageLabel: 'Bagages',
    commentsLabel: 'Remarques',
    deadheadLabel: (km) => `Mise en place depuis le parking (${km} km)`,
    wheelchairLabel: (pct, count) => `Supplément fauteuil roulant (+${pct}% forfait · ${count} pers.)`,
    extraSuitcaseLabel: (count) => `Bagages supplémentaires (${count})`,
    tollsLabel: 'Péages et stationnement',
    subtotalExVatLabel: 'Sous-total (HT)',
    vatLabel: (pct) => `TVA (${pct}%)`,
    totalLabel: 'Montant total',
    vatIncludedNote: 'TVA incluse · Sous réserve de disponibilité',
    ctaHeading: 'Pour confirmer ou modifier votre réservation, répondez à cet email ou contactez-nous sur WhatsApp :',
    ctaButton: 'Contacter sur WhatsApp',
    validityNote: 'Validité du devis : 14 jours à compter de la date d’émission.',
    footerContact: 'AUTOCARES REHENE · WhatsApp / Tél : +34 692 38 01 85 · info@autocaresrehene.com',
  },
};

function buildEmailText(lang: Language, snapshot: QuotationSnapshot, routeLine: string): string {
  const C = EMAIL_COPY[lang];
  const scheduleLines = [
    `${C.outboundLabel}: ${formatDateDDMMYYYY(snapshot.outboundDate)} ${C.atWord} ${snapshot.outboundTime}`,
    ...(snapshot.returnDate
      ? [`${C.returnLabel}: ${formatDateDDMMYYYY(snapshot.returnDate)}${snapshot.returnTime ? ` ${C.atWord} ${snapshot.returnTime}` : ''}`]
      : []),
  ];

  const introPlain =
    lang === 'fr'
      ? `Veuillez trouver ci-joint votre devis officiel de location d'autocar (${snapshot.reference}) de AUTOCARES REHENE.`
      : lang === 'en'
        ? `Please find attached your official bus rental quotation (${snapshot.reference}) from AUTOCARES REHENE.`
        : `Adjuntamos su presupuesto oficial de alquiler de autocar (${snapshot.reference}) de AUTOCARES REHENE.`;

  return [
    C.greeting(snapshot.customer.fullName),
    '',
    introPlain,
    '',
    `${C.nameLabel}: ${snapshot.customer.fullName}${snapshot.customer.companyName ? ` (${snapshot.customer.companyName})` : ''}`,
    `${C.emailLabel}: ${snapshot.customer.email}`,
    `${C.phoneLabel}: ${snapshot.customer.phone}`,
    `${C.routeLabel}: ${routeLine}`,
    ...scheduleLines,
    `${C.passengersLabel}: ${snapshot.passengers} | ${C.luggageLabel}: ${snapshot.luggageCount}`,
    `${C.coachLabel}: ${snapshot.vehicleName} (${snapshot.vehicleSeats} ${C.seatsUnit})`,
    ...(Number(snapshot.deadheadKm || 0) > 0 && Number(snapshot.deadheadCharge || 0) > 0
      ? [`${C.deadheadLabel(Number(snapshot.deadheadKm).toFixed(1))}: ${fmtEur(snapshot.deadheadCharge)}`]
      : []),
    ...(Number(snapshot.wheelchairCount || 0) > 0 && Number(snapshot.wheelchairSurcharge || 0) > 0
      ? [`${C.wheelchairLabel(Number(snapshot.wheelchairSurchargePercent ?? 30), Number(snapshot.wheelchairCount))}: ${fmtEur(snapshot.wheelchairSurcharge)}`]
      : []),
    ...(Number(snapshot.extraSuitcaseCount || 0) > 0 && Number(snapshot.extraSuitcaseCharge || 0) > 0
      ? [`${C.extraSuitcaseLabel(Number(snapshot.extraSuitcaseCount))}: ${fmtEur(snapshot.extraSuitcaseCharge)}`]
      : []),
    ...(Number(snapshot.tollsAndParking || 0) > 0
      ? [`${C.tollsLabel}: ${fmtEur(snapshot.tollsAndParking)}`]
      : []),
    ...(Number(snapshot.vatPercent || 0) > 0
      ? [
          `${C.subtotalExVatLabel}: ${fmtEur(snapshot.subtotalExVat)}`,
          `${C.vatLabel(Number(snapshot.vatPercent))}: ${fmtEur(snapshot.vatAmount)}`,
        ]
      : []),
    `${C.totalLabel}: ${fmtEur(snapshot.totalAmount)}`,
    ...(snapshot.comments ? [`${C.commentsLabel}: ${snapshot.comments}`] : []),
    '',
    C.validityNote,
    C.ctaHeading,
    '+34 692 38 01 85',
    '',
    'AUTOCARES REHENE',
  ].join('\n');
}

export function buildQuotationEmailHtml(
  lang: Language,
  snapshot: QuotationSnapshot,
  routeLine: string
): string {
  const C = EMAIL_COPY[lang];
  const fontStack = `'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif`;
  const waUrl = buildWhatsAppUrl({
    reference: snapshot.reference,
    departure: snapshot.departureLocation,
    destination: snapshot.destination,
    date: snapshot.outboundDate,
    passengers: snapshot.passengers,
    language: lang,
  });

  const detailRow = (label: string, value: string) => `
    <tr>
      <td style="padding:7px 0;font-family:${fontStack};font-size:13px;color:#6B7280;vertical-align:top;width:38%;">${escapeHtml(label)}</td>
      <td style="padding:7px 0;font-family:${fontStack};font-size:13px;font-weight:500;color:#111827;vertical-align:top;text-align:right;">${value}</td>
    </tr>
  `;

  const extraLines: string[] = [];
  if (Number(snapshot.deadheadKm || 0) > 0 && Number(snapshot.deadheadCharge || 0) > 0) {
    extraLines.push(
      detailRow(
        C.deadheadLabel(Number(snapshot.deadheadKm).toFixed(1)),
        escapeHtml(fmtEur(snapshot.deadheadCharge))
      )
    );
  }
  if (Number(snapshot.wheelchairCount || 0) > 0 && Number(snapshot.wheelchairSurcharge || 0) > 0) {
    extraLines.push(
      detailRow(
        C.wheelchairLabel(Number(snapshot.wheelchairSurchargePercent ?? 30), Number(snapshot.wheelchairCount)),
        escapeHtml(fmtEur(snapshot.wheelchairSurcharge))
      )
    );
  }
  if (Number(snapshot.extraSuitcaseCount || 0) > 0 && Number(snapshot.extraSuitcaseCharge || 0) > 0) {
    extraLines.push(
      detailRow(
        C.extraSuitcaseLabel(Number(snapshot.extraSuitcaseCount)),
        escapeHtml(fmtEur(snapshot.extraSuitcaseCharge))
      )
    );
  }
  if (Number(snapshot.tollsAndParking || 0) > 0) {
    extraLines.push(detailRow(C.tollsLabel, escapeHtml(fmtEur(snapshot.tollsAndParking))));
  }
  if (Number(snapshot.vatPercent || 0) > 0) {
    extraLines.push(detailRow(C.subtotalExVatLabel, escapeHtml(fmtEur(snapshot.subtotalExVat))));
    extraLines.push(detailRow(C.vatLabel(Number(snapshot.vatPercent)), escapeHtml(fmtEur(snapshot.vatAmount))));
  }

  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(C.subject(snapshot.reference))}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap');
    body, table, td, p, a, span, h1, h2, h3 {
      font-family: ${fontStack} !important;
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#F4F5F7;font-family:${fontStack};color:#111827;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F4F5F7;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background-color:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E5E7EB;font-family:${fontStack};">
          <tr>
            <td style="height:5px;background-color:#FF5C00;font-size:0;line-height:0;">&nbsp;</td>
          </tr>
          <tr>
            <td style="background-color:#0D0D0F;padding:26px 28px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="font-family:${fontStack};font-size:20px;font-weight:800;letter-spacing:0.5px;color:#FFFFFF;">
                    AUTOCARES <span style="color:#FF5C00;">REHENE</span>
                  </td>
                  <td align="right" style="font-family:${fontStack};font-size:11px;font-weight:700;letter-spacing:1px;color:#FF8A47;">
                    ${escapeHtml(C.badge)}
                  </td>
                </tr>
                <tr>
                  <td colspan="2" style="padding-top:8px;font-family:${fontStack};font-size:13px;font-weight:600;color:#D1D5DB;">
                    ${escapeHtml(snapshot.reference)}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:28px 28px 12px 28px;font-family:${fontStack};">
              <p style="margin:0 0 12px 0;font-family:${fontStack};font-size:16px;font-weight:700;color:#0D0D0F;">
                ${escapeHtml(C.greeting(snapshot.customer.fullName))}
              </p>
              <p style="margin:0 0 22px 0;font-family:${fontStack};font-size:14px;line-height:1.6;color:#374151;">
                ${C.intro(snapshot.reference)}
              </p>

              <!-- Customer Box -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F8F9FB;border:1px solid #E5E7EB;border-radius:12px;margin-bottom:16px;">
                <tr>
                  <td style="padding:16px 18px;">
                    <p style="margin:0 0 8px 0;font-family:${fontStack};font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.8px;color:#FF5C00;">
                      ${escapeHtml(C.customerHeading)}
                    </p>
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                      ${detailRow(C.nameLabel, escapeHtml(snapshot.customer.fullName) + (snapshot.customer.companyName ? ` (${escapeHtml(snapshot.customer.companyName)})` : ''))}
                      ${detailRow(C.emailLabel, escapeHtml(snapshot.customer.email))}
                      ${detailRow(C.phoneLabel, escapeHtml(snapshot.customer.phone))}
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Trip Box -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F8F9FB;border:1px solid #E5E7EB;border-radius:12px;margin-bottom:18px;">
                <tr>
                  <td style="padding:16px 18px;">
                    <p style="margin:0 0 8px 0;font-family:${fontStack};font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.8px;color:#FF5C00;">
                      ${escapeHtml(C.tripHeading)}
                    </p>
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                      ${detailRow(C.routeLabel, escapeHtml(routeLine))}
                      ${detailRow(C.outboundLabel, escapeHtml(`${formatDateDDMMYYYY(snapshot.outboundDate)} ${C.atWord} ${snapshot.outboundTime}`))}
                      ${snapshot.returnDate ? detailRow(C.returnLabel, escapeHtml(`${formatDateDDMMYYYY(snapshot.returnDate)}${snapshot.returnTime ? ` ${C.atWord} ${snapshot.returnTime}` : ''}`)) : ''}
                      ${detailRow(C.coachLabel, escapeHtml(`${snapshot.vehicleName} (${snapshot.vehicleSeats} ${C.seatsUnit})`))}
                      ${detailRow(`${C.passengersLabel} / ${C.luggageLabel}`, escapeHtml(`${snapshot.passengers} / ${snapshot.luggageCount}`))}
                      ${snapshot.comments ? detailRow(C.commentsLabel, escapeHtml(snapshot.comments)) : ''}
                      ${extraLines.join('')}
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Total Highlight Bar -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#0D0D0F;border-radius:12px;margin-bottom:22px;">
                <tr>
                  <td style="padding:16px 20px;font-family:${fontStack};">
                    <div style="font-size:12px;font-weight:600;color:#FFFFFF;text-transform:uppercase;letter-spacing:0.5px;">
                      ${escapeHtml(C.totalLabel)}
                    </div>
                    <div style="font-size:11px;color:#9CA3AF;margin-top:2px;">
                      ${escapeHtml(C.vatIncludedNote)}
                    </div>
                  </td>
                  <td align="right" style="padding:16px 20px;font-family:${fontStack};font-size:22px;font-weight:800;color:#FF6B1A;white-space:nowrap;">
                    ${escapeHtml(fmtEur(snapshot.totalAmount))}
                  </td>
                </tr>
              </table>

              <!-- CTA -->
              <p style="margin:0 0 14px 0;font-family:${fontStack};font-size:13px;line-height:1.55;color:#4B5563;text-align:center;">
                ${escapeHtml(C.ctaHeading)}
              </p>
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:0 auto 18px auto;">
                <tr>
                  <td align="center" style="border-radius:10px;background-color:#25D366;">
                    <a href="${escapeHtml(waUrl)}" target="_blank" style="display:inline-block;padding:12px 24px;font-family:${fontStack};font-size:14px;font-weight:700;color:#FFFFFF;text-decoration:none;border-radius:10px;">
                      ${escapeHtml(C.ctaButton)}
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 10px 0;font-family:${fontStack};font-size:11px;color:#6B7280;text-align:center;">
                ${escapeHtml(C.validityNote)}
              </p>
            </td>
          </tr>

          <tr>
            <td style="padding:16px 24px;background-color:#F8F9FB;border-top:1px solid #E5E7EB;text-align:center;font-family:${fontStack};font-size:11px;font-weight:500;color:#4B5563;">
              ${escapeHtml(C.footerContact)}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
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
  const copy = EMAIL_COPY[lang];
  const subject = copy.subject(snapshot.reference);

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
      text: buildEmailText(lang, snapshot, routeLine),
      html: buildQuotationEmailHtml(lang, snapshot, routeLine),
      attachments: [
        {
          filename: `${copy.filePrefix}-${safeFileRef}.pdf`,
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
