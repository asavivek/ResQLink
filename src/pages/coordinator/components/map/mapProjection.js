/**
 * Geographic bounds covering the Chennai pilot response corridor
 * (Velachery, Adyar, Mylapore, T. Nagar, Anna Nagar).
 */
export const CHENNAI_MAP_BOUNDS = {
  minLat: 12.97,
  maxLat: 13.095,
  minLng: 80.195,
  maxLng: 80.28,
};

export const CHENNAI_ZONE_LABELS = [
  { name: 'Anna Nagar', coordinates: { lat: 13.085, lng: 80.21 } },
  { name: 'T. Nagar', coordinates: { lat: 13.0418, lng: 80.2341 } },
  { name: 'Mylapore', coordinates: { lat: 13.0368, lng: 80.2676 } },
  { name: 'Adyar', coordinates: { lat: 13.004, lng: 80.256 } },
  { name: 'Velachery', coordinates: { lat: 12.9815, lng: 80.218 } },
];

/**
 * Projects a WGS84 { lat, lng } coordinate into clamped percentage { x, y }
 * positions (0..100) for rendering pins in the coordinate fallback view.
 */
export function projectChennaiCoordinates(coordinates, bounds = CHENNAI_MAP_BOUNDS) {
  if (
    !coordinates ||
    typeof coordinates.lat !== 'number' ||
    typeof coordinates.lng !== 'number'
  ) {
    return { x: 50, y: 50 };
  }

  const lngSpan = bounds.maxLng - bounds.minLng;
  const latSpan = bounds.maxLat - bounds.minLat;

  const rawX = ((coordinates.lng - bounds.minLng) / lngSpan) * 100;
  const rawY = ((bounds.maxLat - coordinates.lat) / latSpan) * 100;

  return {
    x: Math.min(94, Math.max(6, Number(rawX.toFixed(2)))),
    y: Math.min(92, Math.max(8, Number(rawY.toFixed(2)))),
  };
}

/**
 * Builds GeoJSON LineStrings connecting active emergencies to assigned volunteers.
 */
export function buildDispatchRoutesGeoJson(emergencies = [], volunteers = []) {
  const volunteerById = Object.fromEntries(volunteers.map((v) => [v.id, v]));

  const features = emergencies
    .filter((item) => {
      if (item.status === 'RESOLVED' || !item.coordinates || !item.assignedVolunteer?.id) {
        return false;
      }
      const vol = volunteerById[item.assignedVolunteer.id];
      return Boolean(vol?.coordinates);
    })
    .map((item) => {
      const vol = volunteerById[item.assignedVolunteer.id];
      return {
        type: 'Feature',
        properties: {
          emergencyId: item.id,
          volunteerId: vol.id,
        },
        geometry: {
          type: 'LineString',
          coordinates: [
            [vol.coordinates.lng, vol.coordinates.lat],
            [item.coordinates.lng, item.coordinates.lat],
          ],
        },
      };
    });

  return {
    type: 'FeatureCollection',
    features,
  };
}
