# API Integration Documentation

## Endpoints

All endpoints are relative to `VITE_API_BASE_URL`
(default: `https://ais-pre-yi2qykttxzdnkjc72lloij-849358918587.asia-east1.run.app`).

### A. Video selection (batch)

```
GET /api/proxy/batch/{VITE_BATCH_ID}
Accept: application/json
```

- Purpose: load the video selection catalog.
- **Status: schema NOT yet captured.** The sandbox used to build this app has
  no outbound route to this host (TLS handshake fails), so the exact JSON
  shape could not be inspected. The integration is therefore defensive
  (see "Normalization strategy" below) and must be verified against a real
  response from a browser.

### B. HLS playlist proxy

```
GET /api/proxy/hls?url={encoded_playlist_url}
Content-Type: application/vnd.apple.mpegurl
```

- Confirmed (via prior browser Network inspection): master playlists expose
  four renditions — 720p (1280×720), 480p (854×480), 360p (640×360),
  240p (426×240).
- Implemented in `src/services/playlist-api.ts` (`toProxiedPlaylistUrl`,
  `resolvePlayableUrl`).

### C. Media segment proxy

```
GET /api/proxy/media?url={encoded_media_url}
Content-Type: video/mp2t · Accept-Ranges: bytes
```

- Example segment: `segment_1.ts`.
- In normal playback, hls.js resolves segment URLs against the proxied
  playlist automatically. `src/services/media-api.ts` provides URL wrapping
  and a Range-probe helper for diagnostics.

## Normalization strategy (`src/services/video-api.ts`)

`extractVideoList()` accepts:

- a top-level JSON array, or
- any of `{data, videos, items, results, content, list}` (including one
  level of nesting, e.g. `{data: {videos: [...]}}`).

`normalizeVideo()` maps each record onto the strict `Video` type by probing
field aliases:

| Target field | Aliases probed |
|---|---|
| `id` | `id`, `_id`, `uuid`, `videoId`, `slug` |
| `title` | `title`, `name`, `video_title`, `label` |
| `description` | `description`, `desc`, `synopsis`, `summary` |
| `thumbnail` | `thumbnail`, `thumbnailUrl`, `poster`, `image`, `thumb`, `cover`, `posterUrl` |
| `streamUrl` | `hlsUrl`, `hls`, `m3u8`, `streamUrl`, `stream`, `playbackUrl`, `videoUrl`, `url`, `source`, `file`, `src` |
| `durationSeconds` | `duration`, `length`, `runtime`, `durationSeconds` |
| `category` | `category`, `genre`, `type` |
| `tags` | `tags`, `genres`, `keywords` (array or comma string) |
| `addedAt` | `addedAt`, `createdAt`, `date`, `publishedAt` |
| `views` | `views`, `viewCount`, `plays` |
| `rating` | `rating`, `score` |
| `year` | `year`, `releaseYear` |

Records without any stream URL are dropped (never rendered as broken cards).
Upstream `.m3u8` URLs are automatically wrapped in the HLS proxy; already
proxied URLs pass through unchanged. When no thumbnail exists, a generated
gradient poster (stable hue per video) is rendered instead.

## Demo fallback

If the batch request fails (network/CORS/timeout), returns non-JSON, or
yields zero playable videos, and `VITE_USE_DEMO_FALLBACK=true` (default),
the app loads `src/services/catalog.ts`: six publicly authorized HLS test
streams (Apple bipbop, Mux test streams, Unified Streaming Tears of Steel).
A "Demo mode" banner is shown so this state is never mistaken for live data.
Set `VITE_USE_DEMO_FALLBACK=false` to surface the raw error instead.

## Authorization & compliance notes

- Only the documented public proxy endpoints are used. No authentication
  bypass, DRM circumvention, or credential use is implemented.
- No private credentials exist in this codebase (verified by scan — see
  `docs/TESTING.md`).
- Before shipping against the live service, confirm with the service owner
  that embedding/playback via these proxy endpoints is authorized, and
  confirm the service sends CORS headers permitting browser `fetch()` and
  `<video>`/hls.js segment requests from your deployment origin. If CORS is
  not permitted, the demo fallback will engage and the error will be visible
  in the UI/console.

## Tightening the integration (once the schema is captured)

1. Open the app in a browser, capture the batch response JSON.
2. Update `normalizeVideo()` to use the real field names (remove aliases).
3. Update the table above with the confirmed schema.
4. Re-run `npm test` and add a fixture test with the real payload shape.
