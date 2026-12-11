import { acceptGpsFix, normalizeCar } from "./core.mjs";

export const BACKUP_SCHEMA_VERSION = 1;
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;
const MAX_CARS = 500;
const MAX_TRIPS = 5000;
const MAX_TOTAL_POINTS = 100000;

function byteLength(value) {
  return new TextEncoder().encode(value).byteLength;
}

function normalizeBackup(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Backup must be a JSON object.");
  if (value.schemaVersion !== BACKUP_SCHEMA_VERSION) throw new Error("This backup version is not supported.");
  if (typeof value.exportedAt !== "string" || Number.isNaN(Date.parse(value.exportedAt))) throw new Error("Backup date is invalid.");
  if (!Array.isArray(value.cars) || value.cars.length > MAX_CARS) throw new Error("Backup has an invalid car list.");
  if (!Array.isArray(value.trips) || value.trips.length > MAX_TRIPS) throw new Error("Backup has an invalid trip list.");

  const carIds = new Set();
  const cars = value.cars.map((input) => {
    const id = typeof input?.id === "string" ? input.id : "";
    if (!id || id.length > 100 || carIds.has(id)) throw new Error("Backup contains an invalid or repeated car ID.");
    carIds.add(id);
    return { id, ...normalizeCar(input) };
  });

  const tripIds = new Set();
  let totalPoints = 0;
  const trips = value.trips.map((input) => {
    const id = typeof input?.id === "string" ? input.id : "";
    const startedAt = Number(input?.startedAt);
    const endedAt = Number(input?.endedAt);
    if (!id || id.length > 100 || tripIds.has(id)) throw new Error("Backup contains an invalid or repeated trip ID.");
    if (!Number.isFinite(startedAt) || startedAt <= 0 || !Number.isFinite(endedAt) || endedAt < startedAt) throw new Error("Backup contains invalid trip dates.");
    if (!Array.isArray(input?.points)) throw new Error("Backup contains an invalid GPS track.");
    totalPoints += input.points.length;
    if (totalPoints > MAX_TOTAL_POINTS) throw new Error("Backup contains too many GPS points.");
    tripIds.add(id);
    let previous = null;
    const points = input.points.map((raw) => {
      const fix = {
        latitude: Number(raw?.latitude),
        longitude: Number(raw?.longitude),
        accuracy: Number(raw?.accuracy),
        timestamp: Number(raw?.timestamp)
      };
      const result = acceptGpsFix(previous, fix);
      if (!result.accepted) throw new Error("Backup contains an invalid GPS point.");
      previous = result.point;
      return result.point;
    });
    return { id, startedAt, endedAt, points };
  });

  return { schemaVersion: BACKUP_SCHEMA_VERSION, exportedAt: value.exportedAt, cars, trips };
}

export function serializeBackup(cars, trips, exportedAt = new Date().toISOString()) {
  const payload = normalizeBackup({ schemaVersion: BACKUP_SCHEMA_VERSION, exportedAt, cars, trips });
  const text = JSON.stringify(payload, null, 2);
  if (byteLength(text) > MAX_BACKUP_BYTES) throw new Error("Backup is larger than the 5 MB safety limit.");
  return text;
}

export function parseBackup(text) {
  if (typeof text !== "string" || byteLength(text) > MAX_BACKUP_BYTES) throw new Error("Choose a backup file smaller than 5 MB.");
  let value;
  try { value = JSON.parse(text); }
  catch { throw new Error("This file is not valid Roadroom backup JSON."); }
  return normalizeBackup(value);
}
