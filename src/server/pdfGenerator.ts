import fs from 'node:fs';
import path from 'node:path';
import PDFDocument from 'pdfkit';
import type { Language, QuotationSnapshot } from '../types/booking.ts';

const PDF_LABELS: Record<
  Language,
  {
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
    vehicle: string;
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
    downtimeCharge: string;
    valenciaHalfDay: string;
    valenciaFullDay: string;
    totalAmount: string;
    tripTypeNames: Record<string, string>;
    footerNote: string;
    contactLine: string;
    idleDaysSuffix: string;
    kmUnit: string;
    hoursUnit: string;
    fixedUnit: string;
    cancellationTitle: string;
    cancellationBullets: string[];
    privacyTitle: string;
    privacyParagraphs: string[];
  }
> = {
  en: {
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
    vehicle: 'Selected Coach',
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
    downtimeCharge: 'Bus Downtime / Vehicle Idle Charge',
    valenciaHalfDay: 'Valencia City Tour — Half-Day Package',
    valenciaFullDay: 'Valencia City Tour — Full-Day Package',
    totalAmount: 'TOTAL QUOTATION AMOUNT (VAT Included / IVA Incluido)',
    tripTypeNames: {
      one_way: 'One-Way Private Coach Transfer',
      return: 'Return Private Coach Charter',
      valencia_tour: 'Valencia City Tour',
    },
    footerNote:
      'All prices are expressed in Euros (EUR) and include private coach hire with a professional licensed driver (IVA incluido / VAT included). Confirmation is subject to fleet availability at booking confirmation.',
    contactLine: 'AUTOCARES REHENE  |  WhatsApp: +34 639 25 50 89  |  Tel: +34 649 92 42 94  |  info@autocaresrehene.com',
    idleDaysSuffix: 'idle day(s)',
    kmUnit: 'km',
    hoursUnit: 'hours',
    fixedUnit: 'Fixed package',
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
      'Clients may exercise rights of access, rectification, erasure, restriction, and portability by writing to info@autocaresrehene.com, or file a complaint with the Data Protection Authority.',
    ],
  },
  fr: {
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
    vehicle: 'Autocar sélectionné',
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
    downtimeCharge: 'Frais d’Immobilisation du Véhicule',
    valenciaHalfDay: 'Visite de Valence — Forfait Demi-Journée',
    valenciaFullDay: 'Visite de Valence — Forfait Journée Complète',
    totalAmount: 'MONTANT TOTAL DU DEVIS (TVA INCLUSE / IVA INCLUIDO)',
    tripTypeNames: {
      one_way: 'Transfert Privé Aller Simple',
      return: 'Location d’Autocar Aller-Retour',
      valencia_tour: 'Visite de Valence',
    },
    footerNote:
      'Tous les tarifs sont exprimés en Euros (EUR) et incluent l’autocar privé avec chauffeur professionnel (TVA incluse / IVA incluido). Confirmation sous réserve de disponibilité lors de la validation.',
    contactLine: 'AUTOCARES REHENE  |  WhatsApp : +34 639 25 50 89  |  Tél : +34 649 92 42 94  |  info@autocaresrehene.com',
    idleDaysSuffix: 'jour(s) d’immobilisation',
    kmUnit: 'km',
    hoursUnit: 'heures',
    fixedUnit: 'Forfait fixe',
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
      'Le client peut exercer ses droits d’accès, rectification, suppression en écrivant à info@autocaresrehene.com.',
    ],
  },
  es: {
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
    vehicle: 'Autocar seleccionado',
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
    downtimeCharge: 'Cargo por Inactividad / Estancia del Bus',
    valenciaHalfDay: 'Tour por Valencia — Paquete Medio Día',
    valenciaFullDay: 'Tour por Valencia — Paquete Día Completo',
    totalAmount: 'IMPORTE TOTAL DEL PRESUPUESTO (IVA INCLUIDO)',
    tripTypeNames: {
      one_way: 'Traslado Privado Solo Ida',
      return: 'Servicio Privado Ida y Vuelta',
      valencia_tour: 'Tour por Valencia',
    },
    footerNote:
      'Todos los importes están expresados en Euros (EUR) e incluyen autocar privado con conductor profesional (IVA incluido). Confirmación sujeta a disponibilidad de flota.',
    contactLine: 'AUTOCARES REHENE  |  WhatsApp: +34 639 25 50 89  |  Tel: +34 649 92 42 94  |  info@autocaresrehene.com',
    idleDaysSuffix: 'día(s) de estancia',
    kmUnit: 'km',
    hoursUnit: 'horas',
    fixedUnit: 'Tarifa fija',
    cancellationTitle: 'CONDICIONES DE CANCELACIÓN',
    cancellationBullets: [
      '• Cancelación sin coste si se comunica por escrito con 72 horas o más de antelación a la fecha y hora de salida.',
      '• Con menos de 72 horas de antelación, o en caso de no presentación del cliente, se facturará el 100 % del importe del servicio.',
      '• Los cambios de fecha, horario o itinerario quedan sujetos a disponibilidad y pueden dar lugar a un nuevo presupuesto.',
      '• Si Autocares Rehene no pudiera prestar el servicio por causa de fuerza mayor, ofrecerá un servicio alternativo o el reembolso íntegro de las cantidades abonadas.',
    ],
    privacyTitle: 'PROTECCIÓN DE DATOS',
    privacyParagraphs: [
      'De conformidad con el Reglamento (UE) 2016/679 (RGPD) y la Ley Orgánica 3/2018 (LOPDGDD), se informa al cliente de que sus datos personales serán tratados por AUTOCARES REHENE (info@autocaresrehene.com) como responsable del tratamiento, con la finalidad de gestionar el presente presupuesto, la reserva, la prestación del servicio de transporte y su facturación.',
      'La base legal es la aplicación de medidas precontractuales y la ejecución del contrato (art. 6.1.b RGPD), así como el cumplimiento de obligaciones legales. Los datos se conservarán mientras dure la relación comercial y durante los plazos legalmente exigidos, y no se cederán a terceros salvo obligación legal o cuando sea necesario para prestar el servicio.',
      'El cliente puede ejercer sus derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad escribiendo a info@autocaresrehene.com, así como presentar una reclamación ante la Agencia Española de Protección de Datos (www.aepd.es).',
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
  snapshot: QuotationSnapshot
): Promise<Buffer> {
  const lang: Language =
    snapshot.language === 'fr' || snapshot.language === 'es' ? snapshot.language : 'en';
  const L = PDF_LABELS[lang];

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 44,
      info: {
        Title: `AUTOCARES REHENE Quotation ${snapshot.reference}`,
        Author: 'AUTOCARES REHENE',
        Subject: `Bus Rental Commercial Quotation ${snapshot.reference}`,
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const fontsDir = path.resolve(process.cwd(), 'public/assets/fonts');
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
    const contentWidth = pageWidth - 88;
    const orange = '#FF5C00';
    const black = '#0D0D0F';
    const charcoal = '#4B5563';
    const border = '#E5E7EB';
    const lightBg = '#F8F9FB';

    // Top orange brand bar
    doc.rect(0, 0, pageWidth, 6).fill(orange);

    // Header: Official Logo + Quotation Meta
    const logoPath = path.resolve(
      process.cwd(),
      'public/assets/aistudio/autocares_rehene_png_1483a4bb.png'
    );
    if (fs.existsSync(logoPath)) {
      doc.image(logoPath, 44, 28, { width: 175 });
    } else {
      doc.font(fontBold).fontSize(19).fillColor(black).text('AUTOCARES REHENE', 44, 32);
    }

    doc
      .font(fontBold)
      .fontSize(14)
      .fillColor(black)
      .text(L.proposalTitle, 44, 26, { width: contentWidth, align: 'right' });

    doc
      .font(fontSemiBold)
      .fontSize(10)
      .fillColor(orange)
      .text(`${L.reference}: ${snapshot.reference}`, 44, 48, {
        width: contentWidth,
        align: 'right',
      });

    doc
      .font(fontRegular)
      .fontSize(8.5)
      .fillColor(charcoal)
      .text(`${L.date}: ${formatDateDDMMYYYY(snapshot.quotationDate)}`, 44, 65, {
        width: contentWidth,
        align: 'right',
      })
      .text(L.validFor, 44, 78, { width: contentWidth, align: 'right' });

    // Divider
    doc.moveTo(44, 102).lineTo(pageWidth - 44, 102).lineWidth(1).strokeColor(border).stroke();

    // Two-column info cards: Customer Details & Trip Overview
    let y = 116;
    const colGap = 18;
    const colW = (contentWidth - colGap) / 2;

    // Left Card: Customer
    doc.roundedRect(44, y, colW, 114, 6).fillAndStroke(lightBg, border);
    doc
      .font(fontSemiBold)
      .fontSize(8)
      .fillColor(orange)
      .text(L.customerSection, 56, y + 11);

    doc
      .font(fontBold)
      .fontSize(10.5)
      .fillColor(black)
      .text(snapshot.customer.fullName, 56, y + 26, { width: colW - 24 });

    let cy = y + 44;
    doc.font(fontRegular).fontSize(8.8).fillColor(charcoal);
    if (snapshot.customer.companyName) {
      doc.text(snapshot.customer.companyName, 56, cy, { width: colW - 24 });
      cy += 14;
    }
    doc.text(snapshot.customer.email, 56, cy, { width: colW - 24 });
    cy += 14;
    doc.text(snapshot.customer.phone, 56, cy, { width: colW - 24 });

    // Right Card: Vehicle & Group Summary
    const rightX = 44 + colW + colGap;
    doc.roundedRect(rightX, y, colW, 114, 6).fillAndStroke(lightBg, border);
    doc
      .font(fontSemiBold)
      .fontSize(8)
      .fillColor(orange)
      .text(L.vehicle.toUpperCase(), rightX + 12, y + 11);

    doc
      .font(fontBold)
      .fontSize(10.5)
      .fillColor(black)
      .text(snapshot.vehicleName, rightX + 12, y + 26, { width: colW - 24 });

    doc
      .font(fontRegular)
      .fontSize(8.8)
      .fillColor(charcoal)
      .text(
        `${snapshot.vehicleCategory} · ${snapshot.vehicleSeats} seats`,
        rightX + 12,
        y + 44,
        { width: colW - 24 }
      )
      .text(
        `${L.passengers}: ${snapshot.passengers}   |   ${L.luggage}: ${snapshot.luggageCount}`,
        rightX + 12,
        y + 61,
        { width: colW - 24 }
      )
      .text(
        `${L.tripType}: ${L.tripTypeNames[snapshot.tripType] || snapshot.tripType}`,
        rightX + 12,
        y + 78,
        { width: colW - 24 }
      );

    // Journey Specification Block
    y = 248;
    doc
      .font(fontSemiBold)
      .fontSize(8.5)
      .fillColor(orange)
      .text(L.journeySection, 44, y);
    y += 16;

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
      rows.push([L.quantity, distDetail]);
    }
    if (snapshot.comments) {
      rows.push([L.comments, snapshot.comments]);
    }

    for (const [label, value] of rows) {
      doc.font(fontSemiBold).fontSize(8.8).fillColor(charcoal).text(label, 44, y, { width: 150 });
      doc
        .font(fontRegular)
        .fontSize(9)
        .fillColor(black)
        .text(value, 200, y, { width: contentWidth - 156 });
      const textHeight = doc.heightOfString(value, { width: contentWidth - 156 });
      y += Math.max(18, textHeight + 6);
    }

    // Pricing Table
    y += 14;
    doc
      .font(fontSemiBold)
      .fontSize(8.5)
      .fillColor(orange)
      .text(L.pricingSection, 44, y);
    y += 16;

    // Table Header
    doc.rect(44, y, contentWidth, 26).fill(black);
    doc.font(fontSemiBold).fontSize(8.2).fillColor('#FFFFFF');
    doc.text(L.description, 54, y + 7, { width: 225 });
    doc.text(L.quantity, 285, y + 7, { width: 95 });
    doc.text(L.unitPrice, 385, y + 7, { width: 75, align: 'right' });
    doc.text(L.amount, 465, y + 7, { width: contentWidth - 431, align: 'right' });
    y += 26;

    const lineItems: { desc: string; qty: string; rate: string; amount: number }[] = [];

    if (snapshot.tripType === 'valencia_tour') {
      const isFull = snapshot.tourPackage === 'full_day';
      lineItems.push({
        desc: isFull ? L.valenciaFullDay : L.valenciaHalfDay,
        qty: `${snapshot.tourDurationHours ?? (isFull ? 10 : 5)} ${L.hoursUnit}`,
        rate: L.fixedUnit,
        amount: snapshot.fixedTourPrice ?? snapshot.totalAmount,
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
      if (snapshot.downtimeCharge > 0 || snapshot.idleDays > 0) {
        const dtDetail =
          snapshot.idleDays > 0
            ? `${snapshot.idleDays} ${L.idleDaysSuffix}`
            : L.fixedUnit;
        lineItems.push({
          desc: L.downtimeCharge,
          qty: dtDetail,
          rate:
            snapshot.downtimePricingMode === 'per_idle_day' && snapshot.idleDays > 0
              ? `${fmtEur(snapshot.downtimeCharge / snapshot.idleDays)}/day`
              : L.fixedUnit,
          amount: snapshot.downtimeCharge,
        });
      }
    }

    lineItems.forEach((item, idx) => {
      const rowH = 30;
      if (idx % 2 === 1) {
        doc.rect(44, y, contentWidth, rowH).fill(lightBg);
      }
      doc.font(fontMedium).fontSize(9).fillColor(black);
      doc.text(item.desc, 54, y + 9, { width: 225 });
      doc.font(fontRegular).fillColor(charcoal).text(item.qty, 285, y + 9, { width: 95 });
      doc.text(item.rate, 385, y + 9, { width: 75, align: 'right' });
      doc
        .font(fontBold)
        .fillColor(black)
        .text(fmtEur(item.amount), 465, y + 9, {
          width: contentWidth - 431,
          align: 'right',
        });
      doc
        .moveTo(44, y + rowH)
        .lineTo(pageWidth - 44, y + rowH)
        .lineWidth(0.5)
        .strokeColor(border)
        .stroke();
      y += rowH;
    });

    // Grand Total Bar
    y += 12;
    doc.roundedRect(44, y, contentWidth, 40, 6).fill(black);
    doc
      .font(fontSemiBold)
      .fontSize(10)
      .fillColor('#FFFFFF')
      .text(L.totalAmount, 58, y + 13, { width: 320 });
    doc
      .font(fontBold)
      .fontSize(13.5)
      .fillColor(orange)
      .text(fmtEur(snapshot.totalAmount), 380, y + 10, {
        width: contentWidth - 350,
        align: 'right',
      });

    // Footer on Page 1
    const footerY = doc.page.height - 96;
    doc
      .moveTo(44, footerY - 10)
      .lineTo(pageWidth - 44, footerY - 10)
      .lineWidth(0.75)
      .strokeColor(border)
      .stroke();
    doc
      .font(fontRegular)
      .fontSize(7.8)
      .fillColor(charcoal)
      .text(L.footerNote, 44, footerY, { width: contentWidth, align: 'left' });
    doc
      .font(fontSemiBold)
      .fontSize(8)
      .fillColor(black)
      .text(L.contactLine, 44, footerY + 36, { width: contentWidth, align: 'center' });

    // Page 2: Cancellation Conditions & Data Protection (RGPD)
    doc.addPage();
    doc.rect(0, 0, pageWidth, 6).fill(orange);

    // Header on Page 2
    if (fs.existsSync(logoPath)) {
      doc.image(logoPath, 44, 28, { width: 160 });
    } else {
      doc.font(fontBold).fontSize(17).fillColor(black).text('AUTOCARES REHENE', 44, 32);
    }
    doc
      .font(fontSemiBold)
      .fontSize(10)
      .fillColor(orange)
      .text(`${L.reference}: ${snapshot.reference}`, 44, 36, {
        width: contentWidth,
        align: 'right',
      });

    doc.moveTo(44, 62).lineTo(pageWidth - 44, 62).lineWidth(1).strokeColor(border).stroke();

    let p2Y = 82;
    doc.font(fontBold).fontSize(11).fillColor(orange).text(L.cancellationTitle, 44, p2Y);
    p2Y += 18;

    doc.font(fontRegular).fontSize(8).fillColor(charcoal);
    for (const bullet of L.cancellationBullets) {
      doc.text(bullet, 44, p2Y, { width: contentWidth, lineGap: 2.5 });
      p2Y += doc.heightOfString(bullet, { width: contentWidth, lineGap: 2.5 }) + 6;
    }

    p2Y += 12;
    doc.font(fontBold).fontSize(11).fillColor(orange).text(L.privacyTitle, 44, p2Y);
    p2Y += 18;

    doc.font(fontRegular).fontSize(7.8).fillColor(charcoal);
    for (const para of L.privacyParagraphs) {
      doc.text(para, 44, p2Y, { width: contentWidth, lineGap: 2.5 });
      p2Y += doc.heightOfString(para, { width: contentWidth, lineGap: 2.5 }) + 7;
    }

    // Page 2 Footer
    const p2FooterY = doc.page.height - 76;
    doc
      .moveTo(44, p2FooterY - 8)
      .lineTo(pageWidth - 44, p2FooterY - 8)
      .lineWidth(0.75)
      .strokeColor(border)
      .stroke();
    doc
      .font(fontRegular)
      .fontSize(7.5)
      .fillColor(charcoal)
      .text(L.footerNote, 44, p2FooterY, { width: contentWidth, align: 'left' });
    doc
      .font(fontSemiBold)
      .fontSize(8)
      .fillColor(black)
      .text(L.contactLine, 44, p2FooterY + 30, { width: contentWidth, align: 'center' });

    doc.end();
  });
}
