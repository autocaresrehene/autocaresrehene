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
    totalAmount: 'TOTAL QUOTATION AMOUNT (EUR)',
    tripTypeNames: {
      one_way: 'One-Way Private Coach Transfer',
      return: 'Return Private Coach Charter',
      valencia_tour: 'Valencia City Tour',
    },
    footerNote:
      'All prices are expressed in Euros (EUR) and include private coach hire with a professional licensed driver. Confirmation is subject to fleet availability at booking confirmation.',
    contactLine: 'AUTOCARES REHENE  |  WhatsApp: +34 639 25 50 89  |  Tel: +34 649 92 42 94  |  info@autocaresrehene.com',
    idleDaysSuffix: 'idle day(s)',
    kmUnit: 'km',
    hoursUnit: 'hours',
    fixedUnit: 'Fixed package',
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
    totalAmount: 'MONTANT TOTAL DU DEVIS (EUR)',
    tripTypeNames: {
      one_way: 'Transfert Privé Aller Simple',
      return: 'Location d’Autocar Aller-Retour',
      valencia_tour: 'Visite de Valence',
    },
    footerNote:
      'Tous les tarifs sont exprimés en Euros (EUR) et incluent l’autocar privé avec chauffeur professionnel. Confirmation sous réserve de disponibilité lors de la validation.',
    contactLine: 'AUTOCARES REHENE  |  WhatsApp : +34 639 25 50 89  |  Tél : +34 649 92 42 94  |  info@autocaresrehene.com',
    idleDaysSuffix: 'jour(s) d’immobilisation',
    kmUnit: 'km',
    hoursUnit: 'heures',
    fixedUnit: 'Forfait fixe',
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
    totalAmount: 'IMPORTE TOTAL DEL PRESUPUESTO (EUR)',
    tripTypeNames: {
      one_way: 'Traslado Privado Solo Ida',
      return: 'Servicio Privado Ida y Vuelta',
      valencia_tour: 'Tour por Valencia',
    },
    footerNote:
      'Todos los importes están expresados en Euros (EUR) e incluyen autocar privado con conductor profesional. Confirmación sujeta a disponibilidad de flota.',
    contactLine: 'AUTOCARES REHENE  |  WhatsApp: +34 639 25 50 89  |  Tel: +34 649 92 42 94  |  info@autocaresrehene.com',
    idleDaysSuffix: 'día(s) de estancia',
    kmUnit: 'km',
    hoursUnit: 'horas',
    fixedUnit: 'Tarifa fija',
  },
};

function fmtEur(n: number): string {
  return `€${Number(n).toLocaleString('en-IE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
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
      .text(`${L.date}: ${snapshot.quotationDate}`, 44, 65, {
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
    rows.push([L.outboundDate, `${snapshot.outboundDate}  ${snapshot.outboundTime}`]);
    if (snapshot.tripType === 'return' && snapshot.returnDate) {
      rows.push([
        L.returnDate,
        `${snapshot.returnDate}${snapshot.returnTime ? `  ${snapshot.returnTime}` : ''}`,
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

    // Footer & Terms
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

    doc.end();
  });
}
