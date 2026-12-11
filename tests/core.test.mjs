import test from 'node:test';
import assert from 'node:assert/strict';
import { acceptGpsFix, haversineMeters, isValidPosition, normalizeCar, routePolyline, tripDistanceMeters } from '../core.mjs';

test('garage fields are trimmed, bounded, and model/year validated', () => {
  assert.deepEqual(normalizeCar({ make: ' Mazda ', model: ' MX-5 ', year: '2020', color: ' red ' }, 2026), { make: 'Mazda', model: 'MX-5', year: 2020, color: 'red' });
  assert.throws(() => normalizeCar({ make: '', model: 'Roadster' }), /make and model/);
  assert.throws(() => normalizeCar({ make: 'X', model: 'Y', year: '1885' }, 2026), /valid model year/);
  assert.throws(() => normalizeCar({ make: 'X', model: 'Y', year: '2028' }, 2026), /valid model year/);
  assert.equal(normalizeCar({ make: 'X'.repeat(70), model: 'Y' }).make.length, 40);
});

test('position validation rejects impossible coordinates', () => {
  assert.equal(isValidPosition({ latitude: -33.9, longitude: 18.4 }), true);
  assert.equal(isValidPosition({ latitude: 91, longitude: 0 }), false);
  assert.equal(isValidPosition({ latitude: 0, longitude: Infinity }), false);
});

test('haversine gives plausible Earth-surface distance', () => {
  const capeTown = { latitude: -33.9249, longitude: 18.4241 };
  const nearby = { latitude: -33.9349, longitude: 18.4241 };
  assert.ok(haversineMeters(capeTown, nearby) > 1100 && haversineMeters(capeTown, nearby) < 1120);
  assert.equal(haversineMeters(capeTown, capeTown), 0);
});

test('GPS filter keeps accurate chronological fixes and rejects bad fixes/jumps', () => {
  const first = { latitude: -33.9, longitude: 18.4, accuracy: 8, timestamp: 1_000 };
  assert.equal(acceptGpsFix(null, first).accepted, true);
  assert.equal(acceptGpsFix(first, { ...first, timestamp: 2_000, accuracy: 90 }).reason, 'accuracy');
  assert.equal(acceptGpsFix(first, { ...first, timestamp: 900 }).reason, 'timestamp');
  assert.equal(acceptGpsFix(first, { latitude: -33.8, longitude: 18.4, accuracy: 8, timestamp: 2_000 }).reason, 'jump');
  const next = { latitude: -33.9001, longitude: 18.4, accuracy: 9, timestamp: 10_000 };
  assert.equal(acceptGpsFix(first, next).accepted, true);
});

test('trip distance only sums recorded consecutive points', () => {
  const points = [{ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 0.01 }, { latitude: 0, longitude: 0.02 }];
  assert.ok(tripDistanceMeters(points) > 2200 && tripDistanceMeters(points) < 2230);
  assert.equal(tripDistanceMeters([]), 0);
  assert.equal(tripDistanceMeters([points[0]]), 0);
});

test('route sketch is bounded, deterministic, and absent for fewer than two fixes', () => {
  const points = [{ latitude: -33.9, longitude: 18.4 }, { latitude: -33.91, longitude: 18.42 }];
  const line = routePolyline(points);
  assert.match(line, /^\d+\.\d+,\d+\.\d+ \d+\.\d+,\d+\.\d+$/);
  assert.equal(routePolyline(points.slice(0, 1)), '');
  assert.equal(routePolyline([{ latitude: 100, longitude: 0 }, points[1]]), '');
});
