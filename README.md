# Maler-X Moto Nav

Motorcycle navigation web app — big touch targets, night-first UI, glove-friendly.

## Stack

- **Vite + React + TypeScript**
- **MapLibre GL JS** — map rendering
- **OSRM** (routing) + **Nominatim** (geocoding) — free public demo servers

No API keys required to start. Both public endpoints are rate-limited; swap them for self-hosted instances before production.

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:5173. Geolocation requires HTTPS or localhost, and the browser will ask for permission.

```bash
npm run build      # type-check + production build to dist/
npm run preview    # serve the build
```

## What works today

- Live GPS position, speed readout, follow-mode map
- Place search → route calculation → distance, time, turn list
- Day / night basemap switch
- Route line with casing, destination marker

## Layout

```
src/
  App.tsx                 app state, search + routing flow
  components/MapView.tsx  MapLibre map, route + markers
  lib/routing.ts          OSRM client and formatting helpers
  lib/geocode.ts          Nominatim search / reverse geocode
  styles.css              mobile-first, night-first UI
```

## Roadmap ideas

- Offline map tiles for no-signal mountain routes
- Motorcycle-specific routing profile (avoid highways, prefer twisties)
- Turn-by-turn voice prompts and lane guidance
- GPX import/export, ride recording, track playback
- Curvy-road scoring per route

## Notes

- `tile.openstreetmap.org` and CARTO basemaps are for light/dev use — check their usage policies.
- Build output in `dist/` deploys to any static host (Netlify, Cloudflare Pages, GitHub Pages).

## License

MIT
