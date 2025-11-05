/**
 * Offline path validation algorithm
 * 
 * Validates if user's current location is "on path" for a trek.
 * Uses Haversine formula to compute distance from user to nearest point on the path polyline.
 * 
 * Algorithm:
 * 1. Check if user is within bounding box of start/end coordinates
 * 2. If yes, compute distance to nearest point on polyline
 * 3. If distance < threshold (default 100m), user is "on path"
 */

export interface Coordinate {
  lat: number;
  lng: number;
}

export interface PathBounds {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

/**
 * Calculate distance between two coordinates using Haversine formula
 * Returns distance in meters
 */
export function haversineDistance(coord1: Coordinate, coord2: Coordinate): number {
  const R = 6371000; // Earth's radius in meters
  const dLat = toRad(coord2.lat - coord1.lat);
  const dLng = toRad(coord2.lng - coord1.lng);
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(coord1.lat)) *
      Math.cos(toRad(coord2.lat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Calculate bounding box for path (start/end coordinates)
 */
export function calculateBounds(start: Coordinate, end: Coordinate): PathBounds {
  return {
    minLat: Math.min(start.lat, end.lat),
    maxLat: Math.max(start.lat, end.lat),
    minLng: Math.min(start.lng, end.lng),
    maxLng: Math.max(start.lng, end.lng),
  };
}

/**
 * Check if coordinate is within bounding box
 */
export function isInBounds(coord: Coordinate, bounds: PathBounds): boolean {
  return (
    coord.lat >= bounds.minLat &&
    coord.lat <= bounds.maxLat &&
    coord.lng >= bounds.minLng &&
    coord.lng <= bounds.maxLng
  );
}

/**
 * Calculate distance from point to line segment
 * Returns distance in meters
 */
export function distanceToLineSegment(
  point: Coordinate,
  lineStart: Coordinate,
  lineEnd: Coordinate
): number {
  const A = point.lat - lineStart.lat;
  const B = point.lng - lineStart.lng;
  const C = lineEnd.lat - lineStart.lat;
  const D = lineEnd.lng - lineStart.lng;

  const dot = A * C + B * D;
  const lenSq = C * C + D * D;
  let param = -1;

  if (lenSq !== 0) {
    param = dot / lenSq;
  }

  let xx: number;
  let yy: number;

  if (param < 0) {
    xx = lineStart.lat;
    yy = lineStart.lng;
  } else if (param > 1) {
    xx = lineEnd.lat;
    yy = lineEnd.lng;
  } else {
    xx = lineStart.lat + param * C;
    yy = lineStart.lng + param * D;
  }

  return haversineDistance(point, { lat: xx, lng: yy });
}

/**
 * Check if user is on path
 * 
 * @param userCoord User's current location
 * @param start Start coordinate of trek
 * @param end End coordinate of trek
 * @param pathCoordinates Optional polyline coordinates
 * @param threshold Distance threshold in meters (default 100m)
 * @returns true if user is within threshold distance of path
 */
export function isOnPath(
  userCoord: Coordinate,
  start: Coordinate,
  end: Coordinate,
  pathCoordinates?: Coordinate[],
  threshold: number = 100
): boolean {
  // First check bounding box (quick filter)
  const bounds = calculateBounds(start, end);
  if (!isInBounds(userCoord, bounds)) {
    return false;
  }

  // If path coordinates provided, check distance to polyline
  if (pathCoordinates && pathCoordinates.length > 0) {
    let minDistance = Infinity;

    // Check distance to each segment of the polyline
    for (let i = 0; i < pathCoordinates.length - 1; i++) {
      const distance = distanceToLineSegment(
        userCoord,
        pathCoordinates[i],
        pathCoordinates[i + 1]
      );
      minDistance = Math.min(minDistance, distance);
    }

    return minDistance <= threshold;
  }

  // If no polyline, check distance to start and end points
  const distanceToStart = haversineDistance(userCoord, start);
  const distanceToEnd = haversineDistance(userCoord, end);

  // User is on path if within threshold of either start or end
  // Or if roughly on the straight line between start and end
  if (distanceToStart <= threshold || distanceToEnd <= threshold) {
    return true;
  }

  // Check distance to line segment between start and end
  const distanceToSegment = distanceToLineSegment(userCoord, start, end);
  return distanceToSegment <= threshold;
}

