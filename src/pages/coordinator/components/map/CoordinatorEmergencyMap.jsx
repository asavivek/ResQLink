import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Compass, Info, UserCheck, ZoomIn, ZoomOut } from 'lucide-react';
import { locationService } from '../../../../services/locationService';
import {
  buildDispatchRoutesGeoJson,
  CHENNAI_ZONE_LABELS,
  projectChennaiCoordinates,
} from './mapProjection';

const CHENNAI_CENTER = [80.245, 13.025];
const ROUTE_SOURCE_ID = 'coordinator-dispatch-routes';
const ROUTE_LAYER_ID = 'coordinator-dispatch-routes-layer';

const NEED_PIN_STYLES = {
  CRITICAL: 'bg-rescue-red border-2 border-white',
  HIGH: 'bg-amber border-2 border-white',
  MEDIUM: 'bg-sun border-2 border-ink-900 text-ink-900',
  NORMAL: 'bg-leaf border-2 border-white',
};

const VOLUNTEER_PIN_STYLES = {
  AVAILABLE: 'bg-leaf border-2 border-white',
  EN_ROUTE: 'bg-sky border-2 border-white',
  ON_SITE: 'bg-teal border-2 border-white',
  OFF_DUTY: 'bg-ink-500 border-2 border-white',
};

function createMarkerButton({ label, className, badgeText, onClick }) {
  const el = document.createElement('button');
  el.type = 'button';
  el.setAttribute('aria-label', label);
  el.title = label;
  el.className = `flex items-center justify-center rounded-full font-mono text-14 font-bold text-white shadow-soft transition-transform hover:scale-110 cursor-pointer ${className}`;
  el.style.width = '30px';
  el.style.height = '30px';
  el.textContent = badgeText;
  el.addEventListener('click', (e) => {
    e.stopPropagation();
    onClick();
  });
  return el;
}

/**
 * Multi-incident and multi-volunteer Coordinator Map.
 * Reuses locationService.buildMapStyleUrl() (VITE_MAP_NAME, VITE_AWS_REGION, VITE_MAP_API_KEY)
 * for live Amazon Location Service tiles via MapLibre GL JS, and preserves a Chennai
 * coordinate fallback preview whenever live AWS map credentials are absent or unavailable.
 */
export function CoordinatorEmergencyMap({
  emergencies = [],
  volunteers = [],
  layers,
  selectedItem,
  onSelectItem,
}) {
  const styleUrl = locationService.buildMapStyleUrl();
  const [mapLoadError, setMapLoadError] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [zoom, setZoom] = useState(1);

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);
  const onSelectRef = useRef(onSelectItem);
  onSelectRef.current = onSelectItem;

  const useLiveAwsMap = Boolean(styleUrl && !mapLoadError);

  const visibleEmergencies = useMemo(
    () => emergencies.filter((item) => !(layers.hideResolved && item.status === 'RESOLVED')),
    [emergencies, layers.hideResolved]
  );

  // Initialize live Amazon Location MapLibre GL instance when styleUrl is configured
  useEffect(() => {
    if (!useLiveAwsMap || !mapContainerRef.current) return undefined;

    let cancelled = false;
    let map = null;

    async function initMap() {
      try {
        const { Map: MapLibreMap, Marker, NavigationControl } = await import('maplibre-gl');
        await import('maplibre-gl/dist/maplibre-gl.css');
        if (cancelled || !mapContainerRef.current) return;

        map = new MapLibreMap({
          container: mapContainerRef.current,
          style: styleUrl,
          center: CHENNAI_CENTER,
          zoom: 11.4,
        });

        map.addControl(new NavigationControl({ showCompass: true }), 'top-right');
        mapInstanceRef.current = { map, Marker };

        map.on('load', () => {
          if (cancelled) return;
          map.addSource(ROUTE_SOURCE_ID, {
            type: 'geojson',
            data: { type: 'FeatureCollection', features: [] },
          });
          map.addLayer({
            id: ROUTE_LAYER_ID,
            type: 'line',
            source: ROUTE_SOURCE_ID,
            paint: {
              'line-color': '#0B72B9',
              'line-width': 2.5,
              'line-dasharray': [2, 2],
            },
          });
          setMapReady(true);
        });

        map.on('error', () => {
          if (!cancelled) setMapLoadError(true);
        });
      } catch {
        if (!cancelled) setMapLoadError(true);
      }
    }

    initMap();

    return () => {
      cancelled = true;
      setMapReady(false);
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      if (map) map.remove();
      mapInstanceRef.current = null;
    };
  }, [styleUrl, useLiveAwsMap]);

  // Sync markers and GeoJSON dispatch lines onto MapLibre
  useEffect(() => {
    const holder = mapInstanceRef.current;
    if (!holder || !mapReady) return;
    const { map, Marker } = holder;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    if (layers.showNeeds) {
      for (const item of visibleEmergencies) {
        if (!item.coordinates) continue;
        const isSelected = selectedItem?.kind === 'need' && selectedItem?.data?.id === item.id;
        const pinStyle =
          item.status === 'RESOLVED'
            ? 'bg-leaf border-2 border-white'
            : NEED_PIN_STYLES[item.priority] || NEED_PIN_STYLES.HIGH;
        const el = createMarkerButton({
          label: `Incident ${item.id}: ${item.locality}`,
          className: `${pinStyle} ${isSelected ? 'scale-125' : ''}`,
          badgeText: '!',
          onClick: () => onSelectRef.current?.({ kind: 'need', data: item }),
        });

        const marker = new Marker({ element: el })
          .setLngLat([item.coordinates.lng, item.coordinates.lat])
          .addTo(map);
        markersRef.current.push(marker);
      }
    }

    if (layers.showVolunteers) {
      for (const vol of volunteers) {
        if (!vol.coordinates) continue;
        const isSelected =
          selectedItem?.kind === 'volunteer' && selectedItem?.data?.id === vol.id;
        const pinStyle = VOLUNTEER_PIN_STYLES[vol.status] || VOLUNTEER_PIN_STYLES.OFF_DUTY;
        const initials = vol.name
          .split(' ')
          .map((p) => p[0])
          .join('')
          .slice(0, 2);
        const el = createMarkerButton({
          label: `Volunteer ${vol.name}: ${vol.status}`,
          className: `${pinStyle} ${isSelected ? 'scale-125' : ''}`,
          badgeText: initials,
          onClick: () => onSelectRef.current?.({ kind: 'volunteer', data: vol }),
        });

        const marker = new Marker({ element: el })
          .setLngLat([vol.coordinates.lng, vol.coordinates.lat])
          .addTo(map);
        markersRef.current.push(marker);
      }
    }

    const source = map.getSource(ROUTE_SOURCE_ID);
    if (source) {
      source.setData(
        layers.showRoutes
          ? buildDispatchRoutesGeoJson(visibleEmergencies, volunteers)
          : { type: 'FeatureCollection', features: [] }
      );
    }
  }, [layers, mapReady, selectedItem, visibleEmergencies, volunteers]);

  const volunteerById = Object.fromEntries(volunteers.map((v) => [v.id, v]));

  return (
    <div className="relative flex h-[520px] flex-col overflow-hidden rounded border border-border bg-ink-900">
      {/* Header Bar */}
      <div className="z-10 flex flex-wrap items-center justify-between gap-2 border-b border-ink-700 bg-ink-900 px-4 py-2.5 text-14 text-white">
        <div className="flex items-center gap-2">
          <Compass className="h-4 w-4 text-sky" aria-hidden="true" />
          <span className="font-heading font-bold">
            {useLiveAwsMap ? 'Amazon Location Service Map' : 'Chennai Coordinate Fallback View'}
          </span>
          <span
            className={`rounded-xs px-2 py-0.5 font-mono text-14 font-semibold ${
              useLiveAwsMap ? 'bg-leaf text-white' : 'bg-ink-800 text-paper-200'
            }`}
          >
            {useLiveAwsMap ? 'Live AWS Map' : 'Offline Fallback'}
          </span>
        </div>

        {!useLiveAwsMap && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(1, Number((z - 0.2).toFixed(1))))}
              aria-label="Zoom out map"
              className="rounded p-1.5 text-paper-200 hover:bg-ink-800 hover:text-white"
            >
              <ZoomOut className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="w-12 text-center font-mono text-14 text-paper-200">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.2).toFixed(1))))}
              aria-label="Zoom in map"
              className="rounded p-1.5 text-paper-200 hover:bg-ink-800 hover:text-white"
            >
              <ZoomIn className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {!useLiveAwsMap && (
        <div className="z-10 flex items-center gap-2 border-b border-ink-700 bg-ink-800 px-4 py-2 text-14 text-paper-200">
          <Info className="h-4 w-4 shrink-0 text-sky" aria-hidden="true" />
          <span>
            {mapLoadError
              ? 'Could not load Amazon Location tiles. Showing coordinate fallback view.'
              : 'Configure VITE_MAP_NAME, VITE_AWS_REGION, and VITE_MAP_API_KEY in .env for live Amazon Location tiles.'}
          </span>
        </div>
      )}

      {useLiveAwsMap ? (
        <div
          ref={mapContainerRef}
          data-testid="coordinator-maplibre-container"
          className="relative flex-1 w-full bg-paper"
        />
      ) : (
        <div
          data-testid="coordinator-fallback-map"
          className="relative flex-1 overflow-auto bg-ink-900"
        >
          <div
            className="relative h-full min-h-[430px] w-full origin-center transition-transform duration-200"
            style={{ transform: `scale(${zoom})` }}
          >
            {/* Coordinate Grid Backdrop */}
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <defs>
                <pattern id="coordGridPattern" width="48" height="48" patternUnits="userSpaceOnUse">
                  <path
                    d="M 48 0 L 0 0 0 48"
                    fill="none"
                    stroke="rgba(91, 107, 126, 0.28)"
                    strokeWidth="1"
                  />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#coordGridPattern)" />
            </svg>
            {/* Chennai Zone Labels */}
            {CHENNAI_ZONE_LABELS.map((zone) => {
              const pos = projectChennaiCoordinates(zone.coordinates);
              return (
                <div
                  key={zone.name}
                  style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 font-mono text-14 font-bold uppercase tracking-widest text-ink-500"
                >
                  {zone.name}
                </div>
              );
            })}

            {/* Dispatch Lines */}
            {layers.showRoutes && (
              <svg className="pointer-events-none absolute inset-0 h-full w-full">
                {visibleEmergencies.map((item) => {
                  if (
                    item.status === 'RESOLVED' ||
                    !item.coordinates ||
                    !item.assignedVolunteer?.id
                  ) {
                    return null;
                  }
                  const vol = volunteerById[item.assignedVolunteer.id];
                  if (!vol?.coordinates) return null;

                  const start = projectChennaiCoordinates(vol.coordinates);
                  const end = projectChennaiCoordinates(item.coordinates);

                  return (
                    <line
                      key={`${item.id}-${vol.id}`}
                      x1={`${start.x}%`}
                      y1={`${start.y}%`}
                      x2={`${end.x}%`}
                      y2={`${end.y}%`}
                      stroke="#0B72B9"
                      strokeWidth="2.5"
                      strokeDasharray="6 4"
                    />
                  );
                })}
              </svg>
            )}

            {/* Emergency Pins */}
            {layers.showNeeds &&
              visibleEmergencies.map((item) => {
                if (!item.coordinates) return null;
                const pos = projectChennaiCoordinates(item.coordinates);
                const isSelected =
                  selectedItem?.kind === 'need' && selectedItem?.data?.id === item.id;
                const pinStyle =
                  item.status === 'RESOLVED'
                    ? 'bg-leaf border-2 border-white'
                    : NEED_PIN_STYLES[item.priority] || NEED_PIN_STYLES.HIGH;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectItem({ kind: 'need', data: item })}
                    style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                    title={`${item.id}: ${item.locality}`}
                    aria-label={`Incident ${item.id}: ${item.locality}`}
                    className={`group absolute -translate-x-1/2 -translate-y-1/2 rounded-full p-2 text-white shadow-soft transition hover:scale-110 ${pinStyle} ${
                      isSelected ? 'z-20 scale-125' : 'z-10'
                    }`}
                  >
                    <AlertCircle className="h-4 w-4" aria-hidden="true" />
                    <span className="pointer-events-none absolute left-1/2 top-full mt-1 hidden -translate-x-1/2 whitespace-nowrap rounded-xs bg-ink-800 px-2 py-0.5 font-mono text-14 text-white group-hover:block">
                      {item.id}
                    </span>
                  </button>
                );
              })}

            {/* Volunteer Pins */}
            {layers.showVolunteers &&
              volunteers.map((vol) => {
                if (!vol.coordinates) return null;
                const pos = projectChennaiCoordinates(vol.coordinates);
                const isSelected =
                  selectedItem?.kind === 'volunteer' && selectedItem?.data?.id === vol.id;
                const pinStyle =
                  VOLUNTEER_PIN_STYLES[vol.status] || VOLUNTEER_PIN_STYLES.OFF_DUTY;

                return (
                  <button
                    key={vol.id}
                    type="button"
                    onClick={() => onSelectItem({ kind: 'volunteer', data: vol })}
                    style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                    title={`${vol.name} (${vol.status})`}
                    aria-label={`Volunteer ${vol.name}: ${vol.status}`}
                    className={`group absolute -translate-x-1/2 -translate-y-1/2 rounded-full p-1.5 text-white shadow-soft transition hover:scale-110 ${pinStyle} ${
                      isSelected ? 'z-20 scale-125' : 'z-10'
                    }`}
                  >
                    <UserCheck className="h-4 w-4" aria-hidden="true" />
                    <span className="pointer-events-none absolute left-1/2 top-full mt-1 hidden -translate-x-1/2 whitespace-nowrap rounded-xs bg-ink-800 px-2 py-0.5 font-mono text-14 text-white group-hover:block">
                      {vol.name}
                    </span>
                  </button>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
}
