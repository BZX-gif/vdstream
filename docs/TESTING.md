# Test Report

Date: 2026-12-17 · Environment: Node 22, Vite 8, React 19

## Automated checks (all passing)

| Check | Command | Result |
|---|---|---|
| TypeScript + production build | `npm run build` (`tsc -b && vite build`) | ✅ Pass — `dist/` produced; player code-split into a lazy chunk |
| Lint | `npm run lint` (oxlint, 22 files) | ✅ 0 warnings, 0 errors |
| Unit tests | `npm test` (node:test via tsx) | ✅ 15/15 pass |

Unit tests cover: response-envelope extraction (array + 6 envelope keys +
nesting + unknown shapes), field-alias normalization, dropping records
without stream URLs, proxy URL wrapping / no double-wrapping, progressive
file passthrough, search, category listing, and demo-catalog validity.
Tests use synthetic payloads — they validate the normalizer, not the live
API's schema.

## Manual / runtime verification performed

| Item | Method | Result |
|---|---|---|
| Routes serve (`/`, `/browse`, `/watch/:id`, unknown) | `curl` against `vite preview` | ✅ All 200; SPA fallback returns `index.html` for deep links (refresh-safe) |
| Page title / meta | `curl` body check | ✅ "VDStream — Watch HLS Video" |
| No credentials in code | `grep` for api-key/secret/token/password/bearer across `src/`, configs | ✅ None found |
| Preview host allowlist | `vite preview` with `allowedHosts: true` | ✅ No host rejection warnings |

## NOT yet verified (blockers — see below)

The build sandbox has **no outbound network route** to the upstream host
(`ais-pre-…run.app`): TLS handshake fails with `SSL_ERROR_SYSCALL`, and
outbound traffic is restricted to github/npm/pypi. Consequently the
following could not be executed here and must be verified in a real browser:

1. **Live batch response** — exact JSON schema, CORS headers, and whether
   `fetch()` from a browser origin succeeds. The normalizer is defensive
   precisely because this is unverified.
2. **End-to-end HLS playback through the proxy** (720p/480p/360p/240p
   renditions, segment fetching via `/api/proxy/media`) — the player logic
   is implemented and unit-tested at the URL layer, but real playback
   against the proxied master playlist needs a browser session.
3. **Quality switching against the live 4-rendition master playlist** —
   implemented via hls.js `MANIFEST_PARSED` levels + `currentLevel`; needs
   live confirmation.
4. **Playback failure / retry against the live service** — error recovery
   paths are implemented (network retry ×3 with backoff, media recovery,
   fatal-error UI); needs a live failure to observe.
5. **Mobile responsiveness in a real device/browser** — CSS breakpoints are
   implemented and the layout is fluid, but no device lab was available.

What *can* be verified immediately in a browser without the upstream
service: the demo fallback catalog (6 authorized public HLS test streams)
exercises search, browsing, HLS playback, quality switching, and error
handling end-to-end.

## Remaining blockers

1. **Upstream authorization confirmation** — confirm with the service owner
   that playback via `/api/proxy/hls` and `/api/proxy/media` is authorized
   for this deployment.
2. **Batch schema capture** — one real response from a browser (see
   `docs/API-INTEGRATION.md` → "Tightening the integration").
3. **CORS confirmation** — the service must allow cross-origin `fetch()` and
   media requests from the deployed origin; otherwise a same-origin proxy
   (e.g. a small serverless function) is required.
