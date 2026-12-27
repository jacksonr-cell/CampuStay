const EARTH_RADIUS_METERS = 6_371_000;

export interface RadarPoint {
  x: number;
  y: number;
  distanceMeters: number;
  bearingRadians: number;
  clamped: boolean;
}

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function haversineDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_METERS * c);
}

/**
 * Returns compass bearing in radians (0 = North, PI/2 = East, PI = South, 3PI/2 = West).
 */
export function calculateBearingRadians(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const phi1 = toRadians(lat1);
  const phi2 = toRadians(lat2);
  const deltaLambda = toRadians(lng2 - lng1);
  const y = Math.sin(deltaLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(deltaLambda);
  const raw = Math.atan2(y, x);
  return (raw + 2 * Math.PI) % (2 * Math.PI);
}

/**
 * Projects a target lat/lng coordinate onto a 2D radar plane centered on originLat/originLng.
 * Screen coordinates use +X = East, +Y = South.
 */
export function projectToRadarOffset(
  originLat: number,
  originLng: number,
  targetLat: number,
  targetLng: number,
  maxRadiusPx = 186,
  maxDistanceMeters = 1400,
  minRadiusPx = 56
): RadarPoint {
  const validCoords =
    Number.isFinite(originLat) &&
    Number.isFinite(originLng) &&
    Number.isFinite(targetLat) &&
    Number.isFinite(targetLng);

  if (!validCoords) {
    return { x: 0, y: -minRadiusPx, distanceMeters: 0, bearingRadians: 0, clamped: true };
  }

  const distanceMeters = haversineDistanceMeters(originLat, originLng, targetLat, targetLng);
  const bearingRadians = calculateBearingRadians(originLat, originLng, targetLat, targetLng);

  const clamped = distanceMeters > maxDistanceMeters;
  const scaled =
    distanceMeters === 0
      ? 0
      : Math.max(
          minRadiusPx,
          Math.min(maxRadiusPx, (distanceMeters / maxDistanceMeters) * maxRadiusPx)
        );

  const x = Math.round(Math.sin(bearingRadians) * scaled);
  const y = Math.round(-Math.cos(bearingRadians) * scaled);

  return { x, y, distanceMeters, bearingRadians, clamped };
}
