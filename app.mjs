import { acceptGpsFix, normalizeCar, routePolyline, tripDistanceMeters } from './core.mjs';
import { RoadroomMap } from './map.mjs';

const KEYS = { cars: 'roadroom:v1:cars', trips: 'roadroom:v1:trips' };
const $ = (selector, root = document) => root.querySelector(selector);
const garageList = $('#garage-list');
const tripList = $('#trip-list');
const routeGallery = $('#route-gallery');
const status = $('#trip-status');
let cars = load(KEYS.cars, []);
let trips = load(KEYS.trips, []);
let watchId = null;
let currentTrip = null;
const mapView = new RoadroomMap({ canvas: $('#map-canvas'), status: $('#map-status') });

function load(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || 'null');
    return Array.isArray(value) ? value : fallback;
  } catch { return fallback; }
}
function persist(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch { status.textContent = 'This browser could not save locally (storage may be full or disabled).'; return false; }
}
function notifyGarage(message, error = false) {
  const node = $('#garage-message'); node.textContent = message; node.classList.toggle('error-message', error);
}
function renderGarage() {
  garageList.replaceChildren();
  $('#garage-empty').hidden = cars.length > 0;
  for (const car of cars) {
    const card = document.createElement('article'); card.className = 'car-card';
    const info = document.createElement('div');
    const title = document.createElement('h3'); title.textContent = `${car.year ? `${car.year} ` : ''}${car.make} ${car.model}`;
    const detail = document.createElement('p'); detail.textContent = car.color || 'A member of the garage';
    info.append(title, detail);
    const remove = document.createElement('button'); remove.className = 'remove-button'; remove.type = 'button'; remove.textContent = '×'; remove.setAttribute('aria-label', `Remove ${car.make} ${car.model}`); remove.dataset.removeCar = car.id;
    card.append(info, remove); garageList.append(card);
  }
}
function formatDistance(meters) {
  return meters >= 1000 ? `${(meters / 1000).toFixed(2)} km` : `${Math.round(meters)} m`;
}
function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}
function renderTrips() {
  tripList.replaceChildren(); routeGallery.replaceChildren();
  $('#trips-empty').hidden = trips.length > 0;
  $('#routes-empty').hidden = trips.some(t => Array.isArray(t.points) && t.points.length > 1);
  $('#clear-trips').hidden = trips.length === 0;
  for (const trip of [...trips].reverse()) {
    const distance = tripDistanceMeters(trip.points || []);
    const card = document.createElement('article'); card.className = 'trip-card';
    const title = document.createElement('strong'); title.textContent = formatDate(trip.startedAt);
    const duration = document.createElement('small');
    const elapsed = Math.max(0, (Number(trip.endedAt) - Number(trip.startedAt)) / 60000);
    duration.textContent = `${Math.round(elapsed)} min`;
    const meta = document.createElement('span'); meta.textContent = `${formatDistance(distance)} · ${(trip.points || []).length} fixes`;
    const noShare = document.createElement('small'); noShare.textContent = 'Private on this device';
    card.append(title, duration, meta, noShare); tripList.append(card);

    if (trip.points?.length > 1) {
      const figure = document.createElement('figure'); figure.className = 'route-card';
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 320 180'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', `Recorded route sketch from ${formatDate(trip.startedAt)}`);
      const line = routePolyline(trip.points);
      const polyline = document.createElementNS('http://www.w3.org/2000/svg', 'polyline'); polyline.setAttribute('points', line); svg.append(polyline);
      const coordinates = line.split(' ');
      for (const index of [0, coordinates.length - 1]) { const [x, y] = coordinates[index].split(','); const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', '4'); svg.append(c); }
      const caption = document.createElement('figcaption'); const label = document.createElement('strong'); label.textContent = formatDate(trip.startedAt); const dist = document.createElement('span'); dist.textContent = `${formatDistance(distance)} · recorded route`; caption.append(label, dist);
      const viewMap = document.createElement('button'); viewMap.type = 'button'; viewMap.className = 'map-route-button'; viewMap.textContent = 'View on map';
      viewMap.addEventListener('click', () => { if (mapView.showRoute(trip.points)) $('#map-canvas').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
      figure.append(svg, caption, viewMap); routeGallery.append(figure);
    }
  }
}
function updateLive() {
  const points = currentTrip?.points || [];
  $('#live-distance').textContent = formatDistance(tripDistanceMeters(points));
  $('#live-points').textContent = String(points.length);
}
function stopTrip(save = true) {
  if (watchId !== null && 'geolocation' in navigator) navigator.geolocation.clearWatch(watchId);
  watchId = null;
  if (currentTrip && save && currentTrip.points.length) {
    currentTrip.endedAt = Date.now();
    const updated = [...trips, currentTrip];
    if (persist(KEYS.trips, updated)) { trips = updated; status.textContent = `Drive saved on this device: ${formatDistance(tripDistanceMeters(currentTrip.points))}.`; renderTrips(); }
  } else if (currentTrip && !currentTrip.points.length) {
    status.textContent = 'No accurate GPS fixes were recorded, so no trip was saved.';
  }
  currentTrip = null;
  $('#start-trip').disabled = false; $('#stop-trip').disabled = true; $('#live-stats').hidden = true;
}

$('#car-form').addEventListener('submit', event => {
  event.preventDefault();
  const form = event.currentTarget;
  try {
    const car = normalizeCar(Object.fromEntries(new FormData(form)));
    car.id = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const updated = [...cars, car];
    if (!persist(KEYS.cars, updated)) return;
    cars = updated; form.reset(); notifyGarage('Added. Parked safely in local storage.'); renderGarage();
  } catch (error) { notifyGarage(error.message, true); }
});
garageList.addEventListener('click', event => {
  const button = event.target.closest('[data-remove-car]'); if (!button) return;
  const updated = cars.filter(car => car.id !== button.dataset.removeCar);
  if (persist(KEYS.cars, updated)) { cars = updated; renderGarage(); notifyGarage('Removed from this device.'); }
});
$('#start-trip').addEventListener('click', () => {
  if (!navigator.geolocation) { status.textContent = 'This browser does not provide GPS location.'; return; }
  if (!window.isSecureContext) { status.textContent = 'GPS requires a secure page (HTTPS); localhost is also allowed.'; return; }
  currentTrip = { id: globalThis.crypto?.randomUUID?.() || String(Date.now()), startedAt: Date.now(), endedAt: null, points: [] };
  $('#start-trip').disabled = true; $('#stop-trip').disabled = false; $('#live-stats').hidden = false;
  status.textContent = 'Waiting for a GPS fix. You can stop at any time.';
  watchId = navigator.geolocation.watchPosition(position => {
    const fix = { latitude: position.coords.latitude, longitude: position.coords.longitude, accuracy: position.coords.accuracy, timestamp: position.timestamp };
    const result = acceptGpsFix(currentTrip.points.at(-1), fix);
    if (result.accepted) { currentTrip.points.push(result.point); updateLive(); status.textContent = `Recording privately · GPS accuracy ±${Math.round(fix.accuracy)} m.`; }
    else if (result.reason === 'accuracy') status.textContent = `GPS is too imprecise right now (±${Math.round(fix.accuracy)} m); waiting for a better fix.`;
  }, error => {
    const message = error.code === 1 ? 'Location permission was denied. Nothing was recorded.' : error.code === 2 ? 'GPS position is unavailable; try outdoors.' : 'GPS timed out; waiting for another fix.';
    status.textContent = message;
  }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
});
$('#stop-trip').addEventListener('click', () => stopTrip(true));

$('#show-my-location').addEventListener('click', event => {
  const button = event.currentTarget;
  if (!navigator.geolocation) { $('#map-status').textContent = 'This browser does not provide location access.'; return; }
  if (!window.isSecureContext) { $('#map-status').textContent = 'Location access requires HTTPS; localhost is also allowed.'; return; }
  button.disabled = true;
  $('#map-status').textContent = 'Requesting one location fix. Your browser may ask you to grant permission.';
  navigator.geolocation.getCurrentPosition(position => {
    button.disabled = false;
    mapView.showLocation({ latitude: position.coords.latitude, longitude: position.coords.longitude });
    $('#map-canvas').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, error => {
    button.disabled = false;
    $('#map-status').textContent = error.code === 1 ? 'Location permission was denied. No location was shown.' : 'Current location is unavailable right now. Your saved trips are unchanged.';
  }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
});
$('#map-zoom-in').addEventListener('click', () => mapView.setZoom(1));
$('#map-zoom-out').addEventListener('click', () => mapView.setZoom(-1));

const dialog = $('#confirm-dialog');
function askClear() { if (trips.length) dialog.showModal(); }
$('#clear-trips').addEventListener('click', askClear); $('#privacy-clear').addEventListener('click', askClear);
dialog.addEventListener('close', () => {
  if (dialog.returnValue !== 'confirm') return;
  if (watchId !== null) stopTrip(true);
  if (persist(KEYS.trips, [])) { trips = []; renderTrips(); status.textContent = 'Saved trip history cleared from this browser. Garage stays untouched.'; }
});

renderGarage(); renderTrips();
if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('./sw.js').catch(() => {});
