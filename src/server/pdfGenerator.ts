import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import PDFDocument from 'pdfkit';
import type { Language, PaymentSummaryForPdf, QuotationSnapshot } from '../types/booking.ts';

const __moduleDir = path.dirname(fileURLToPath(import.meta.url));

function resolveAssetDir(subPath: string): string | null {
  const candidates = [
    path.resolve(process.cwd(), subPath),
    path.resolve(__moduleDir, '../../', subPath),
    path.resolve(__moduleDir, subPath),
    path.resolve(__moduleDir, '..', subPath),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(dir)) return dir;
  }
  return null;
}

function normalizeLanguage(raw: unknown): Language {
  const code = String(raw ?? 'es').trim().toLowerCase().slice(0, 2);
  if (code === 'en') return 'en';
  if (code === 'fr') return 'fr';
  return 'es';
}

interface PdfLabelSet {
  metaTitle: (ref: string) => string;
  metaSubject: (ref: string) => string;
  proposalTitle: string;
  reference: string;
  date: string;
  validFor: string;
  customerSection: string;
  journeySection: string;
  tripType: string;
  departure: string;
  destination: string;
  stops: string;
  outboundDate: string;
  returnDate: string;
  totalDistanceLabel: string;
  vehicle: string;
  seatsUnit: string;
  passengers: string;
  luggage: string;
  comments: string;
  pricingSection: string;
  description: string;
  quantity: string;
  unitPrice: string;
  amount: string;
  oneWayTransport: string;
  returnTransport: string;
  mixedTimeComponent: string;
  mixedDistComponent: string;
  deadheadLine: string;
  downtimeCharge: string;
  valenciaHalfDay: string;
  valenciaFullDay: string;
  wheelchairLine: (pct: number) => string;
  extraSuitcaseLine: (unit: string) => string;
  tollsLine: string;
  subtotalExVatLine: string;
  vatLine: (pct: number) => string;
  totalAmountInclVat: string;
  totalAmountExVat: string;
  tripTypeNames: Record<string, string>;
  footerNoteInclVat: string;
  footerNoteExVat: string;
  contactLine: string;
  idleDaysSuffix: string;
  kmUnit: string;
  hoursUnit: string;
  perDaySuffix: string;
  fixedUnit: string;
  flatLabel: (pct: number) => string;
  usersSuffix: string;
  piecesSuffix: string;
  cancellationTitle: string;
  cancellationBullets: string[];
  privacyTitle: string;
  privacyParagraphs: string[];
}

const PDF_LABELS: Record<Language, PdfLabelSet> = {
  en: {
    metaTitle: (ref) => `AUTOCARES REHENE Quotation ${ref}`,
    metaSubject: (ref) => `Bus Rental Commercial Quotation ${ref}`,
    proposalTitle: 'COMMERCIAL QUOTATION',
    reference: 'Quotation Reference',
    date: 'Issue Date',
    validFor: 'Validity: 14 days from issue date',
    customerSection: 'CUSTOMER DETAILS',
    journeySection: 'JOURNEY & COACH SPECIFICATION',
    tripType: 'Service Type',
    departure: 'Departure Location',
    destination: 'Destination',
    stops: 'Intermediate Stops',
    outboundDate: 'Outbound Date & Time',
    returnDate: 'Return Date & Time',
    totalDistanceLabel: 'Estimated Distance',
    vehicle: 'Selected Coach',
    seatsUnit: 'seats',
    passengers: 'Passengers',
    luggage: 'Luggage',
    comments: 'Additional Notes',
    pricingSection: 'QUOTATION BREAKDOWN (EUR)',
    description: 'Description',
    quantity: 'Detail / Qty',
    unitPrice: 'Rate',
    amount: 'Amount (EUR)',
    oneWayTransport: 'Base Coach Transportation (One-Way)',
    returnTransport: 'Base Coach Transportation (Outbound + Return)',
    mixedTimeComponent: 'Mixed Rate — Time Component',
    mixedDistComponent: 'Mixed Rate — Distance Component',
    deadheadLine: 'Positioning from Parking / Depot',
    downtimeCharge: 'Bus Downtime / Vehicle Idle Charge',
    valenciaHalfDay: 'Valencia City Tour — Half-Day Package',
    valenciaFullDay: 'Valencia City Tour — Full-Day Package',
    wheelchairLine: (pct) => `Wheelchair Access Surcharge (+${pct}% flat)`,
    extraSuitcaseLine: (unit) => `Extra Suitcase (${unit} each)`,
    tollsLine: 'Tolls & Parking',
    subtotalExVatLine: 'Subtotal (Excl. VAT)',
    vatLine: (pct) => `VAT (${pct}%)`,
    totalAmountInclVat: 'TOTAL QUOTATION AMOUNT (VAT / IVA Included)',
    totalAmountExVat: 'TOTAL QUOTATION AMOUNT (VAT / IVA Included)',
    tripTypeNames: {
      one_way: 'One-Way Private Coach Transfer',
      return: 'Return Private Coach Charter',
      valencia_tour: 'Valencia City Tour',
    },
    footerNoteInclVat:
      'All prices are expressed in Euros (EUR) and include private coach hire with a professional licensed driver (VAT included). Confirmation is subject to fleet availability at booking confirmation.',
    footerNoteExVat:
      'All prices are expressed in Euros (EUR) and include private coach hire with a professional licensed driver (VAT included). Confirmation is subject to fleet availability at booking confirmation.',
    contactLine:
      'AUTOCARES REHENE  |  WhatsApp: +34 692 38 01 85  |  Tel: +34 692 38 01 85  |  info@autocaresrehene.com',
    idleDaysSuffix: 'idle day(s)',
    kmUnit: 'km',
    hoursUnit: 'hours',
    perDaySuffix: '/day',
    fixedUnit: 'Fixed package',
    flatLabel: (pct) => `${pct}% flat`,
    usersSuffix: 'user(s)',
    piecesSuffix: 'pc(s)',
    cancellationTitle: 'CANCELLATION CONDITIONS',
    cancellationBullets: [
      '• Cancellation free of charge if notified in writing 72 hours or more in advance of the scheduled departure date and time.',
      '• With less than 72 hours notice, or in case of client no-show, 100% of the service amount will be invoiced.',
      '• Changes to date, time, or itinerary are subject to availability and may result in a revised quotation.',
      '• If Autocares Rehene is unable to provide the service due to force majeure, an alternative service or a full refund of amounts paid will be offered.',
    ],
    privacyTitle: 'DATA PROTECTION (GDPR)',
    privacyParagraphs: [
      'In accordance with Regulation (EU) 2016/679 (GDPR) and Organic Law 3/2018 (LOPDGDD), the client is informed that personal data will be processed by AUTOCARES REHENE (info@autocaresrehene.com) as data controller for managing this quotation, booking, transport service, and billing.',
      'The legal basis is pre-contractual measures and contract execution (Art. 6.1.b GDPR) and legal obligations. Data is retained for the commercial relationship and statutory periods, and is not disclosed to third parties except for service execution or legal requirements.',
    ],
  },
  fr: {
    metaTitle: (ref) => `Devis AUTOCARES REHENE ${ref}`,
    metaSubject: (ref) => `Devis Commercial Location Autocar ${ref}`,
    proposalTitle: 'DEVIS COMMERCIAL',
    reference: 'Référence du Devis',
    date: 'Date d’émission',
    validFor: 'Validité : 14 jours à compter de l’émission',
    customerSection: 'COORDONNÉES CLIENT',
    journeySection: 'ITINÉRAIRE & AUTOCAR SÉLECTIONNÉ',
    tripType: 'Type de Service',
    departure: 'Lieu de départ',
    destination: 'Destination',
    stops: 'Arrêts intermédiaires',
    outboundDate: 'Date et heure aller',
    returnDate: 'Date et heure retour',
    totalDistanceLabel: 'Distance estimée',
    vehicle: 'Autocar sélectionné',
    seatsUnit: 'places',
    passengers: 'Passagers',
    luggage: 'Bagages',
    comments: 'Remarques',
    pricingSection: 'DÉTAIL TARIFAIRE (EUR)',
    description: 'Prestation',
    quantity: 'Détail / Qté',
    unitPrice: 'Tarif',
    amount: 'Montant (EUR)',
    oneWayTransport: 'Transport en Autocar Privé (Aller Simple)',
    returnTransport: 'Transport en Autocar Privé (Aller + Retour)',
    mixedTimeComponent: 'Tarif Mixte — Part Horaire',
    mixedDistComponent: 'Tarif Mixte — Part Kilométrique',
    deadheadLine: 'Mise en place depuis le Parking',
    downtimeCharge: 'Frais d’Immobilisation du Véhicule',
    valenciaHalfDay: 'Visite de Valence — Forfait Demi-Journée',
    valenciaFullDay: 'Visite de Valence — Forfait Journée Complète',
    wheelchairLine: (pct) => `Supplément Fauteuil Roulant (+${pct}% forfait)`,
    extraSuitcaseLine: (unit) => `Bagages Supplémentaires (${unit}/u.)`,
    tollsLine: 'Péages et Stationnement',
    subtotalExVatLine: 'Sous-total (HT)',
    vatLine: (pct) => `TVA (${pct}%)`,
    totalAmountInclVat: 'MONTANT TOTAL DU DEVIS (IVA incluido)',
    totalAmountExVat: 'MONTANT TOTAL DU DEVIS (IVA incluido)',
    tripTypeNames: {
      one_way: 'Transfert Privé Aller Simple',
      return: 'Location d’Autocar Aller-Retour',
      valencia_tour: 'Visite de Valence',
    },
    footerNoteInclVat:
      'Tous les tarifs sont exprimés en Euros (EUR) et incluent l’autocar privé avec chauffeur professionnel (IVA incluido). Confirmation sous réserve de disponibilité lors de la validation.',
    footerNoteExVat:
      'Tous les tarifs sont exprimés en Euros (EUR) et incluent l’autocar privé avec chauffeur professionnel (IVA incluido). Confirmation sous réserve de disponibilité lors de la validation.',
    contactLine:
      'AUTOCARES REHENE  |  WhatsApp : +34 692 38 01 85  |  Tél : +34 692 38 01 85  |  info@autocaresrehene.com',
    idleDaysSuffix: 'jour(s) immo.',
    kmUnit: 'km',
    hoursUnit: 'heures',
    perDaySuffix: '/jour',
    fixedUnit: 'Forfait fixe',
    flatLabel: (pct) => `${pct}% forfait`,
    usersSuffix: 'pers.',
    piecesSuffix: 'u.',
    cancellationTitle: 'CONDITIONS D’ANNULATION',
    cancellationBullets: [
      '• Annulation sans frais si notifiée par écrit 72 heures ou plus avant la date et l’heure de départ.',
      '• Avec moins de 72 heures de préavis, ou en cas de non-présentation, 100 % du montant sera facturé.',
      '• Les modifications de date, d’horaire ou d’itinéraire sont sujettes à disponibilité et nouveau devis.',
      '• Si Autocares Rehene ne peut exécuter le service par force majeure, un service alternatif ou un remboursement intégral sera offert.',
    ],
    privacyTitle: 'PROTECTION DES DONNÉES (RGPD)',
    privacyParagraphs: [
      'Conformément au RGPD, vos données personnelles sont traitées par AUTOCARES REHENE (info@autocaresrehene.com) pour la gestion de ce devis, de la réservation et de la facturation du transport.',
      'La base légale est l’exécution du contrat et les obligations légales. Les données sont conservées pendant la durée de la relation commerciale.',
    ],
  },
  es: {
    metaTitle: (ref) => `Presupuesto AUTOCARES REHENE ${ref}`,
    metaSubject: (ref) => `Presupuesto Comercial Alquiler Autocar ${ref}`,
    proposalTitle: 'PRESUPUESTO COMERCIAL',
    reference: 'Referencia',
    date: 'Fecha de emisión',
    validFor: 'Validez: 14 días desde la fecha de emisión',
    customerSection: 'DATOS DEL CLIENTE',
    journeySection: 'ITINERARIO Y AUTOCAR SELECCIONADO',
    tripType: 'Tipo de Servicio',
    departure: 'Lugar de salida',
    destination: 'Destino',
    stops: 'Paradas intermedias',
    outboundDate: 'Fecha y hora de salida',
    returnDate: 'Fecha y hora de regreso',
    totalDistanceLabel: 'Distancia estimada',
    vehicle: 'Autocar seleccionado',
    seatsUnit: 'plazas',
    passengers: 'Pasajeros',
    luggage: 'Equipaje',
    comments: 'Observaciones',
    pricingSection: 'DESGLOSE ECONÓMICO (EUR)',
    description: 'Concepto',
    quantity: 'Detalle / Cant.',
    unitPrice: 'Tarifa',
    amount: 'Importe (EUR)',
    oneWayTransport: 'Transporte Privado en Autocar (Solo Ida)',
    returnTransport: 'Transporte Privado en Autocar (Ida + Vuelta)',
    mixedTimeComponent: 'Tarifa Mixta — Componente Hora',
    mixedDistComponent: 'Tarifa Mixta — Componente Distancia',
    deadheadLine: 'Desplazamiento desde Parking',
    downtimeCharge: 'Cargo por Inactividad / Estancia del Bus',
    valenciaHalfDay: 'Tour por Valencia — Paquete Medio Día',
    valenciaFullDay: 'Tour por Valencia — Paquete Día Completo',
    wheelchairLine: (pct) => `Recargo Silla de Ruedas (+${pct}% fijo)`,
    extraSuitcaseLine: (unit) => `Maletas Extra (${unit}/u.)`,
    tollsLine: 'Peajes y Aparcamiento',
    subtotalExVatLine: 'Subtotal (sin IVA)',
    vatLine: (pct) => `IVA (${pct}%)`,
    totalAmountInclVat: 'IMPORTE TOTAL DEL PRESUPUESTO (IVA incluido)',
    totalAmountExVat: 'IMPORTE TOTAL DEL PRESUPUESTO (IVA incluido)',
    tripTypeNames: {
      one_way: 'Traslado Privado Solo Ida',
      return: 'Servicio Privado Ida y Vuelta',
      valencia_tour: 'Tour por Valencia',
    },
    footerNoteInclVat:
      'Todos los importes están expresados en Euros (EUR) e incluyen autocar privado con conductor profesional (IVA incluido). Confirmación sujeta a disponibilidad de flota.',
    footerNoteExVat:
      'Todos los importes están expresados en Euros (EUR) e incluyen autocar privado con conductor profesional (IVA incluido). Confirmación sujeta a disponibilidad de flota.',
    contactLine:
      'AUTOCARES REHENE  |  WhatsApp: +34 692 38 01 85  |  Tel: +34 692 38 01 85  |  info@autocaresrehene.com',
    idleDaysSuffix: 'día(s) de estancia',
    kmUnit: 'km',
    hoursUnit: 'horas',
    perDaySuffix: '/día',
    fixedUnit: 'Tarifa fija',
    flatLabel: (pct) => `${pct}% fijo`,
    usersSuffix: 'usuario(s)',
    piecesSuffix: 'ud(s).',
    cancellationTitle: 'CONDICIONES DE CANCELACIÓN',
    cancellationBullets: [
      '• Cancelación sin coste si se comunica por escrito con 72 horas o más de antelación a la fecha y hora de salida.',
      '• Con menos de 72 horas de antelación, o en caso de no presentación del cliente, se facturará el 100 % del importe.',
      '• Los cambios de fecha, horario o itinerario quedan sujetos a disponibilidad y nuevo presupuesto.',
      '• Si Autocares Rehene no pudiera prestar el servicio por fuerza mayor, ofrecerá alternativa o reembolso íntegro.',
    ],
    privacyTitle: 'PROTECCIÓN DE DATOS',
    privacyParagraphs: [
      'De conformidad con el RGPD y LOPDGDD, sus datos personales serán tratados por AUTOCARES REHENE (info@autocaresrehene.com) para gestionar este presupuesto, la reserva y la facturación.',
      'La base legal es la ejecución del contrato y obligaciones legales. Los datos se conservan durante la relación comercial y plazos legales.',
    ],
  },
};

function fmtEur(n: number): string {
  return `€${Number(n).toLocaleString('en-IE', {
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

export async function generateQuotationPdfBuffer(
  snapshot: QuotationSnapshot,
  payment?: PaymentSummaryForPdf | null
): Promise<Buffer> {
  const lang = normalizeLanguage(snapshot.language);
  const L = PDF_LABELS[lang];
  const hasVatBreakdown = Number(snapshot.vatPercent || 0) > 0;

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: 28, left: 32, right: 32, bottom: 16 },
      info: {
        Title: L.metaTitle(snapshot.reference),
        Author: 'AUTOCARES REHENE',
        Subject: L.metaSubject(snapshot.reference),
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const fontsDir = resolveAssetDir('public/assets/fonts') || path.resolve(process.cwd(), 'public/assets/fonts');
    const poppinsRegularPath = path.join(fontsDir, 'Poppins-Regular.ttf');
    const poppinsMediumPath = path.join(fontsDir, 'Poppins-Medium.ttf');
    const poppinsSemiBoldPath = path.join(fontsDir, 'Poppins-SemiBold.ttf');
    const poppinsBoldPath = path.join(fontsDir, 'Poppins-Bold.ttf');

    const hasPoppins =
      fs.existsSync(poppinsRegularPath) &&
      fs.existsSync(poppinsSemiBoldPath) &&
      fs.existsSync(poppinsBoldPath);

    if (hasPoppins) {
      doc.registerFont('Poppins', poppinsRegularPath);
      doc.registerFont(
        'Poppins-Medium',
        fs.existsSync(poppinsMediumPath) ? poppinsMediumPath : poppinsRegularPath
      );
      doc.registerFont('Poppins-SemiBold', poppinsSemiBoldPath);
      doc.registerFont('Poppins-Bold', poppinsBoldPath);
    }

    const fontRegular = hasPoppins ? 'Poppins' : 'Helvetica';
    const fontMedium = hasPoppins ? 'Poppins-Medium' : 'Helvetica';
    const fontSemiBold = hasPoppins ? 'Poppins-SemiBold' : 'Helvetica-Bold';
    const fontBold = hasPoppins ? 'Poppins-Bold' : 'Helvetica-Bold';

    const pageWidth = doc.page.width;
    const contentWidth = pageWidth - 64;
    const orange = '#FF5C00';
    const black = '#0D0D0F';
    const charcoal = '#4B5563';
    const border = '#E5E7EB';
    const lightBg = '#F8F9FB';

    // Top orange brand bar
    doc.rect(0, 0, pageWidth, 5).fill(orange);

    // Header: Official Logo + Quotation Meta
    const logoPath = resolveAssetDir('public/assets/aistudio/autocares_rehene_png_1483a4bb.png');
    if (logoPath) {
      doc.image(logoPath, 32, 22, { width: 160 });
    } else {
      doc.font(fontBold).fontSize(17).fillColor(black).text('AUTOCARES REHENE', 32, 26);
    }

    doc
      .font(fontBold)
      .fontSize(13)
      .fillColor(black)
      .text(L.proposalTitle, 32, 20, { width: contentWidth, align: 'right' });

    doc
      .font(fontSemiBold)
      .fontSize(9.5)
      .fillColor(orange)
      .text(`${L.reference}: ${snapshot.reference}`, 32, 38, {
        width: contentWidth,
        align: 'right',
      });

    doc
      .font(fontRegular)
      .fontSize(8)
      .fillColor(charcoal)
      .text(`${L.date}: ${formatDateDDMMYYYY(snapshot.quotationDate)}`, 32, 52, {
        width: contentWidth,
        align: 'right',
      })
      .text(L.validFor, 32, 64, { width: contentWidth, align: 'right' });

    // Divider
    doc.moveTo(32, 82).lineTo(pageWidth - 32, 82).lineWidth(1).strokeColor(border).stroke();

    // Two-column info cards: Customer Details & Vehicle Summary
    let y = 92;
    const colGap = 16;
    const colW = (contentWidth - colGap) / 2;

    // Left Card: Customer
    doc.roundedRect(32, y, colW, 95, 5).fillAndStroke(lightBg, border);
    doc
      .font(fontSemiBold)
      .fontSize(7.5)
      .fillColor(orange)
      .text(L.customerSection, 42, y + 9);

    doc
      .font(fontBold)
      .fontSize(10)
      .fillColor(black)
      .text(snapshot.customer.fullName, 42, y + 22, { width: colW - 20 });

    let cy = y + 38;
    doc.font(fontRegular).fontSize(8.2).fillColor(charcoal);
    if (snapshot.customer.companyName) {
      doc.text(snapshot.customer.companyName, 42, cy, { width: colW - 20 });
      cy += 12;
    }
    doc.text(snapshot.customer.email, 42, cy, { width: colW - 20 });
    cy += 12;
    doc.text(snapshot.customer.phone, 42, cy, { width: colW - 20 });

    // Right Card: Vehicle & Group Summary
    const rightX = 32 + colW + colGap;
    doc.roundedRect(rightX, y, colW, 95, 5).fillAndStroke(lightBg, border);
    doc
      .font(fontSemiBold)
      .fontSize(7.5)
      .fillColor(orange)
      .text(L.vehicle.toUpperCase(), rightX + 10, y + 9);

    doc
      .font(fontBold)
      .fontSize(10)
      .fillColor(black)
      .text(snapshot.vehicleName, rightX + 10, y + 22, { width: colW - 20 });

    doc
      .font(fontRegular)
      .fontSize(8.2)
      .fillColor(charcoal)
      .text(
        `${snapshot.vehicleCategory} · ${snapshot.vehicleSeats} ${L.seatsUnit}`,
        rightX + 10,
        y + 38,
        { width: colW - 20 }
      )
      .text(
        `${L.passengers}: ${snapshot.passengers}`,
        rightX + 10,
        y + 53,
        { width: colW - 20 }
      )
      .text(
        `${L.tripType}: ${L.tripTypeNames[snapshot.tripType] || snapshot.tripType}`,
        rightX + 10,
        y + 68,
        { width: colW - 20 }
      );

    // Journey Specification Block
    y = 200;
    doc
      .font(fontSemiBold)
      .fontSize(8)
      .fillColor(orange)
      .text(L.journeySection, 32, y);
    y += 14;

    const rows: [string, string][] = [
      [L.departure, snapshot.departureLocation],
    ];
    if (snapshot.destination && snapshot.destination.trim()) {
      rows.push([L.destination, snapshot.destination]);
    }
    if (snapshot.intermediateStops && snapshot.intermediateStops.length > 0) {
      rows.push([L.stops, snapshot.intermediateStops.join(' -> ')]);
    }
    rows.push([L.outboundDate, `${formatDateDDMMYYYY(snapshot.outboundDate)}  ${snapshot.outboundTime}`]);
    if (snapshot.tripType === 'return' && snapshot.returnDate) {
      rows.push([
        L.returnDate,
        `${formatDateDDMMYYYY(snapshot.returnDate)}${snapshot.returnTime ? `  ${snapshot.returnTime}` : ''}`,
      ]);
    }
    if (snapshot.tripType !== 'valencia_tour') {
      const distDetail =
        snapshot.tripType === 'return'
          ? `${snapshot.totalDistanceKm.toFixed(1)} ${L.kmUnit} (${snapshot.outboundDistanceKm.toFixed(1)} + ${snapshot.returnDistanceKm.toFixed(1)} ${L.kmUnit})`
          : `${snapshot.totalDistanceKm.toFixed(1)} ${L.kmUnit}`;
      rows.push([L.totalDistanceLabel, distDetail]);
    }
    if (snapshot.comments && snapshot.comments.trim()) {
      rows.push([L.comments, snapshot.comments.trim()]);
    }

    for (const [label, value] of rows) {
      doc.font(fontSemiBold).fontSize(8.0).fillColor(charcoal).text(label, 32, y, { width: 140 });
      doc
        .font(fontRegular)
        .fontSize(8.2)
        .fillColor(black)
        .text(value, 180, y, { width: contentWidth - 148 });
      const textHeight = doc.heightOfString(value, { width: contentWidth - 148 });
      y += Math.max(14, Math.min(textHeight + 3, 34));
    }

    // Pricing Table
    y += 8;
    doc
      .font(fontSemiBold)
      .fontSize(8)
      .fillColor(orange)
      .text(L.pricingSection, 32, y);
    y += 14;

    // Table Header
    doc.rect(32, y, contentWidth, 22).fill(black);
    doc.font(fontSemiBold).fontSize(7.8).fillColor('#FFFFFF');
    doc.text(L.description, 40, y + 6, { width: 220, lineBreak: false });
    doc.text(L.quantity, 275, y + 6, { width: 90, lineBreak: false });
    doc.text(L.unitPrice, 375, y + 6, { width: 70, align: 'right', lineBreak: false });
    doc.text(L.amount, 455, y + 6, { width: contentWidth - 431, align: 'right', lineBreak: false });
    y += 22;

    const lineItems: { desc: string; qty: string; rate: string; amount: number }[] = [];

    if (snapshot.tripType === 'valencia_tour') {
      const isFull = snapshot.tourPackage === 'full_day';
      lineItems.push({
        desc: isFull ? L.valenciaFullDay : L.valenciaHalfDay,
        qty: `${snapshot.tourDurationHours ?? (isFull ? 10 : 5)} ${L.hoursUnit}`,
        rate: L.fixedUnit,
        amount: snapshot.fixedTourPrice ?? snapshot.basePrice ?? snapshot.totalAmount,
      });
    } else if (snapshot.pricingMode === 'per_hour' && snapshot.hourlyRate > 0) {
      lineItems.push({
        desc: snapshot.tripType === 'return' ? L.returnTransport : L.oneWayTransport,
        qty: `${Number(snapshot.durationHours || 0).toFixed(1)} ${L.hoursUnit}`,
        rate: `${fmtEur(snapshot.hourlyRate)}/h`,
        amount: snapshot.basePrice,
      });
    } else if (snapshot.pricingMode === 'mixed' && (snapshot.hourlyRate > 0 || snapshot.mixedKmRate > 0)) {
      const hCost = Number(snapshot.durationHours || 0) * Number(snapshot.hourlyRate || 0);
      const kmCost = Number(snapshot.totalDistanceKm || 0) * Number(snapshot.mixedKmRate || 0);
      lineItems.push({
        desc: L.mixedTimeComponent,
        qty: `${Number(snapshot.durationHours || 0).toFixed(1)} ${L.hoursUnit}`,
        rate: `${fmtEur(snapshot.hourlyRate)}/h`,
        amount: hCost,
      });
      lineItems.push({
        desc: L.mixedDistComponent,
        qty: `${snapshot.totalDistanceKm.toFixed(1)} ${L.kmUnit}`,
        rate: `€${Number(snapshot.mixedKmRate).toFixed(4)}/${L.kmUnit}`,
        amount: kmCost,
      });
    } else if (snapshot.tripType === 'one_way') {
      lineItems.push({
        desc: L.oneWayTransport,
        qty: `${snapshot.totalDistanceKm.toFixed(1)} ${L.kmUnit}`,
        rate: `${fmtEur(snapshot.ratePerKm)}/${L.kmUnit}`,
        amount: snapshot.basePrice,
      });
    } else {
      lineItems.push({
        desc: L.returnTransport,
        qty: `${snapshot.totalDistanceKm.toFixed(1)} ${L.kmUnit}`,
        rate: `${fmtEur(snapshot.ratePerKm)}/${L.kmUnit}`,
        amount: snapshot.basePrice,
      });
    }

    if (Number(snapshot.deadheadKm || 0) > 0 && Number(snapshot.deadheadCharge || 0) > 0) {
      const dhRate =
        snapshot.pricingMode === 'per_hour' && snapshot.hourlyRate > 0
          ? `${fmtEur(snapshot.hourlyRate)}/h`
          : snapshot.pricingMode === 'mixed'
            ? L.fixedUnit
            : `${fmtEur(snapshot.ratePerKm)}/${L.kmUnit}`;
      lineItems.push({
        desc: L.deadheadLine,
        qty: `${Number(snapshot.deadheadKm).toFixed(1)} ${L.kmUnit}`,
        rate: dhRate,
        amount: Number(snapshot.deadheadCharge),
      });
    }

    if (snapshot.tripType === 'return' && (snapshot.downtimeCharge > 0 || snapshot.idleDays > 0)) {
      const dtDetail =
        snapshot.idleDays > 0
          ? `${snapshot.idleDays} ${L.idleDaysSuffix}`
          : L.fixedUnit;
      lineItems.push({
        desc: L.downtimeCharge,
        qty: dtDetail,
        rate:
          snapshot.downtimePricingMode === 'per_idle_day' && snapshot.idleDays > 0
            ? `${fmtEur(snapshot.downtimeCharge / snapshot.idleDays)}${L.perDaySuffix}`
            : L.fixedUnit,
        amount: snapshot.downtimeCharge,
      });
    }

    if (snapshot.wheelchairCount > 0 && (snapshot.wheelchairSurcharge > 0 || (snapshot.wheelchairSurchargePercent ?? 30) > 0)) {
      const wcPct = Number(snapshot.wheelchairSurchargePercent ?? 30);
      const wcTarget =
        snapshot.wheelchairSurchargeBase === 'total'
          ? snapshot.basePrice + snapshot.downtimeCharge
          : snapshot.basePrice;
      const flatWcAmount =
        snapshot.wheelchairSurcharge > 0
          ? snapshot.wheelchairSurcharge
          : Math.round(wcTarget * (wcPct / 100) * 100) / 100;
      lineItems.push({
        desc: L.wheelchairLine(wcPct),
        qty: `${snapshot.wheelchairCount} ${L.usersSuffix}`,
        rate: L.flatLabel(wcPct),
        amount: flatWcAmount,
      });
    }

    if (snapshot.extraSuitcaseCount > 0) {
      const scUnit = Number(snapshot.extraSuitcaseFee ?? 5);
      lineItems.push({
        desc: L.extraSuitcaseLine(fmtEur(scUnit)),
        qty: `${snapshot.extraSuitcaseCount} ${L.piecesSuffix}`,
        rate: `${fmtEur(scUnit)}/${lang === 'en' ? 'pc' : L.piecesSuffix}`,
        amount: snapshot.extraSuitcaseCharge || snapshot.extraSuitcaseCount * scUnit,
      });
    }

    if (Number(snapshot.tollsAndParking || 0) > 0) {
      lineItems.push({
        desc: L.tollsLine,
        qty: L.fixedUnit,
        rate: L.fixedUnit,
        amount: Number(snapshot.tollsAndParking),
      });
    }

    if (hasVatBreakdown) {
      lineItems.push({
        desc: L.subtotalExVatLine,
        qty: '—',
        rate: '—',
        amount: Number(snapshot.subtotalExVat || 0),
      });
      lineItems.push({
        desc: L.vatLine(Number(snapshot.vatPercent)),
        qty: `${snapshot.vatPercent}%`,
        rate: `${snapshot.vatPercent}%`,
        amount: Number(snapshot.vatAmount || 0),
      });
    }

    const rowH = lineItems.length >= 6 ? 16 : lineItems.length >= 4 ? 18 : lineItems.length > 2 ? 20 : 24;
    const cellFontSize = lineItems.length >= 6 ? 7.4 : 8.1;
    const cellOffsetY = rowH <= 16 ? 4 : rowH <= 18 ? 4.5 : rowH <= 20 ? 5 : 7;
    lineItems.forEach((item, idx) => {
      if (idx % 2 === 1) {
        doc.rect(32, y, contentWidth, rowH).fill(lightBg);
      }
      doc.font(fontMedium).fontSize(cellFontSize).fillColor(black);
      doc.text(item.desc, 40, y + cellOffsetY, { width: 225, lineBreak: false });
      doc.font(fontRegular).fillColor(charcoal).text(item.qty, 275, y + cellOffsetY, { width: 90, lineBreak: false });
      doc.text(item.rate, 375, y + cellOffsetY, { width: 70, align: 'right', lineBreak: false });
      doc
        .font(fontBold)
        .fillColor(black)
        .text(fmtEur(item.amount), 455, y + cellOffsetY, {
          width: contentWidth - 431,
          align: 'right',
          lineBreak: false,
        });
      doc
        .moveTo(32, y + rowH)
        .lineTo(pageWidth - 32, y + rowH)
        .lineWidth(0.4)
        .strokeColor(border)
        .stroke();
      y += rowH;
    });

    // Grand Total Bar
    y += 10;
    const totalBarY = y;
    const isPaidPdf = Boolean(
      payment &&
        (payment.status === 'paid' ||
          payment.status === 'partially_refunded' ||
          payment.status === 'refunded')
    );
    doc.roundedRect(32, totalBarY, contentWidth, 34, 5).fill(isPaidPdf ? '#065F46' : black);
    doc
      .font(fontSemiBold)
      .fontSize(9.2)
      .fillColor('#FFFFFF')
      .text(
        isPaidPdf
          ? lang === 'es'
            ? `PAGADO · ${payment?.transactionId || snapshot.reference}`
            : lang === 'fr'
              ? `PAYÉ · ${payment?.transactionId || snapshot.reference}`
              : `PAID · ${payment?.transactionId || snapshot.reference}`
          : hasVatBreakdown
            ? L.totalAmountInclVat
            : L.totalAmountExVat,
        44,
        totalBarY + 11,
        {
          width: 340,
          lineBreak: false,
        }
      );
    doc
      .font(fontBold)
      .fontSize(12.5)
      .fillColor(isPaidPdf ? '#A7F3D0' : orange)
      .text(fmtEur(snapshot.totalAmount), 385, totalBarY + 9, {
        width: contentWidth - 361,
        align: 'right',
        lineBreak: false,
      });

    if (isPaidPdf && payment) {
      const paidLine = [
        payment.paymentMethodLabel || null,
        payment.paidAt ? formatDateDDMMYYYY(payment.paidAt.slice(0, 10)) : null,
        payment.refundedAmount > 0 ? `Refunded: ${fmtEur(payment.refundedAmount)}` : null,
      ]
        .filter(Boolean)
        .join('  ·  ');
      if (paidLine) {
        doc
          .font(fontSemiBold)
          .fontSize(7.2)
          .fillColor('#047857')
          .text(paidLine, 32, totalBarY + 37, {
            width: contentWidth,
            align: 'right',
            lineBreak: false,
          });
      }
    }

    // Compact Cancellation & Privacy Notice — guaranteed to stay strictly on Page 1
    const footerTopLimit = doc.page.height - 56; // 785.89pt on A4 (841.89pt)
    y = Math.min(totalBarY + (isPaidPdf ? 52 : 46), footerTopLimit - 135);
    const availableLegalH = Math.max(60, footerTopLimit - 10 - y);
    const isTight = availableLegalH < 120;
    const legalTitleSize = isTight ? 6.5 : 7.2;
    const cancelTextSize = isTight ? 5.6 : 6.2;
    const privacyTextSize = isTight ? 5.2 : 5.7;

    doc.font(fontBold).fontSize(legalTitleSize).fillColor(orange).text(L.cancellationTitle, 32, y, {
      width: contentWidth,
      lineBreak: false,
    });
    y += legalTitleSize + 3;
    doc.font(fontRegular).fontSize(cancelTextSize).fillColor(charcoal);
    for (const bullet of L.cancellationBullets) {
      const h = doc.heightOfString(bullet, { width: contentWidth, lineGap: 0.4 });
      if (y + h > footerTopLimit - 40) break;
      doc.text(bullet, 32, y, { width: contentWidth, lineGap: 0.4 });
      y += h + (isTight ? 1.5 : 2.5);
    }

    y += isTight ? 3 : 6;
    if (y + legalTitleSize + 18 < footerTopLimit - 8) {
      doc.font(fontBold).fontSize(legalTitleSize).fillColor(orange).text(L.privacyTitle, 32, y, {
        width: contentWidth,
        lineBreak: false,
      });
      y += legalTitleSize + 3;
      doc.font(fontRegular).fontSize(privacyTextSize).fillColor(charcoal);
      for (const para of L.privacyParagraphs) {
        const h = doc.heightOfString(para, { width: contentWidth, lineGap: 0.3 });
        if (y + h > footerTopLimit - 6) break;
        doc.text(para, 32, y, { width: contentWidth, lineGap: 0.3 });
        y += h + (isTight ? 1.5 : 2.5);
      }
    }

    // Single-page Footer kept well inside printable A4 margin (never triggers auto page-break)
    const singleFooterY = doc.page.height - 52; // 789.89pt; bottom margin limit is 825.89pt
    doc
      .moveTo(32, singleFooterY - 6)
      .lineTo(pageWidth - 32, singleFooterY - 6)
      .lineWidth(0.5)
      .strokeColor(border)
      .stroke();
    doc
      .font(fontRegular)
      .fontSize(6.2)
      .fillColor(charcoal)
      .text(hasVatBreakdown ? L.footerNoteInclVat : L.footerNoteExVat, 32, singleFooterY, {
        width: contentWidth,
        height: 22,
        ellipsis: true,
        align: 'left',
      });
    doc
      .font(fontSemiBold)
      .fontSize(6.8)
      .fillColor(black)
      .text(L.contactLine, 32, singleFooterY + 24, {
        width: contentWidth,
        align: 'center',
        lineBreak: false,
      });

    doc.end();
  });
}
