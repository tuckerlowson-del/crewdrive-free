# Roadroom

A tiny, original, mobile-first garage and GPS drive journal for car people. It borrows broad product ideas—your cars and the roads you have personally travelled—not Exit51's name, code, visual assets, or private services. No framework, npm packages, external JavaScript, or account/backend. An opt-in map defaults to OpenStreetMap standard raster tiles; map requests reveal the viewed area, IP address, and this site's origin to the configured tile service.

## Run it

Requires Node.js 18+ (tested with Node 20), no install step:

```sh
node server.js
```

Open `http://localhost:4173`. On a phone, GPS and service workers require a secure context: use HTTPS on a trusted host, or a development HTTPS tunnel you control. `localhost` is treated as secure by browsers, but the phone's `localhost` is the phone itself. If you deliberately expose the development server on your private LAN, set `HOST=0.0.0.0`; this server does not provide TLS or authentication, so do not expose it to an untrusted network. Serve behind a trusted HTTPS host for actual phone use.

Run the built-in Node test suite:

```sh
node --test
```

## What works now

- Add and remove cars (make, model, optional year and color), stored in this browser's local storage.
- Start and stop GPS recording after a direct user tap; inaccurate fixes, invalid timestamps, and implausible jumps are discarded. Trips and their measured distances are saved locally.
- Open an on-demand road map for any saved GPS trip; its actual recorded coordinates are overlaid locally, and the route view fits to the selected trace.
- Request one current-location fix with a direct tap and browser permission; it is shown temporarily and is not stored. Pan and zoom are supported by touch, mouse, keyboard, and controls.
- Clear saved trip history; clearing trips leaves the garage intact.
- A small service worker caches the app shell for repeat/offline visits after the first successful secure load.

## Honest limits and privacy

This is a starter, not a production service or a full social driving app. There is **no live location sharing, convoy, chat, community, leaderboards, cloud sync, user accounts, route search, turn-by-turn navigation, Android APK, or data export**. Roadroom does not upload GPS fixes or saved tracks and makes no analytics or telemetry requests. When a user opens the map, their browser requests only visible raster tiles from `tile.openstreetmap.org`; those requests expose the IP address, site origin, and viewed area. Current location is requested only after tapping “Show my location”; trip recording still needs its separate “Start GPS trip” tap.

Local storage is readable by anyone with access to this browser profile/device; it is not encrypted or backed up. Clearing browser site data also removes the garage and trips. Location accuracy depends on the device and environment. Distance is an estimate from accepted GPS points, not a certified odometer reading. For a route sketch, at least two acceptable fixes are needed. No sample or synthetic tracks are included.

## Costs

Running locally costs nothing beyond the device and its battery/data use. The app has no paid API, external JavaScript library, or backend. Its default OpenStreetMap standard tile endpoint is a public, best-effort service—not unlimited hosting, an SLA, or permission for bulk downloads; use only visible tiles and follow the current tile-use policy. A deployment can change the HTTPS tile template through the `roadroom-tile-url` meta tag in `index.html`; if you change providers, verify that provider’s terms and required attribution before release. Hosting on a public HTTPS domain may add hosting, domain, and bandwidth costs. A future sync/social service needs a separate backend, security, and cost/privacy plan.

## Sensible next milestones

1. Test GPS recording, interruptions, permission denial, storage limits, and offline launch on real Android devices.
2. Add export/import and an explicit local-data management screen; assess whether local encryption is needed.
3. Decide whether opt-in private crews or convoy sharing are wanted before designing a backend, permissions, retention, and costs.
4. Only then scope any map view against an appropriate provider's current terms, attribution and budget. Keep a no-map fallback and retain the private-by-default behavior.
5. Package as Android only after device testing, accessibility review, secure hosting decisions, and a deliberate distribution/signing plan.
