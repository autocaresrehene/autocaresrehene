import type { Language } from '../types/booking';

export interface FaqItem {
  question: string;
  answer: string;
}

export const BUSINESS_INFO = {
  name: 'AUTOCARES REHENE',
  legalName: 'AUTOCARES REHENE',
  locality: 'Valencia',
  region: 'Valencian Community',
  country: 'ES',
  countryName: 'Spain',
  phone: '+34 692 38 01 85',
  phoneHref: 'tel:+34692380185',
  whatsappDisplay: '+34 692 38 01 85',
  whatsappNumber: '34692380185',
  email: 'info@autocaresrehene.com',
  logoPath: '/assets/aistudio/autocares_rehene_png_1483a4bb.png',
  ogImagePath: '/assets/fleet/vip-40.jpg',
} as const;

export const VALENCIA_FAQ_ITEMS: Record<Language, FaqItem[]> = {
  en: [
    {
      question: 'How do I get a bus hire quote in Valencia with AUTOCARES REHENE?',
      answer:
        'Select your service type (One-Way Trip, Return Trip, or Valencia City Tour), enter your pickup point, destination, travel dates, and group size in our booking form, then choose your preferred coach and submit your details. You receive a personalized bus rental quotation by email and PDF, typically within 30 seconds.',
    },
    {
      question: 'What coach and bus sizes are available for hire in Valencia?',
      answer:
        'Our fleet serves medium and large groups with modern chauffeur-driven vehicles ranging from 40-seat and 49-seat VIP coaches to 53, 59, and 63-seat MAN touring coaches, plus 77, 89, and 93-seat double-decker and AYATS coaches for large delegations.',
    },
    {
      question: 'Does every bus rental include a professional driver?',
      answer:
        'Yes. Every private bus hire and coach rental in Valencia, across Spain, and throughout Europe includes a licensed, experienced chauffeur, full route planning, and dedicated dispatch support.',
    },
    {
      question: 'Can we book Valencia airport transfers, weddings, and school excursions?',
      answer:
        'Yes. We provide group transfers to and from Valencia Airport (VLC), cruise port transfers, wedding guest shuttles, corporate conferences, school trips, sports team travel, and half-day or full-day Valencia city tours.',
    },
    {
      question: 'Do you offer long-distance coach hire from Valencia to other Spanish and European cities?',
      answer:
        'Yes. AUTOCARES REHENE operates private long-distance one-way and multi-day return coach charters from Valencia to Barcelona, Madrid, Alicante, Seville, France, Portugal, and destinations across Europe.',
    },
    {
      question: 'How far in advance should I request a coach hire quote in Valencia?',
      answer:
        'We recommend requesting your free bus hire quote as soon as your travel dates and approximate passenger count are known, especially during peak spring, summer, and Fallas periods in Valencia. For urgent last-minute requests, you can also reach our dispatch desk by phone or WhatsApp.',
    },
  ],
  es: [
    {
      question: '¿Cómo puedo solicitar un presupuesto de alquiler de autobús en Valencia?',
      answer:
        'Seleccione el tipo de servicio (Solo Ida, Ida y Vuelta o Tour por Valencia), indique origen, destino, fechas y número de pasajeros en nuestro formulario, elija su autocar y envíe la solicitud para recibir su presupuesto personalizado en PDF y por correo electrónico en menos de 30 segundos.',
    },
    {
      question: '¿Qué capacidades de autobuses y autocares ofrecen en Valencia?',
      answer:
        'Disponemos de una flota moderna con conductor desde autocares VIP de 40 y 49 plazas, autocares MAN de 53, 59 y 63 plazas, hasta autocares de dos pisos y AYATS de 77, 89 y 93 plazas para grandes grupos.',
    },
    {
      question: '¿Todos los alquileres de autobús incluyen conductor profesional?',
      answer:
        'Sí. Cada alquiler de autobús privado y autocar en Valencia, España y Europa incluye chófer profesional cualificado, planificación de ruta y soporte directo de coordinación.',
    },
    {
      question: '¿Realizan traslados al aeropuerto de Valencia, bodas y excursiones escolares?',
      answer:
        'Sí. Ofrecemos traslados de grupos al Aeropuerto de Valencia (VLC), transporte para bodas, congresos corporativos, viajes escolares, equipos deportivos y tours privados por Valencia.',
    },
    {
      question: '¿Hacen viajes de larga distancia en autocar desde Valencia por España y Europa?',
      answer:
        'Sí. Operamos circuitos privados y traslados de larga distancia de ida o ida y vuelta desde Valencia hacia Madrid, Barcelona, Alicante, Sevilla, Francia y destinos europeos.',
    },
    {
      question: '¿Con cuánta antelación conviene reservar un autocar en Valencia?',
      answer:
        'Recomendamos solicitar presupuesto tan pronto como confirme fechas y número aproximado de plazas, especialmente en temporada alta y Fallas. Para solicitudes urgentes puede llamarnos o escribirnos por WhatsApp.',
    },
  ],
  fr: [
    {
      question: 'Comment obtenir un devis de location de bus à Valence avec AUTOCARES REHENE ?',
      answer:
        'Choisissez votre formule (Aller Simple, Aller-Retour ou Visite de Valence), saisissez votre itinéraire, vos dates et le nombre de passagers, sélectionnez votre autocar puis envoyez votre demande pour recevoir votre devis personnalisé par email et PDF sous 30 secondes.',
    },
    {
      question: 'Quelles capacités d’autocars proposez-vous à Valence ?',
      answer:
        'Notre flotte moderne avec chauffeur couvre les groupes de 40 à 93 passagers : autocars VIP 40 et 49 places, autocars MAN 53, 59 et 63 places, ainsi que des autocars double étage et AYATS de 77, 89 et 93 places.',
    },
    {
      question: 'Chaque location de bus inclut-elle un chauffeur professionnel ?',
      answer:
        'Oui. Toutes nos locations de bus et d’autocars privés à Valence, en Espagne et en Europe incluent un chauffeur expérimenté et une assistance dédiée.',
    },
    {
      question: 'Proposez-vous des transferts aéroport à Valence, mariages et sorties scolaires ?',
      answer:
        'Oui. Nous assurons les transferts vers l’aéroport de Valence (VLC), les navettes de mariage, le transport d’entreprise, les voyages scolaires et les excursions privées à Valence.',
    },
    {
      question: 'Assurez-vous des voyages longue distance depuis Valence vers l’Espagne et l’Europe ?',
      answer:
        'Oui. AUTOCARES REHENE organise des trajets privés longue distance aller simple ou aller-retour multi-jours depuis Valence vers Barcelone, Madrid, la France et toute l’Europe.',
    },
    {
      question: 'Combien de temps à l’avance faut-il réserver un autocar à Valence ?',
      answer:
        'Nous conseillons de demander votre devis gratuit dès que vos dates sont fixées, en particulier durant les périodes de forte affluence à Valence. Pour toute urgence, contactez-nous par téléphone ou WhatsApp.',
    },
  ],
};

/**
 * Validates that an image or asset URL is either a safe root-relative path
 * (e.g. "/assets/..." or "/uploads/...") or an explicit http/https URL,
 * blocking javascript:, data:, vbscript:, and protocol-relative ("//") URLs.
 */
export function isSafeAssetUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//') && !trimmed.includes('\\');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function normalizeBaseUrl(rawUrl?: string | null): string {
  const fallback = 'https://autocaresrehene.com';
  if (!rawUrl) return fallback;
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return `${parsed.protocol}//${parsed.host}`;
    }
  } catch {
    // ignore invalid URL
  }
  return fallback;
}

export function buildRobotsTxt(baseUrl: string): string {
  const origin = normalizeBaseUrl(baseUrl);
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /owner',
    'Disallow: /owner/',
    'Disallow: /api/',
    'Disallow: /checkout',
    'Disallow: /payment-',
    'Disallow: /booking-confirmation',
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    '',
  ].join('\n');
}

export function buildSitemapXml(baseUrl: string, lastModDate?: string): string {
  const origin = normalizeBaseUrl(baseUrl);
  const lastmod = (lastModDate || new Date().toISOString()).slice(0, 10);
  const urls = [
    { loc: `${origin}/`, changefreq: 'weekly', priority: '1.0' },
  ];

  const entries = urls
    .map(
      (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
}

export function buildSeoMetadata(
  language: Language,
  view:
    | 'booking'
    | 'quotation'
    | 'owner'
    | 'checkout'
    | 'payment-processing'
    | 'payment-success'
    | 'payment-failed'
    | 'payment-cancelled'
    | 'payment-pending'
    | 'booking-confirmation',
  reference?: string
): { title: string; description: string; robots: string } {
  if (
    view === 'checkout' ||
    view === 'payment-processing' ||
    view === 'payment-success' ||
    view === 'payment-failed' ||
    view === 'payment-cancelled' ||
    view === 'payment-pending' ||
    view === 'booking-confirmation'
  ) {
    const labelMap = {
      checkout: language === 'es' ? 'Pago seguro' : language === 'fr' ? 'Paiement sécurisé' : 'Secure Checkout',
      'payment-processing': language === 'es' ? 'Procesando pago' : language === 'fr' ? 'Paiement en cours' : 'Processing Payment',
      'payment-success': language === 'es' ? 'Pago confirmado' : language === 'fr' ? 'Paiement confirmé' : 'Payment Successful',
      'payment-failed': language === 'es' ? 'Pago fallido' : language === 'fr' ? 'Paiement échoué' : 'Payment Failed',
      'payment-cancelled': language === 'es' ? 'Pago cancelado' : language === 'fr' ? 'Paiement annulé' : 'Payment Cancelled',
      'payment-pending': language === 'es' ? 'Pago pendiente' : language === 'fr' ? 'Paiement en attente' : 'Payment Pending',
      'booking-confirmation': language === 'es' ? 'Confirmación de reserva' : language === 'fr' ? 'Confirmation de réservation' : 'Booking Confirmation',
    };
    return {
      title: `${labelMap[view]}${reference ? ` ${reference}` : ''} | AUTOCARES REHENE`,
      description: 'Secure online booking payment portal for AUTOCARES REHENE.',
      robots: 'noindex, nofollow',
    };
  }
  if (view === 'owner') {
    return {
      title: 'Owner Dashboard | AUTOCARES REHENE',
      description: 'Private fleet, pricing, availability, and quotation management portal for AUTOCARES REHENE.',
      robots: 'noindex, nofollow',
    };
  }
  if (view === 'quotation') {
    return {
      title: reference
        ? `Quotation ${reference} | AUTOCARES REHENE Valencia`
        : 'Bus Hire Quotation | AUTOCARES REHENE Valencia',
      description:
        'Review, download, or email your personalized AUTOCARES REHENE bus and coach rental quotation in Valencia and across Europe.',
      robots: 'noindex, nofollow',
    };
  }
  if (language === 'es') {
    return {
      title: 'Alquiler de Autobuses en Valencia | AUTOCARES REHENE',
      description:
        'Alquiler de autobuses y autocares con conductor en Valencia, España y Europa. Solicita presupuesto gratis para traslados, bodas, empresas y excursiones.',
      robots: 'index, follow',
    };
  }
  if (language === 'fr') {
    return {
      title: 'Location de Bus & Autocar à Valence | AUTOCARES REHENE',
      description:
        'Location de bus et d’autocars avec chauffeur à Valence, en Espagne et en Europe. Demandez un devis gratuit pour transferts, groupes et excursions.',
      robots: 'index, follow',
    };
  }
  return {
    title: 'Bus Hire Valencia & Coach Rental | AUTOCARES REHENE',
    description:
      'Professional bus hire and coach rental with driver in Valencia, Spain & Europe. Request a free personalized quote for airport transfers, tours & group travel.',
    robots: 'index, follow',
  };
}

export function buildStructuredDataGraph(baseUrl: string, language: Language = 'en') {
  const origin = normalizeBaseUrl(baseUrl);
  const faqs = VALENCIA_FAQ_ITEMS[language] || VALENCIA_FAQ_ITEMS.en;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${origin}/#organization`,
        name: BUSINESS_INFO.name,
        url: `${origin}/`,
        logo: {
          '@type': 'ImageObject',
          url: `${origin}${BUSINESS_INFO.logoPath}`,
          width: 972,
          height: 221,
        },
        email: BUSINESS_INFO.email,
        telephone: BUSINESS_INFO.phone,
        contactPoint: [
          {
            '@type': 'ContactPoint',
            telephone: BUSINESS_INFO.phone,
            contactType: 'reservations',
            areaServed: ['ES', 'EU'],
            availableLanguage: ['English', 'Spanish', 'French'],
          },
        ],
      },
      {
        '@type': 'LocalBusiness',
        '@id': `${origin}/#localbusiness`,
        name: BUSINESS_INFO.name,
        description:
          'Professional bus hire, coach rental, private group transfers, airport transfers, and excursions with driver in Valencia, Spain and across Europe.',
        url: `${origin}/`,
        image: `${origin}${BUSINESS_INFO.ogImagePath}`,
        telephone: BUSINESS_INFO.phone,
        email: BUSINESS_INFO.email,
        address: {
          '@type': 'PostalAddress',
          addressLocality: BUSINESS_INFO.locality,
          addressRegion: BUSINESS_INFO.region,
          addressCountry: BUSINESS_INFO.country,
        },
        areaServed: [
          { '@type': 'City', name: 'Valencia' },
          { '@type': 'Country', name: 'Spain' },
          { '@type': 'Place', name: 'Europe' },
        ],
        parentOrganization: { '@id': `${origin}/#organization` },
      },
      {
        '@type': 'WebSite',
        '@id': `${origin}/#website`,
        name: BUSINESS_INFO.name,
        url: `${origin}/`,
        inLanguage: ['en', 'es', 'fr'],
        publisher: { '@id': `${origin}/#organization` },
      },
      {
        '@type': 'Service',
        '@id': `${origin}/#service`,
        name: 'Bus Hire & Coach Rental in Valencia',
        serviceType: 'Bus Hire and Private Coach Charter',
        provider: { '@id': `${origin}/#localbusiness` },
        areaServed: [
          { '@type': 'City', name: 'Valencia' },
          { '@type': 'Country', name: 'Spain' },
          { '@type': 'Place', name: 'Europe' },
        ],
        description:
          'Private chauffeur-driven bus rental and coach hire for corporate transportation, weddings, school trips, airport transfers, private Valencia tours, and European group travel.',
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: 'Valencia Bus & Coach Hire Services',
          itemListElement: [
            {
              '@type': 'Offer',
              itemOffered: { '@type': 'Service', name: 'One-Way Private Coach Transfers' },
            },
            {
              '@type': 'Offer',
              itemOffered: { '@type': 'Service', name: 'Multi-Day Return Coach Charters' },
            },
            {
              '@type': 'Offer',
              itemOffered: { '@type': 'Service', name: 'Valencia City Tours & Excursions' },
            },
            {
              '@type': 'Offer',
              itemOffered: { '@type': 'Service', name: 'Valencia Airport (VLC) Group Transfers' },
            },
            {
              '@type': 'Offer',
              itemOffered: { '@type': 'Service', name: 'Corporate, Wedding & School Bus Hire' },
            },
          ],
        },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${origin}/#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: `${origin}/`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Bus Hire Valencia',
            item: `${origin}/#quote-engine`,
          },
        ],
      },
      {
        '@type': 'FAQPage',
        '@id': `${origin}/#faq`,
        mainEntity: faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      },
    ],
  };
}
