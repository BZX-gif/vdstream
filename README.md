# VDStream

A premium, responsive HLS video-streaming website built with **React + TypeScript + Vite**, using **hls.js** for adaptive-bitrate playback with a native-HLS fallback.

## Features

- Responsive homepage: featured hero, search, Recently Added, Popular, Categories
- Browse page with live search (`?q=`) and category filters (`?category=`)
- Watch page with an HLS player: Auto ABR + manual quality selection, buffering/loading indicators, big play button, automatic network retries with backoff, media-error recovery, fatal-error state with Retry
- Centralized API service layer (`src/services/`) — no hardcoded response assumptions
- Graceful demo fallback: if the live video service is unreachable, the app shows authorized public test streams (Apple / Mux / Unified Streaming samples) so every feature remains testable
- Loading skeletons, empty states, error states, mobile navigation, SPA routing with refresh-safe deep links

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build -> dist/
npm run preview    # preview the production build
npm run lint       # oxlint
npm test           # unit tests (node:test via tsx)
```

## Configuration

All configuration is via `VITE_*` environment variables — see [`.env.example`](.env.example):

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | `https://ais-pre-yi2qykttxzdnkjc72lloij-849358918587.asia-east1.run.app` | Upstream proxy service base URL |
| `VITE_BATCH_ID` | `6a673b7e4700100f9d39452d` | Batch id for the video-selection endpoint |
| `VITE_USE_DEMO_FALLBACK` | `true` | Fall back to demo test streams when the API is unreachable |
| `VITE_API_TIMEOUT_MS` | `15000` | Batch request timeout |

No credentials are used or stored anywhere in this project.

## API integration

See [`docs/API-INTEGRATION.md`](docs/API-INTEGRATION.md) for endpoint details, the normalization strategy, and the exact steps to tighten the integration once the live batch response schema is captured.

## Testing

See [`docs/TESTING.md`](docs/TESTING.md) for what was tested, how, and what still needs verification in a real browser against the live service.

## Deployment (free hosting)

### Vercel (recommended — `vercel.json` is included)

1. Push this repo to GitHub.
2. Import it at <https://vercel.com/new> (framework preset: **Vite**).
3. Optionally set the `VITE_*` variables in Project Settings → Environment Variables.
4. Deploy. The included `vercel.json` rewrites all routes to `index.html` so `/browse` and `/watch/:id` survive refresh.

### Netlify

1. Build command: `npm run build` · Publish directory: `dist`
2. Add a `_redirects` file in `public/` containing: `/* /index.html 200`
3. Deploy via drag-and-drop of `dist/` or Git import.

### GitHub Pages

```bash
npm run build
npx gh-pages -d dist   # or use the "Static HTML" GitHub Action
```

Note: GitHub Pages serves under a sub-path — set `base` in `vite.config.ts` to `/<repo>/` and use `HashRouter` instead of `BrowserRouter` if deep links must work without a server rewrite.

### Any static host

Serve `dist/` with an SPA fallback rule (`/* -> /index.html`) so client-side routes resolve on refresh.

## Project structure

```
src/
  config.ts                  env-driven configuration
  types/video.ts             domain types (Video, QualityLevel, ...)
  services/
    video-api.ts             batch endpoint fetch + defensive normalization
    playlist-api.ts          HLS proxy URL resolution
    media-api.ts             media segment proxy helpers / probing
    catalog.ts               authorized demo test-stream catalog (fallback)
  hooks/useVideos.ts         catalog loading, search, categories
  components/                Navbar, Hero, VideoCard, VideoGrid, VideoPlayer, States, Footer
  pages/                     Home, Browse, Watch, NotFound
tests/video-api.test.ts      unit tests for normalization + helpers
docs/                        API integration + test reports
```
