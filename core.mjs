export const EARTH_RADIUS_M = 6_371_000;

export function haversineMeters(a, b) {
  if (!isValidPosition(a) || !isValidPosition(b)) return 0;
  const rad = Math.PI / 180;
  const lat1 = a.latitude * rad;
  const lat2 = b.latitude * rad;
  const dLat = (b.latitude - a.latitude) * rad;
  const dLon = (b.longitude - a.longitude) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function isValidPosition(point) {
  return Boolean(point && Number.isFinite(point.latitude) && Number.isFinite(point.longitude)
    && point.latitude >= -90 && point.latitude <= 90
    && point.longitude >= -180 && point.longitude <= 180);
}

export function normalizeCar(input, nowYear = new Date().getFullYear()) {
  const make = String(input?.make ?? '').trim().slice(0, 40);
  const model = String(input?.model ?? '').trim().slice(0, 50);
  const rawYear = String(input?.year ?? '').trim();
  const year = rawYear ? Number(rawYear) : null;
  const color = String(input?.color ?? '').trim().slice(0, 30);
  if (!make || !model) throw new Error('Enter both a make and model.');
  if (rawYear && (!Number.isInteger(year) || year < 1886 || year > nowYear + 1)) {
    throw new Error('Enter a valid model year.');
  }
  return { make, model, year, color };
}

// Drop inaccurate GPS fixes and implausible jumps rather than drawing invented roads.
export function acceptGpsFix(previous, fix, { maxAccuracyM = 50, maxSpeedMps = 55 } = {}) {
  const point = {
    latitude: Number(fix?.latitude),
    longitude: Number(fix?.longitude),
    accuracy: Number(fix?.accuracy),
    timestamp: Number(fix?.timestamp)
  };
  if (!isValidPosition(point) || !Number.isFinite(point.accuracy) || point.accuracy < 0 || point.accuracy > maxAccuracyM) {
    return { accepted: false, reason: 'accuracy' };
  }
  if (!Number.isFinite(point.timestamp) || point.timestamp <= 0) return { accepted: false, reason: 'timestamp' };
  if (previous) {
    if (point.timestamp <= previous.timestamp) return { accepted: false, reason: 'timestamp' };
    const elapsedSeconds = (point.timestamp - previous.timestamp) / 1000;
    if (haversineMeters(previous, point) / elapsedSeconds > maxSpeedMps) return { accepted: false, reason: 'jump' };
  }
  return { accepted: true, point };
}

export function tripDistanceMeters(points = []) {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) total += haversineMeters(points[i - 1], points[i]);
  return total;
}

// Coordinates are plotted relative to one another; this is a route sketch, not a geographic map.
export function routePolyline(points = [], width = 320, height = 180, padding = 18) {
  if (!Array.isArray(points) || points.length < 2 || !points.every(isValidPosition)) return '';
  const lats = points.map(p => p.latitude);
  const lons = points.map(p => p.longitude);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLon = Math.min(...lons), maxLon = Math.max(...lons);
  const spanX = maxLon - minLon || 1e-9;
  const spanY = maxLat - minLat || 1e-9;
  const scale = Math.min((width - padding * 2) / spanX, (height - padding * 2) / spanY);
  const usedW = spanX * scale, usedH = spanY * scale;
  const offsetX = (width - usedW) / 2, offsetY = (height - usedH) / 2;
  return points.map(p => {
    const x = offsetX + (p.longitude - minLon) * scale;
    const y = height - offsetY - (p.latitude - minLat) * scale;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
}
