import test from "node:test";
import assert from "node:assert/strict";
import { parseBackup, serializeBackup } from "../backup.mjs";

const cars = [{ id: "car-1", make: "Mazda", model: "MX-5", year: 2020, color: "red" }];
const trips = [{
  id: "trip-1",
  startedAt: 1000,
  endedAt: 3000,
  points: [
    { latitude: -33.9, longitude: 18.4, accuracy: 8, timestamp: 1100 },
    { latitude: -33.9001, longitude: 18.4, accuracy: 9, timestamp: 2100 }
  ]
}];

 test("backup round trip keeps only validated local records", () => {
  const text = serializeBackup(cars, trips, "2026-12-11T10:00:00.000Z");
  const restored = parseBackup(text);
  assert.deepEqual(restored.cars, cars);
  assert.deepEqual(restored.trips, trips);
  assert.equal(restored.schemaVersion, 1);
});

test("rejects malformed JSON and unknown schema versions", () => {
  assert.throws(() => parseBackup("{"), /valid Roadroom backup JSON/);
  const text = serializeBackup(cars, trips, "2026-12-11T10:00:00.000Z");
  const value = JSON.parse(text);
  value.schemaVersion = 2;
  assert.throws(() => parseBackup(JSON.stringify(value)), /version is not supported/);
});

test("rejects invalid cars, dates, and GPS points", () => {
  const base = JSON.parse(serializeBackup(cars, trips, "2026-12-11T10:00:00.000Z"));
  base.cars[0].make = " ";
  assert.throws(() => parseBackup(JSON.stringify(base)), /make and model/);
  const badDate = JSON.parse(serializeBackup(cars, trips, "2026-12-11T10:00:00.000Z"));
  badDate.trips[0].endedAt = 1;
  assert.throws(() => parseBackup(JSON.stringify(badDate)), /invalid trip dates/);
  const badPoint = JSON.parse(serializeBackup(cars, trips, "2026-12-11T10:00:00.000Z"));
  badPoint.trips[0].points[0].latitude = 91;
  assert.throws(() => parseBackup(JSON.stringify(badPoint)), /invalid GPS point/);
});

test("rejects repeated IDs and impossible jumps", () => {
  const repeated = { schemaVersion: 1, exportedAt: "2026-12-11T10:00:00.000Z", cars: [...cars, { ...cars[0] }], trips: [] };
  assert.throws(() => parseBackup(JSON.stringify(repeated)), /repeated car ID/);
  const jump = JSON.parse(serializeBackup(cars, trips, "2026-12-11T10:00:00.000Z"));
  jump.trips[0].points[1].latitude = -33.8;
  assert.throws(() => parseBackup(JSON.stringify(jump)), /invalid GPS point/);
});
