import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  ChevronDown,
  Compass,
  GraduationCap,
  Heart,
  MessageCircle,
  Phone,
  Plane,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type { Language, TripType, Vehicle } from '../../types/booking';
import { buildWhatsAppUrl } from '../../utils/pricing';
import { BUSINESS_INFO, VALENCIA_FAQ_ITEMS } from '../../utils/seo';

interface ValenciaSeoSectionsProps {
  language: Language;
  vehicles: Vehicle[];
  seatsLabel: string;
  onStartQuote: (tripType?: TripType) => void;
  onSelectFleetVehicle: (vehicle: Vehicle) => void;
}

const FLEET_TIERS: Record<
  Language,
  Array<{ title: string; capacity: string; summary: string }>
> = {
  en: [
    {
      title: 'Minibus Rental',
      capacity: 'Small & medium private groups',
      summary:
        'Flexible private group transfers across Valencia, airport hotels, and local venues with dedicated chauffeur coordination tailored to smaller delegations.',
    },
    {
      title: 'Standard Coach Hire',
      capacity: '53 – 63 seats · MAN Touring Fleet',
      summary:
        'Reliable MAN 53, 59, and 63-seat touring coaches engineered for smooth school excursions, regional shuttles, and affordable coach hire across Valencia and Spain.',
    },
    {
      title: 'Luxury Coach Rental',
      capacity: '40 – 49 seats · VIP Executive Coaches',
      summary:
        'Refined VIP 40 and 49-seat private coaches designed for corporate hospitality, diplomatic visits, wedding guests, and private Valencia city and coastal tours.',
    },
    {
      title: 'Large Group Bus Hire',
      capacity: '77 – 93 seats · Double-Decker & AYATS',
      summary:
        'High-capacity 77, 89, and 93-seat double-decker and AYATS coaches that move conferences, university groups, and international delegations in a single coordinated vehicle.',
    },
  ],
  es: [
    {
      title: 'Alquiler de Minibuses',
      capacity: 'Grupos reducidos y medianos',
      summary:
        'Traslados privados flexibles por Valencia, hoteles y aeropuerto con conductor profesional y coordinación directa para delegaciones pequeñas.',
    },
    {
      title: 'Autocares Estándar',
      capacity: '53 – 63 plazas · Flota MAN',
      summary:
        'Autocares MAN de 53, 59 y 63 plazas ideales para excursiones escolares, desplazamientos corporativos y transporte de grupos por Valencia y España.',
    },
    {
      title: 'Autocares de Lujo VIP',
      capacity: '40 – 49 plazas · Gama VIP',
      summary:
        'Autocares VIP de 40 y 49 plazas diseñados para viajes ejecutivos, bodas, eventos privados y circuitos turísticos confortables.',
    },
    {
      title: 'Autobuses para Grandes Grupos',
      capacity: '77 – 93 plazas · Dos Pisos y AYATS',
      summary:
        'Autocares de gran capacidad de 77, 89 y 93 plazas para congresos, universidades, clubes deportivos y grandes desplazamientos en grupo.',
    },
  ],
  fr: [
    {
      title: 'Location de Minibus',
      capacity: 'Petits et moyens groupes privés',
      summary:
        'Transferts privés flexibles à Valence, vers l’aéroport et les hôtels, avec chauffeur dédié pour les délégations de taille réduite.',
    },
    {
      title: 'Autocars Standard',
      capacity: '53 – 63 places · Flotte MAN',
      summary:
        'Autocars de tourisme MAN de 53, 59 et 63 places pour sorties scolaires, séminaires et transport de groupes en Espagne et en Europe.',
    },
    {
      title: 'Location d’Autocars de Luxe',
      capacity: '40 – 49 places · Autocars VIP',
      summary:
        'Autocars VIP 40 et 49 places offrant un confort supérieur pour réceptions d’entreprise, mariages et visites privées à Valence.',
    },
    {
      title: 'Autocars Grands Groupes',
      capacity: '77 – 93 places · Double Étage & AYATS',
      summary:
        'Autocars grande capacité 77, 89 et 93 places pour congrès, groupes universitaires et voyages longue distance parfaitement coordonnés.',
    },
  ],
};

const OCCASIONS: Record<
  Language,
  Array<{
    title: string;
    description: string;
    tripType: TripType;
    Icon: React.FC<{ className?: string }>;
  }>
> = {
  en: [
    {
      title: 'Corporate Transportation',
      description:
        'Punctual executive coach rental in Valencia for trade fairs at Feria Valencia, conferences, hotel shuttles, and business delegations.',
      tripType: 'return',
      Icon: Building2,
    },
    {
      title: 'Wedding Transportation',
      description:
        'Coordinated private wedding bus hire in Valencia connecting hotels, ceremony venues, and fincas so every guest travels together safely.',
      tripType: 'return',
      Icon: Heart,
    },
    {
      title: 'School Trips and Excursions',
      description:
        'Dependable school trip bus hire in Valencia for cultural outings, City of Arts and Sciences visits, educational camps, and sports fixtures.',
      tripType: 'return',
      Icon: GraduationCap,
    },
    {
      title: 'Private Tours and Transfers',
      description:
        'Dedicated chauffeur-driven half-day and full-day Valencia city tours, coastal excursions, and custom sightseeing itineraries across Spain.',
      tripType: 'valencia_tour',
      Icon: Compass,
    },
    {
      title: 'Airport Transfers',
      description:
        'Direct group airport transfer bus service from Valencia Airport (VLC) and Valencia Cruise Port to city hotels, resorts, and regional hubs.',
      tripType: 'one_way',
      Icon: Plane,
    },
    {
      title: 'Group Travel',
      description:
        'Long-distance bus rental across Spain and Europe for tour operators, sports teams, family gatherings, and multi-day European charters.',
      tripType: 'return',
      Icon: Users,
    },
  ],
  es: [
    {
      title: 'Transporte Corporativo',
      description:
        'Alquiler de autocares puntuales en Valencia para congresos en Feria Valencia, convenciones, lanzaderas de hoteles y delegaciones.',
      tripType: 'return',
      Icon: Building2,
    },
    {
      title: 'Transporte para Bodas',
      description:
        'Autobuses privados para bodas en Valencia conectando hoteles, ceremonias y masías con horarios coordinados para todos los invitados.',
      tripType: 'return',
      Icon: Heart,
    },
    {
      title: 'Excursiones y Viajes Escolares',
      description:
        'Alquiler de autobuses escolares en Valencia para visitas culturales, Ciudad de las Artes y las Ciencias, campamentos y deporte.',
      tripType: 'return',
      Icon: GraduationCap,
    },
    {
      title: 'Tours Privados y Traslados',
      description:
        'Autocares con conductor para tours de medio día o día completo por Valencia, excursiones por la costa y rutas a medida.',
      tripType: 'valencia_tour',
      Icon: Compass,
    },
    {
      title: 'Traslados al Aeropuerto',
      description:
        'Traslados directos en autobús para grupos desde el Aeropuerto de Valencia (VLC) y Puerto de Valencia hacia hoteles y destinos.',
      tripType: 'one_way',
      Icon: Plane,
    },
    {
      title: 'Viajes en Grupo',
      description:
        'Alquiler de autocares de larga distancia por España y Europa para agencias, equipos deportivos, asociaciones y circuitos privados.',
      tripType: 'return',
      Icon: Users,
    },
  ],
  fr: [
    {
      title: 'Transport d’Entreprise',
      description:
        'Location d’autocars à Valence pour congrès à Feria Valencia, séminaires, navettes hôtelières et déplacements professionnels.',
      tripType: 'return',
      Icon: Building2,
    },
    {
      title: 'Transport de Mariage',
      description:
        'Navettes privées en autocar pour mariages à Valence reliant hôtels, lieux de cérémonie et domaines en toute sérénité.',
      tripType: 'return',
      Icon: Heart,
    },
    {
      title: 'Sorties Scolaires et Excursions',
      description:
        'Location de bus pour établissements scolaires à Valence : visites culturelles, Cité des Arts et des Sciences et voyages éducatifs.',
      tripType: 'return',
      Icon: GraduationCap,
    },
    {
      title: 'Visites Privées et Transferts',
      description:
        'Excursions privées avec chauffeur demi-journée ou journée complète à Valence et itinéraires sur mesure en Espagne.',
      tripType: 'valencia_tour',
      Icon: Compass,
    },
    {
      title: 'Transferts Aéroport',
      description:
        'Transferts de groupes directs depuis l’Aéroport de Valence (VLC) et le Port de Valence vers vos hôtels et destinations.',
      tripType: 'one_way',
      Icon: Plane,
    },
    {
      title: 'Voyages de Groupe',
      description:
        'Location d’autocars longue distance en Espagne et en Europe pour tours opérateurs, clubs sportifs et groupes privés.',
      tripType: 'return',
      Icon: Users,
    },
  ],
};

export const ValenciaSeoSections: React.FC<ValenciaSeoSectionsProps> = ({
  language,
  vehicles,
  seatsLabel,
  onStartQuote,
  onSelectFleetVehicle,
}) => {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const faqs = VALENCIA_FAQ_ITEMS[language] || VALENCIA_FAQ_ITEMS.en;
  const tiers = FLEET_TIERS[language] || FLEET_TIERS.en;
  const occasions = OCCASIONS[language] || OCCASIONS.en;

  const copy =
    language === 'es'
      ? {
          servicesH2: 'Servicios Económicos de Alquiler de Autobuses en Valencia',
          servicesP1:
            'AUTOCARES REHENE ofrece alquiler de autobuses y autocares con conductor en Valencia para empresas, colegios, agencias de viajes, bodas y grupos privados. Operamos traslados urbanos, rutas por la Comunidad Valenciana y viajes de larga distancia por toda España y Europa.',
          servicesP2:
            'Cada servicio se planifica según tu horario, número de plazas y equipaje para ofrecer un presupuesto claro, competitivo y adaptado a tu itinerario.',
          quotesH2: 'Consigue Presupuestos de Alquiler de Autobuses en Valencia',
          ctaLabel: 'GET YOUR FREE BUS HIRE QUOTE',
          ctaDisplay: 'SOLICITA TU PRESUPUESTO GRATIS',
          ctaSupport:
            'Cuéntanos los detalles de tu viaje y recibe un presupuesto personalizado de alquiler de autocar en menos de 30 segundos.',
          fleetH2: 'Nuestra Flota de Alquiler de Autobuses',
          fleetSub:
            'Selecciona cualquier autocar de nuestra flota real (40 a 93 plazas) para iniciar tu presupuesto personalizado.',
          occasionsH2: 'Alquiler de Autobuses para Cada Ocasión',
          whyH2: '¿Por Qué Elegir AUTOCARES REHENE?',
          processH2: 'Cómo Funciona Nuestro Proceso de Reserva de Autobús',
          faqH2: 'Preguntas Frecuentes sobre el Alquiler de Autobuses en Valencia',
          finalH2: 'Solicita Hoy tu Presupuesto Gratuito de Alquiler de Autobús',
          requestLink: 'Solicitar presupuesto',
          callNow: 'Llamar',
          whatsappNow: 'WhatsApp',
          reasons: [
            {
              title: 'Flota Propia Moderna de 40 a 93 Plazas',
              body: 'Desde autocares VIP de 40 plazas y modelos MAN de 53 a 63 plazas hasta autocares de dos pisos y AYATS de 93 plazas.',
            },
            {
              title: 'Conductores Profesionales con Experiencia',
              body: 'Chóferes cualificados especializados en rutas urbanas de Valencia, aeropuertos, eventos y circuitos europeos.',
            },
            {
              title: 'Presupuestos Claros y Personalizados',
              body: 'Cada cotización se prepara a medida con detalle de recorrido, vehículo asignado y documento PDF descargable.',
            },
            {
              title: 'Atención Directa en Español, Inglés y Francés',
              body: 'Coordinación ágil por teléfono, correo electrónico y WhatsApp antes y durante todo tu viaje en grupo.',
            },
          ],
          steps: [
            {
              num: '01',
              title: 'Elige tu tipo de servicio',
              body: 'Selecciona Solo Ida, Ida y Vuelta o Tour por Valencia en nuestro formulario superior.',
            },
            {
              num: '02',
              title: 'Indica ruta, fechas y paradas',
              body: 'Introduce lugar de recogida, destino y horarios con cálculo preciso de ruta.',
            },
            {
              num: '03',
              title: 'Selecciona el autocar adecuado',
              body: 'Indica pasajeros y equipaje para elegir entre nuestros autocares VIP, MAN, Dos Pisos y AYATS.',
            },
            {
              num: '04',
              title: 'Recibe tu presupuesto personalizado',
              body: 'Envía tu solicitud y recíbelo por correo electrónico y PDF, con soporte directo en menos de 30 segundos.',
            },
          ],
        }
      : language === 'fr'
        ? {
            servicesH2: 'Services de Location de Bus Abordables à Valence',
            servicesP1:
              'AUTOCARES REHENE propose des services professionnels de location de bus et d’autocars avec chauffeur à Valence pour entreprises, écoles, agences de voyages, mariages et groupes privés. Nous assurons vos transferts locaux, circuits en Espagne et voyages européens.',
            servicesP2:
              'Chaque trajet est planifié sur mesure selon vos horaires, votre nombre de passagers et vos bagages afin de garantir confort, ponctualité et devis transparent.',
            quotesH2: 'Obtenez Votre Devis de Location de Bus à Valence',
            ctaLabel: 'GET YOUR FREE BUS HIRE QUOTE',
            ctaDisplay: 'OBTENIR VOTRE DEVIS GRATUIT',
            ctaSupport:
              'Décrivez-nous votre trajet et recevez un devis personnalisé de location d’autocar sous 30 secondes.',
            fleetH2: 'Notre Flotte d’Autocars à Louer',
            fleetSub:
              'Cliquez sur n’importe quel autocar de notre flotte réelle (40 à 93 places) pour démarrer votre demande de devis.',
            occasionsH2: 'Location de Bus pour Chaque Occasion',
            whyH2: 'Pourquoi Choisir AUTOCARES REHENE ?',
            processH2: 'Comment Fonctionne Notre Réservation d’Autocar',
            faqH2: 'Questions Fréquentes sur la Location de Bus à Valence',
            finalH2: 'Demandez Votre Devis Gratuit de Location de Bus Aujourd’hui',
            requestLink: 'Demander un devis',
            callNow: 'Appeler',
            whatsappNow: 'WhatsApp',
            reasons: [
              {
                title: 'Flotte Moderne de 40 à 93 Places',
                body: 'Autocars VIP 40–49 places, autocars MAN 53–63 places et autocars double étage et AYATS jusqu’à 93 places.',
              },
              {
                title: 'Chauffeurs Professionnels Dédiés',
                body: 'Conducteurs qualifiés habitués à Valence, aux transferts aéroport et aux circuits longue distance en Europe.',
              },
              {
                title: 'Devis Détaillés et Transparents',
                body: 'Chaque proposition inclut votre itinéraire, le modèle d’autocar sélectionné et un document PDF complet.',
              },
              {
                title: 'Support Direct EN · ES · FR',
                body: 'Équipe réactive joignable par téléphone, email et WhatsApp pour accompagner votre groupe à chaque étape.',
              },
            ],
            steps: [
              {
                num: '01',
                title: 'Choisissez votre formule',
                body: 'Sélectionnez Aller Simple, Aller-Retour ou Visite de Valence dans le formulaire en haut de page.',
              },
              {
                num: '02',
                title: 'Renseignez itinéraire et dates',
                body: 'Indiquez vos points de prise en charge, destinations et horaires avec calcul d’itinéraire précis.',
              },
              {
                num: '03',
                title: 'Sélectionnez votre autocar',
                body: 'Précisez le nombre de passagers et choisissez le véhicule adapté parmi notre flotte.',
              },
              {
                num: '04',
                title: 'Recevez votre devis personnalisé',
                body: 'Validez votre demande pour recevoir votre devis PDF par email et une confirmation rapide sous 30 secondes.',
              },
            ],
          }
        : {
            servicesH2: 'Affordable Bus Rental Services in Valencia',
            servicesP1:
              'AUTOCARES REHENE delivers reliable, chauffeur-driven bus hire and coach rental in Valencia for tour groups, businesses, schools, wedding parties, and international travelers. Whether you need a private airport transfer bus in Valencia, a half-day city tour, or long-distance bus rental across Spain and Europe, our operations team plans every mile around your schedule.',
            servicesP2:
              'We combine competitive private coach rental rates with transparent, tailored quotations—helping groups travel together safely and comfortably without hidden fees.',
            quotesH2: 'Get Instant Bus Hire Quotes in Valencia',
            ctaLabel: 'GET YOUR FREE BUS HIRE QUOTE',
            ctaDisplay: 'GET YOUR FREE BUS HIRE QUOTE',
            ctaSupport:
              'Tell us about your journey and receive a personalized bus rental quotation within 30 seconds.',
            fleetH2: 'Our Bus Rental Fleet',
            fleetSub:
              'Explore all 8 chauffeur-driven coaches in our Valencia fleet (40 to 93 seats). Select any bus to jump directly into your quote request.',
            occasionsH2: 'Bus Hire for Every Occasion',
            whyH2: 'Why Choose AUTOCARES REHENE?',
            processH2: 'How Our Bus Hire Booking Process Works',
            faqH2: 'Frequently Asked Questions About Bus Hire in Valencia',
            finalH2: 'Request Your Free Bus Rental Quote Today',
            requestLink: 'Request a quote',
            callNow: 'Call',
            whatsappNow: 'WhatsApp',
            reasons: [
              {
                title: 'Modern 40 to 93-Seat Coach Fleet',
                body: 'Choose from VIP 40 and 49-seat buses, MAN 53–63 seat touring coaches, and 77–93 seat double-decker and AYATS coaches.',
              },
              {
                title: 'Licensed Professional Valencia Drivers',
                body: 'Every bus hire with driver in Valencia includes a vetted, experienced chauffeur familiar with local venues and European highways.',
              },
              {
                title: 'Clear, Personalized Quotations',
                body: 'Receive an itemized PDF and email quotation built around your exact route, passenger count, and travel dates—never guesswork.',
              },
              {
                title: 'Multilingual Dispatch (EN · ES · FR)',
                body: 'Reach our Valencia team directly by phone, email, or WhatsApp for itinerary updates, airport flight coordination, and group support.',
              },
            ],
            steps: [
              {
                num: '01',
                title: 'Select your charter service',
                body: 'Choose One-Way Trip, Return Trip, or Valencia City Tour at the top of the page.',
              },
              {
                num: '02',
                title: 'Enter route, dates & stops',
                body: 'Add your Valencia pickup point, destination, travel dates, and any intermediate stops.',
              },
              {
                num: '03',
                title: 'Match your group with a coach',
                body: 'Confirm your passenger and luggage count, then select from our compatible VIP, MAN, Double-Decker, and AYATS coaches.',
              },
              {
                num: '04',
                title: 'Receive your tailored quote',
                body: 'Submit your contact details to receive your personalized quotation by email and PDF, backed by our team within 30 seconds.',
              },
            ],
          };

  return (
    <div className="space-y-12 sm:space-y-16 pt-8 sm:pt-12 ar-below-fold">
      {/* 1. Affordable Bus Rental Services in Valencia */}
      <section
        id="services"
        className="scroll-mt-24 ar-glass rounded-[26px] p-6 sm:p-9 lg:p-10"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          <div className="lg:col-span-5 space-y-3">
            <p className="text-xs font-semibold text-[#FF8A47]">
              Valencia · Spain · Europe
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
              {copy.servicesH2}
            </h2>
          </div>
          <div className="lg:col-span-7 space-y-4 text-sm sm:text-[15px] text-neutral-300 leading-relaxed">
            <p>{copy.servicesP1}</p>
            <p>{copy.servicesP2}</p>
            <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-neutral-400">
              <span>Private Bus Hire Valencia</span>
              <span aria-hidden="true">·</span>
              <span>Coach Rental with Driver</span>
              <span aria-hidden="true">·</span>
              <span>Valencia Airport &amp; Port Transfers</span>
              <span aria-hidden="true">·</span>
              <span>Spain &amp; EU Group Charters</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Get Instant Bus Hire Quotes in Valencia (Primary Conversion Strip) */}
      <section
        id="instant-quotes"
        className="scroll-mt-24 relative overflow-hidden rounded-[26px] border border-[#FF6B1A]/35 bg-gradient-to-br from-[#2A150B]/95 via-[#180E0A]/95 to-[#120B08]/95 p-6 sm:p-9 lg:p-10"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#FF5C00]/20 blur-[90px]"
        />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2.5">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              {copy.quotesH2}
            </h2>
            <p className="text-sm sm:text-base text-neutral-300 leading-relaxed">
              {copy.ctaSupport}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onStartQuote()}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-[#FF7A2E] via-[#FF5C00] to-[#E04A00] hover:brightness-110 active:scale-[0.99] text-white font-bold text-xs sm:text-sm tracking-wide shadow-[0_12px_30px_-8px_rgba(255,92,0,0.65)] transition-all cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              <span>{copy.ctaDisplay}</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>

            <a
              href={BUSINESS_INFO.phoneHref}
              className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <Phone className="w-4 h-4 text-[#FF8A47]" aria-hidden="true" />
              <span>{BUSINESS_INFO.phone}</span>
            </a>
          </div>
        </div>
      </section>

      {/* 3. Our Bus Rental Fleet (Interactive All-8-Coaches Showcase + 4 Fleet Tiers) */}
      <section id="fleet" className="scroll-mt-24 ar-glass rounded-[26px] p-5 sm:p-8 space-y-7">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              {copy.fleetH2}
            </h2>
            <p className="text-sm text-neutral-300 max-w-2xl">{copy.fleetSub}</p>
          </div>
          {vehicles.length > 0 && (
            <span className="text-xs font-mono font-semibold text-[#FF8A47] tabular-nums shrink-0">
              {vehicles.length} {seatsLabel.includes('plaza') ? 'autocares' : 'coaches'} · 40–93{' '}
              {seatsLabel}
            </span>
          )}
        </div>

        {/* Real 8-Bus Interactive Fleet Cards (click selects bus & scrolls directly to top) */}
        {vehicles.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {vehicles.map((vehicle) => (
              <button
                key={vehicle.id}
                type="button"
                onClick={() => onSelectFleetVehicle(vehicle)}
                className="group text-left rounded-2xl overflow-hidden bg-black/40 border border-white/[0.08] hover:border-[#FF6B1A]/65 hover:shadow-[0_12px_28px_-14px_rgba(255,92,0,0.45)] transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B1A]"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#16100D]">
                  <img
                    src={vehicle.mainPhoto}
                    alt={`${vehicle.name} — ${vehicle.seats} seat ${vehicle.category} for bus hire in Valencia`}
                    width={768}
                    height={480}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
                  <span className="absolute bottom-2 left-2.5 text-[11px] font-mono font-bold text-white tabular-nums">
                    {vehicle.seats} {seatsLabel}
                  </span>
                </div>
                <div className="px-3 py-2.5">
                  <p className="text-xs sm:text-sm font-semibold text-white truncate group-hover:text-[#FF8A47] transition-colors">
                    {vehicle.name}
                  </p>
                  <p className="text-[11px] text-neutral-400 truncate mt-0.5">
                    {vehicle.category}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Fleet Category Subheadings (Exact H3 Hierarchy) */}
        <div className="pt-5 border-t border-white/[0.08] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {tiers.map((tier) => (
            <div key={tier.title} className="space-y-1.5">
              <h3 className="text-base font-bold text-white">{tier.title}</h3>
              <p className="text-xs font-medium text-[#FF8A47]">{tier.capacity}</p>
              <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
                {tier.summary}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Bus Hire for Every Occasion */}
      <section id="occasions" className="scroll-mt-24 space-y-6">
        <div className="space-y-1.5">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            {copy.occasionsH2}
          </h2>
          <p className="text-sm text-neutral-400 max-w-2xl">
            {language === 'es'
              ? 'Soluciones a medida de transporte en autobús y autocar en Valencia, la Comunidad Valenciana y toda Europa.'
              : language === 'fr'
                ? 'Solutions sur mesure de transport en bus et autocar à Valence, en Espagne et dans toute l’Europe.'
                : 'Tailored private bus hire and group transport across Valencia, the Valencian Community, Spain, and Europe.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {occasions.map((item) => {
            const Icon = item.Icon;
            return (
              <article
                key={item.title}
                className="ar-glass-soft rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4 hover:border-[#FF6B1A]/35 transition-colors"
              >
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-[#FF5C00]/15 border border-[#FF6B1A]/25 text-[#FF8A47] flex items-center justify-center">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-bold text-white">{item.title}</h3>
                  <p className="text-sm text-neutral-300 leading-relaxed">{item.description}</p>
                </div>

                <button
                  type="button"
                  onClick={() => onStartQuote(item.tripType)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF8A47] hover:text-white transition-colors cursor-pointer self-start focus:outline-none focus-visible:underline"
                >
                  <span>{copy.requestLink}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </article>
            );
          })}
        </div>
      </section>

      {/* 5. Why Choose AUTOCARES REHENE? */}
      <section id="why-us" className="scroll-mt-24 ar-glass rounded-[26px] p-6 sm:p-9 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            {copy.whyH2}
          </h2>
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-300">
            <ShieldCheck className="w-4 h-4 text-[#FF8A47]" aria-hidden="true" />
            <span>Valencia · Spain · European Charter</span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 border-t border-white/[0.08]">
          {copy.reasons.map((reason, idx) => (
            <div key={reason.title} className="space-y-1.5">
              <p className="text-xs font-mono font-semibold text-[#FF8A47] tabular-nums">
                0{idx + 1}.
              </p>
              <p className="text-base font-bold text-white">{reason.title}</p>
              <p className="text-sm text-neutral-300 leading-relaxed">{reason.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. How Our Bus Hire Booking Process Works */}
      <section id="process" className="scroll-mt-24 space-y-6">
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          {copy.processH2}
        </h2>

        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {copy.steps.map((s) => (
            <li
              key={s.num}
              className="ar-glass-soft rounded-2xl p-5 space-y-2.5"
            >
              <span className="text-xs font-mono font-bold text-[#FF8A47] tabular-nums">
                {s.num}.
              </span>
              <p className="text-base font-bold text-white leading-snug">{s.title}</p>
              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* 7. Frequently Asked Questions About Bus Hire in Valencia */}
      <section id="faq" className="scroll-mt-24 ar-glass rounded-[26px] p-6 sm:p-9 space-y-6">
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          {copy.faqH2}
        </h2>

        <div className="divide-y divide-white/[0.08]">
          {faqs.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            const panelId = `valencia-faq-panel-${idx}`;
            return (
              <div key={faq.question} className="py-4 first:pt-1 last:pb-1">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 text-left py-1 cursor-pointer focus:outline-none focus-visible:text-[#FF8A47]"
                >
                  <span className="text-sm sm:text-base font-semibold text-white">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#FF8A47] shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div
                    id={panelId}
                    role="region"
                    className="pt-2.5 pr-6 text-sm text-neutral-300 leading-relaxed"
                  >
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 8. Request Your Free Bus Rental Quote Today (Final Conversion Band) */}
      <section
        id="request-quote"
        className="scroll-mt-24 ar-glass rounded-[26px] p-6 sm:p-10 text-center space-y-5"
      >
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white max-w-2xl mx-auto">
          {copy.finalH2}
        </h2>
        <p className="text-sm sm:text-base text-neutral-300 max-w-xl mx-auto leading-relaxed">
          {copy.ctaSupport}
        </p>
        <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onStartQuote()}
            className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-2xl bg-gradient-to-r from-[#FF7A2E] via-[#FF5C00] to-[#E04A00] hover:brightness-110 active:scale-[0.99] text-white font-bold text-xs sm:text-sm tracking-wide shadow-[0_12px_32px_-8px_rgba(255,92,0,0.65)] transition-all cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
          >
            <span>{copy.ctaDisplay}</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>

          <a
            href={BUSINESS_INFO.phoneHref}
            className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-white text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Phone className="w-4 h-4 text-[#FF8A47]" aria-hidden="true" />
            <span>
              {copy.callNow} {BUSINESS_INFO.phone}
            </span>
          </a>

          <a
            href={buildWhatsAppUrl({ language })}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/35 text-emerald-200 text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4 text-[#25D366]" aria-hidden="true" />
            <span>{copy.whatsappNow}</span>
          </a>
        </div>
      </section>
    </div>
  );
};
