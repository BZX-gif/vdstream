import { config } from "../config";

/**
 * Playlist (HLS) API layer.
 *
 * Upstream master/variant playlists are served through:
 *   GET {apiBase}/api/proxy/hls?url={encoded_playlist_url}
 * with Content-Type: application/vnd.apple.mpegurl.
 *
 * hls.js rewrites segment URLs inside playlists it fetches, so media
 * segments automatically flow through the media proxy as well.
 */

export function isHlsUrl(url: string): boolean {
  return /\.m3u8($|\?)/i.test(url);
}

export function isProxiedPlaylistUrl(url: string): boolean {
  return url.includes("/api/proxy/hls");
}

/**
 * Wrap an upstream playlist URL in the HLS proxy. URLs that are already
 * proxied (or relative to our own origin) are returned unchanged.
 */
export function toProxiedPlaylistUrl(playlistUrl: string): string {
  if (!playlistUrl) return playlistUrl;
  if (isProxiedPlaylistUrl(playlistUrl)) return playlistUrl;
  if (playlistUrl.startsWith("/")) return playlistUrl;
  return `${config.apiBaseUrl}/api/proxy/hls?url=${encodeURIComponent(playlistUrl)}`;
}

/**
 * Resolve any stream URL coming from the API into a playable URL:
 * - already-proxied HLS  -> as-is
 * - upstream .m3u8       -> wrapped in the HLS proxy
 * - anything else        -> as-is (progressive file, native playback)
 */
export function resolvePlayableUrl(streamUrl: string): {
  url: string;
  proxied: boolean;
} {
  if (isHlsUrl(streamUrl) && !isProxiedPlaylistUrl(streamUrl)) {
    return { url: toProxiedPlaylistUrl(streamUrl), proxied: true };
  }
  return { url: streamUrl, proxied: isProxiedPlaylistUrl(streamUrl) };
}

/** Fetch a playlist's raw text (used for diagnostics / preflight checks). */
export async function fetchPlaylistText(
  playlistUrl: string,
  signal?: AbortSignal,
): Promise<string> {
  const res = await fetch(toProxiedPlaylistUrl(playlistUrl), { signal });
  if (!res.ok) throw new Error(`Playlist request failed (${res.status})`);
  return res.text();
}
