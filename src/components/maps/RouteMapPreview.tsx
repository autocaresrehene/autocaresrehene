import React, { useEffect, useRef, useState } from 'react';
import { Map as GoogleMap, useMap, useMapsLibrary } from '@vis.gl/react-google-maps';
import { AlertCircle, Loader2, Navigation, RefreshCw } from 'lucide-react';
import type { PricingSettings, RouteEndpoint, TripType } from '../../types/booking';

export interface ComputedRouteResult {
  outboundKm: number;
  returnKm: number;
  totalKm: number;
  durationMinutes: number;
  outboundDurationMinutes: number;
  returnDurationMinutes: number;
  deadheadOutboundKm: number;
  deadheadReturnKm: number;
  deadheadKm: number;
  deadheadDurationMinutes: number;
}

export type DepotRoutingConfig = Pick<
  PricingSettings,
  | 'depotEnabled'
  | 'depotAddress'
  | 'depotLat'
  | 'depotLng'
  | 'oneWayDeadheadOutbound'
  | 'oneWayDeadheadReturn'
  | 'returnDeadheadOutbound'
  | 'returnDeadheadReturn'
>;

interface RouteMapPreviewProps {
  tripType: TripType;
  origin: RouteEndpoint;
  destination: RouteEndpoint;
  stops: RouteEndpoint[];
  depot?: DepotRoutingConfig | null;
  onRouteComputed: (result: ComputedRouteResult | null) => void;
  onRouteError?: (message: string | null) => void;
  labels: {
    calculatingRoute: string;
    routeReady: string;
    routeErrorTitle: string;
    retryRoute: string;
    enterAddressesPrompt: string;
    outboundDistance: string;
    returnDistance: string;
    totalDistance: string;
  };
}

function serializeEndpoint(ep: RouteEndpoint): string {
  if (ep.lat != null && ep.lng != null) return `${ep.lat.toFixed(5)},${ep.lng.toFixed(5)}`;
  return ep.address.trim();
}

function toSdkLocation(ep: RouteEndpoint): string | google.maps.LatLngLiteral {
  if (ep.lat != null && ep.lng != null) {
    return { lat: ep.lat, lng: ep.lng };
  }
  return ep.address.trim();
}

const VALENCIA_CENTER = { lat: 39.4699, lng: -0.3763 };

interface RouteLayerProps {
  tripType: TripType;
  origin: RouteEndpoint;
  destination: RouteEndpoint;
  stops: RouteEndpoint[];
  depot?: DepotRoutingConfig | null;
  retryToken: number;
  onResult: (res: ComputedRouteResult | null) => void;
  onStatus: (state: { loading: boolean; error: string | null; summary: ComputedRouteResult | null }) => void;
}

const RouteCalculatorLayer: React.FC<RouteLayerProps> = ({
  tripType,
  origin,
  destination,
  stops,
  depot,
  retryToken,
  onResult,
  onStatus,
}) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const markerLib = useMapsLibrary('marker');

  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const markersRef = useRef<google.maps.marker.AdvancedMarkerElement[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: Promise<ComputedRouteResult> } | null>(null);

  const originRef = useRef(origin);
  const destinationRef = useRef(destination);
  const stopsRef = useRef(stops);
  const depotRef = useRef(depot);
  const onResultRef = useRef(onResult);
  const onStatusRef = useRef(onStatus);

  useEffect(() => {
    originRef.current = origin;
    destinationRef.current = destination;
    stopsRef.current = stops;
    depotRef.current = depot;
    onResultRef.current = onResult;
    onStatusRef.current = onStatus;
  });

  const originKey = serializeEndpoint(origin);
  const destinationKey = serializeEndpoint(destination);
  const stopsKey = stops.map(serializeEndpoint).filter(Boolean).join('|');
  const depotKey = depot?.depotEnabled
    ? `${depot.depotLat ?? ''},${depot.depotLng ?? ''}|${depot.depotAddress ?? ''}|${depot.oneWayDeadheadOutbound ? 1 : 0}${depot.oneWayDeadheadReturn ? 1 : 0}${depot.returnDeadheadOutbound ? 1 : 0}${depot.returnDeadheadReturn ? 1 : 0}`
    : 'off';

  const clearMapOverlays = () => {
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];
    markersRef.current.forEach((m) => {
      m.map = null;
    });
    markersRef.current = [];
  };

  useEffect(() => {
    if (tripType === 'valencia_tour') {
      clearMapOverlays();
      lastFetchedKeyRef.current = null;
      if (map) {
        const hasOrigin = originRef.current.lat != null && originRef.current.lng != null;
        const hasDest = destinationRef.current.lat != null && destinationRef.current.lng != null;
        const originPos = hasOrigin
          ? { lat: originRef.current.lat!, lng: originRef.current.lng! }
          : null;
        const destPos = hasDest
          ? { lat: destinationRef.current.lat!, lng: destinationRef.current.lng! }
          : null;

        const createdMarkers: google.maps.marker.AdvancedMarkerElement[] = [];

        if (markerLib && originPos) {
          const pinA = new markerLib.PinElement({
            background: '#FF5C00',
            borderColor: '#0D0D0F',
            glyphColor: '#FFFFFF',
            glyphText: 'A',
          });
          createdMarkers.push(
            new markerLib.AdvancedMarkerElement({
              map,
              position: originPos,
              title: originRef.current.address || 'Valencia Tour Start',
              content: pinA,
            })
          );
        }

        if (markerLib && destPos) {
          const pinB = new markerLib.PinElement({
            background: '#0D0D0F',
            borderColor: '#FF5C00',
            glyphColor: '#FFFFFF',
            glyphText: 'B',
          });
          createdMarkers.push(
            new markerLib.AdvancedMarkerElement({
              map,
              position: destPos,
              title: destinationRef.current.address || 'Valencia Tour Destination',
              content: pinB,
            })
          );
        }

        markersRef.current = createdMarkers;

        if (originPos && destPos) {
          const bounds = new google.maps.LatLngBounds();
          bounds.extend(originPos);
          bounds.extend(destPos);
          map.fitBounds(bounds, 56);
        } else if (originPos || destPos) {
          map.setCenter(originPos || destPos!);
          map.setZoom(13);
        } else {
          map.setCenter(VALENCIA_CENTER);
          map.setZoom(12);
        }
      }
      onStatusRef.current({ loading: false, error: null, summary: null });
      return;
    }

    if (!originKey || !destinationKey) {
      clearMapOverlays();
      lastFetchedKeyRef.current = null;
      inFlightRef.current = null;
      onResultRef.current(null);
      onStatusRef.current({ loading: false, error: null, summary: null });
      return;
    }

    if (!map) return;

    const requestKey = `${tripType}::${originKey}->${stopsKey}->${destinationKey}::${depotKey}::${retryToken}`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;

    const executeComputation = async (): Promise<ComputedRouteResult> => {
      const validStops = stopsRef.current.filter((s) => serializeEndpoint(s) !== '');
      let outboundKm = 0;
      let outboundDurationMinutes = 0;
      let returnKm = 0;
      let returnDurationMinutes = 0;
      let directionsResult: google.maps.DirectionsResult | null = null;

      try {
        const directionsService = new google.maps.DirectionsService();
        directionsResult = await new Promise<google.maps.DirectionsResult>((resolve, reject) => {
          directionsService.route(
            {
              origin: toSdkLocation(originRef.current),
              destination: toSdkLocation(destinationRef.current),
              waypoints: validStops.map((s) => ({ location: toSdkLocation(s), stopover: true })),
              travelMode: google.maps.TravelMode.DRIVING,
            },
            (result, status) => {
              if (status === 'OK' && result) resolve(result);
              else reject(new Error(`Directions status: ${status}`));
            }
          );
        });

        const route = directionsResult.routes[0];
        let totalMeters = 0;
        let totalDurationSeconds = 0;
        route.legs.forEach((leg) => {
          totalMeters += leg.distance?.value || 0;
          totalDurationSeconds += leg.duration?.value || 0;
        });

        outboundKm = Math.round((totalMeters / 1000) * 100) / 100;
        outboundDurationMinutes = Math.round(totalDurationSeconds / 60);

        if (tripType === 'return') {
          returnKm = outboundKm;
          returnDurationMinutes = outboundDurationMinutes;
        }
      } catch (err) {
        // Fallback: Haversine distance estimate with 1.25x road factor
        const lat1 = originRef.current.lat || 39.4699;
        const lng1 = originRef.current.lng || -0.3763;
        const lat2 = destinationRef.current.lat || 40.4168;
        const lng2 = destinationRef.current.lng || -3.7038;
        const R = 6371;
        const dLat = ((lat2 - lat1) * Math.PI) / 180;
        const dLng = ((lng2 - lng1) * Math.PI) / 180;
        const a =
          Math.sin(dLat / 2) * Math.sin(dLat / 2) +
          Math.cos((lat1 * Math.PI) / 180) *
            Math.cos((lat2 * Math.PI) / 180) *
            Math.sin(dLng / 2) *
            Math.sin(dLng / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        const straightKm = R * c;
        outboundKm = Math.max(5, Math.round(straightKm * 1.25 * 100) / 100);
        outboundDurationMinutes = Math.round((outboundKm / 80) * 60);
        returnKm = tripType === 'return' ? outboundKm : 0;
        returnDurationMinutes = tripType === 'return' ? outboundDurationMinutes : 0;
      }

      if (!cancelled) {
        clearMapOverlays();
        const route = directionsResult?.routes?.[0];
        if (route && route.overview_path && route.overview_path.length > 0) {
          const polyline = new google.maps.Polyline({
            path: route.overview_path,
            strokeColor: '#FF5C00',
            strokeWeight: 5,
            strokeOpacity: 0.92,
            map,
          });
          polylinesRef.current = [polyline];

          if (markerLib && route.legs && route.legs.length > 0) {
            const firstLeg = route.legs[0];
            const lastLeg = route.legs[route.legs.length - 1];
            const newMarkers: google.maps.marker.AdvancedMarkerElement[] = [];

            if (firstLeg.start_location) {
              const startPin = new markerLib.PinElement({
                background: '#0D0D0F',
                borderColor: '#FFFFFF',
                glyphColor: '#FFFFFF',
                glyphText: 'A',
              });
              newMarkers.push(
                new markerLib.AdvancedMarkerElement({
                  map,
                  position: firstLeg.start_location,
                  title: originRef.current.address,
                  content: startPin,
                })
              );
            }

            if (lastLeg.end_location) {
              const endPin = new markerLib.PinElement({
                background: '#FF5C00',
                borderColor: '#0D0D0F',
                glyphColor: '#FFFFFF',
                glyphText: 'B',
              });
              newMarkers.push(
                new markerLib.AdvancedMarkerElement({
                  map,
                  position: lastLeg.end_location,
                  title: destinationRef.current.address,
                  content: endPin,
                })
              );
            }

            markersRef.current = newMarkers;
          }

          if (route.bounds) {
            map.fitBounds(route.bounds, 48);
          }
        }
      }

      const computeSingleLeg = async (
        fromLoc: string | google.maps.LatLngLiteral,
        toLoc: string | google.maps.LatLngLiteral,
        fromFallback?: { lat?: number; lng?: number },
        toFallback?: { lat?: number; lng?: number }
      ): Promise<{ km: number; minutes: number }> => {
        try {
          const ds = new google.maps.DirectionsService();
          const res = await new Promise<google.maps.DirectionsResult>((resolve, reject) => {
            ds.route(
              { origin: fromLoc, destination: toLoc, travelMode: google.maps.TravelMode.DRIVING },
              (result, status) => {
                if (status === 'OK' && result) resolve(result);
                else reject(new Error(`Directions status: ${status}`));
              }
            );
          });
          const leg = res.routes[0]?.legs[0];
          const meters = leg?.distance?.value || 0;
          const seconds = leg?.duration?.value || 0;
          return {
            km: Math.round((meters / 1000) * 100) / 100,
            minutes: Math.round(seconds / 60),
          };
        } catch {
          if (
            fromFallback?.lat != null &&
            fromFallback?.lng != null &&
            toFallback?.lat != null &&
            toFallback?.lng != null
          ) {
            const R = 6371;
            const dLat = ((toFallback.lat - fromFallback.lat) * Math.PI) / 180;
            const dLng = ((toFallback.lng - fromFallback.lng) * Math.PI) / 180;
            const a =
              Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos((fromFallback.lat * Math.PI) / 180) *
                Math.cos((toFallback.lat * Math.PI) / 180) *
                Math.sin(dLng / 2) *
                Math.sin(dLng / 2);
            const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
            const km = Math.round(R * c * 1.25 * 100) / 100;
            return { km, minutes: Math.round((km / 80) * 60) };
          }
          return { km: 0, minutes: 0 };
        }
      };

      // Calculate empty/positioning deadhead legs from Parking / Depot if enabled
      let deadheadOutboundKm = 0;
      let deadheadOutboundMin = 0;
      let deadheadReturnKm = 0;
      let deadheadReturnMin = 0;

      const activeDepot = depotRef.current;
      const hasDepotCoords =
        activeDepot?.depotEnabled &&
        activeDepot.depotLat !== null &&
        activeDepot.depotLng !== null &&
        Number.isFinite(Number(activeDepot.depotLat)) &&
        Number.isFinite(Number(activeDepot.depotLng));
      const hasDepotLoc = hasDepotCoords || Boolean(activeDepot?.depotEnabled && activeDepot?.depotAddress?.trim());

      if (hasDepotLoc && activeDepot) {
        const depotLoc: string | google.maps.LatLngLiteral = hasDepotCoords
          ? { lat: Number(activeDepot.depotLat), lng: Number(activeDepot.depotLng) }
          : activeDepot.depotAddress.trim();
        const depotFallback = hasDepotCoords
          ? { lat: Number(activeDepot.depotLat), lng: Number(activeDepot.depotLng) }
          : undefined;
        const firstLegStart = directionsResult?.routes?.[0]?.legs?.[0]?.start_location;
        const lastLegEnd =
          directionsResult?.routes?.[0]?.legs?.[directionsResult.routes[0].legs.length - 1]
            ?.end_location;
        const pickupFallback = firstLegStart
          ? { lat: firstLegStart.lat(), lng: firstLegStart.lng() }
          : { lat: originRef.current.lat, lng: originRef.current.lng };
        const destFallback = lastLegEnd
          ? { lat: lastLegEnd.lat(), lng: lastLegEnd.lng() }
          : { lat: destinationRef.current.lat, lng: destinationRef.current.lng };

        const needOut =
          tripType === 'return'
            ? Boolean(activeDepot.returnDeadheadOutbound)
            : Boolean(activeDepot.oneWayDeadheadOutbound);
        const needRet =
          tripType === 'return'
            ? Boolean(activeDepot.returnDeadheadReturn)
            : Boolean(activeDepot.oneWayDeadheadReturn);

        const [outLeg, retLeg] = await Promise.all([
          needOut
            ? computeSingleLeg(depotLoc, toSdkLocation(originRef.current), depotFallback, pickupFallback)
            : Promise.resolve({ km: 0, minutes: 0 }),
          needRet
            ? computeSingleLeg(
                tripType === 'return'
                  ? toSdkLocation(originRef.current)
                  : toSdkLocation(destinationRef.current),
                depotLoc,
                tripType === 'return' ? pickupFallback : destFallback,
                depotFallback
              )
            : Promise.resolve({ km: 0, minutes: 0 }),
        ]);

        deadheadOutboundKm = outLeg.km;
        deadheadOutboundMin = outLeg.minutes;
        deadheadReturnKm = retLeg.km;
        deadheadReturnMin = retLeg.minutes;
      }

      const deadheadKm = Math.round((deadheadOutboundKm + deadheadReturnKm) * 100) / 100;
      const deadheadDurationMinutes = deadheadOutboundMin + deadheadReturnMin;

      return {
        outboundKm,
        returnKm,
        totalKm: Math.round((outboundKm + returnKm) * 100) / 100,
        durationMinutes: outboundDurationMinutes + returnDurationMinutes,
        outboundDurationMinutes,
        returnDurationMinutes,
        deadheadOutboundKm,
        deadheadReturnKm,
        deadheadKm,
        deadheadDurationMinutes,
      };
    };

    const reusesInFlight = inFlightRef.current?.key === requestKey;
    const promise =
      reusesInFlight && inFlightRef.current
        ? inFlightRef.current.promise
        : executeComputation();

    if (!reusesInFlight) {
      inFlightRef.current = { key: requestKey, promise };
    }

    onStatusRef.current({ loading: true, error: null, summary: null });

    promise
      .then((res) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) inFlightRef.current = null;
        lastFetchedKeyRef.current = requestKey;
        onResultRef.current(res);
        onStatusRef.current({ loading: false, error: null, summary: res });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) inFlightRef.current = null;
        lastFetchedKeyRef.current = requestKey;
        clearMapOverlays();
        const message =
          err instanceof Error ? err.message : 'Unable to compute driving route via Google Maps.';
        if (
          message.includes('RESOURCE_EXHAUSTED') ||
          message.includes('OVER_QUERY_LIMIT') ||
          message.includes('429')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onResultRef.current(null);
        onStatusRef.current({ loading: false, error: message, summary: null });
      });

    return () => {
      cancelled = true;
    };
  }, [tripType, routesLib, markerLib, map, originKey, destinationKey, stopsKey, depotKey, retryToken]);

  useEffect(() => {
    return () => {
      clearMapOverlays();
    };
  }, []);

  return null;
};

export const RouteMapPreview: React.FC<RouteMapPreviewProps> = ({
  tripType,
  origin,
  destination,
  stops,
  depot,
  onRouteComputed,
  onRouteError,
  labels,
}) => {
  const [retryToken, setRetryToken] = useState(0);
  const [status, setStatus] = useState<{
    loading: boolean;
    error: string | null;
    summary: ComputedRouteResult | null;
  }>({ loading: false, error: null, summary: null });

  const handleStatus = (next: {
    loading: boolean;
    error: string | null;
    summary: ComputedRouteResult | null;
  }) => {
    setStatus(next);
    onRouteError?.(next.error);
  };

  return (
    <div className="ar-glass rounded-[26px] overflow-hidden flex flex-col">
      <div className="h-[280px] sm:h-[320px] lg:h-[360px] w-full relative bg-[#16100D]">
        <GoogleMap
          mapId="DEMO_MAP_ID"
          defaultCenter={VALENCIA_CENTER}
          defaultZoom={6}
          gestureHandling="greedy"
          streetViewControl={false}
          mapTypeControl={false}
          fullscreenControl={false}
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          style={{ width: '100%', height: '100%' }}
        >
          <RouteCalculatorLayer
            tripType={tripType}
            origin={origin}
            destination={destination}
            stops={stops}
            depot={depot}
            retryToken={retryToken}
            onResult={onRouteComputed}
            onStatus={handleStatus}
          />
        </GoogleMap>

        {status.loading && (
          <div className="absolute inset-0 bg-[#0A0706]/70 backdrop-blur-[2px] flex items-center justify-center p-4">
            <div className="bg-[#18110D]/95 border border-white/[0.12] rounded-xl px-4 py-3 shadow-xl flex items-center gap-2.5 text-sm font-medium text-white">
              <Loader2 className="w-4 h-4 text-[#FF6B1A] animate-spin" />
              <span>{labels.calculatingRoute}</span>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Route Status Strip (NO price breakdown on booking form!) */}
      <div className="px-4 py-3.5 border-t border-white/[0.08] bg-[#140E0B]/90">
        {tripType === 'valencia_tour' ? (
          <div className="flex items-center justify-between text-xs text-neutral-300">
            <span className="font-semibold text-white">Valencia, Spain</span>
            <span>City &amp; Metropolitan Excursion Area</span>
          </div>
        ) : status.error ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 text-xs text-red-300"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-red-200">{labels.routeErrorTitle}</p>
                <p className="text-red-300/90 mt-0.5">{status.error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setRetryToken((t) => t + 1)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-[#FF7526] to-[#E04A00] text-white font-medium rounded-lg hover:opacity-95 transition-opacity cursor-pointer shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {labels.retryRoute}
            </button>
          </div>
        ) : status.summary ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-medium text-neutral-300">
              <Navigation className="w-3.5 h-3.5 text-[#FF7A2E]" />
              <span>{labels.routeReady}</span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
              {tripType === 'return' ? (
                <>
                  <span className="text-neutral-400">
                    {labels.outboundDistance}:{' '}
                    <strong className="text-white">{status.summary.outboundKm.toFixed(1)} km</strong>
                  </span>
                  <span aria-hidden="true" className="text-white/20">
                    ·
                  </span>
                  <span className="text-neutral-400">
                    {labels.returnDistance}:{' '}
                    <strong className="text-white">{status.summary.returnKm.toFixed(1)} km</strong>
                  </span>
                  <span aria-hidden="true" className="text-white/20">
                    ·
                  </span>
                  <span className="text-white font-semibold">
                    {labels.totalDistance}:{' '}
                    <span className="font-mono text-[#FF7A2E]">
                      {status.summary.totalKm.toFixed(1)} km
                    </span>
                  </span>
                </>
              ) : (
                <span className="text-white font-semibold">
                  {labels.totalDistance}:{' '}
                  <span className="text-[#FF7A2E]">
                    {status.summary.totalKm.toFixed(1)} km
                  </span>
                </span>
              )}
              {status.summary.deadheadKm > 0 && (
                <>
                  <span aria-hidden="true" className="text-white/20">
                    ·
                  </span>
                  <span className="text-amber-300 font-semibold">
                    +{status.summary.deadheadKm.toFixed(1)} km parking
                  </span>
                </>
              )}
            </div>
          </div>
        ) : (
          <p className="text-xs text-neutral-400">{labels.enterAddressesPrompt}</p>
        )}
      </div>
    </div>
  );
};
