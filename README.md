# Roadroom

A tiny, original, mobile-first garage and GPS drive journal for car people. It borrows broad product ideas—your cars and the roads you have personally travelled—not Exit51's name, code, visual assets, or private services. No framework, npm packages, external CDN, map provider, telemetry, account, or backend.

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
- Browse sketches made only from your own recorded GPS points. These are relative route drawings, **not maps**; no roads, place names, or other drivers are shown.
- Clear saved trip history; clearing trips leaves the garage intact.
- A small service worker caches the app shell for repeat/offline visits after the first successful secure load.

## Honest limits and privacy

This is a starter, not a production service or a full social driving app. There is **no live location sharing, convoy, ghost fleet, chat, community, leaderboards, cloud sync, user accounts, road-name map, turn-by-turn navigation, Android APK, or data export**. Nothing is uploaded by the app, and it makes no analytics or telemetry requests. GPS permission is requested only after tapping “Start GPS trip.” You can stop tracking at any time or clear trips in-app.

Local storage is readable by anyone with access to this browser profile/device; it is not encrypted or backed up. Clearing browser site data also removes the garage and trips. Location accuracy depends on the device and environment. Distance is an estimate from accepted GPS points, not a certified odometer reading. For a route sketch, at least two acceptable fixes are needed. No sample or synthetic tracks are included.

## Costs

Running locally costs nothing beyond the device and its battery/data use. This code has no paid API, map tile service, CDN, or server dependency. Hosting it on a public HTTPS domain can involve hosting, domain, and bandwidth costs; those are optional and depend on the provider. A future sync/social service would require backend hosting, security work, and an explicit cost/privacy plan. Do not add third-party map tiles without checking their licensing, attribution, caching, and usage terms.

## Sensible next milestones

1. Test GPS recording, interruptions, permission denial, storage limits, and offline launch on real Android devices.
2. Add export/import and an explicit local-data management screen; assess whether local encryption is needed.
3. Decide whether opt-in private crews or convoy sharing are wanted before designing a backend, permissions, retention, and costs.
4. Only then scope any map view against an appropriate provider's current terms, attribution and budget. Keep a no-map fallback and retain the private-by-default behavior.
5. Package as Android only after device testing, accessibility review, secure hosting decisions, and a deliberate distribution/signing plan.
