import test from 'node:test';
import assert from 'node:assert/strict';
import { projectToWorldPixels, tileForCoordinate, tileTemplate, TILE_SIZE, TILE_URL, MAX_MERCATOR_LAT } from '../map.mjs';

test('equator and prime meridian project to world center', () => {
  assert.deepEqual(projectToWorldPixels({ latitude: 0, longitude: 0 }, 0), { x: TILE_SIZE / 2, y: TILE_SIZE / 2 });
});

test('returns canonical OSM tile coordinates and URL', () => {
  assert.deepEqual(tileForCoordinate(0, 0, 2), {
    x: 2, y: 2, z: 2, url: 'https://tile.openstreetmap.org/2/2/2.png'
  });
  assert.equal(TILE_URL, 'https://tile.openstreetmap.org/{z}/{x}/{y}.png');
});

test('clamps polar latitude and keeps longitude 180 in final tile', () => {
  const northPole = tileForCoordinate(90, 0, 3);
  assert.equal(northPole.y, 0);
  assert.equal(northPole.x, 4);
  assert.equal(tileForCoordinate(-90, 180, 3).x, 7);
  assert.ok(projectToWorldPixels({ latitude: 90, longitude: 0 }, 4).y >= 0);
  assert.ok(MAX_MERCATOR_LAT < 86);
});

test('rejects invalid coordinates and zoom levels', () => {
  assert.throws(() => tileForCoordinate(91, 0, 3), TypeError);
  assert.throws(() => tileForCoordinate(0, Number.NaN, 3), TypeError);
  assert.throws(() => tileForCoordinate(0, 0, 20), RangeError);
  assert.throws(() => projectToWorldPixels(null, 3), TypeError);
});

test('accepts only secure complete tile URL templates', () => {
  assert.equal(tileTemplate('https://tiles.example/{z}/{x}/{y}.png'), 'https://tiles.example/{z}/{x}/{y}.png');
  assert.equal(tileTemplate('http://tiles.example/{z}/{x}/{y}.png'), TILE_URL);
  assert.equal(tileTemplate('https://tiles.example/{z}/{x}.png'), TILE_URL);
});
