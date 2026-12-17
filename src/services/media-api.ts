import { config } from "../config";

/**
 * Media segment API layer.
 *
 * Individual .ts segments are served through:
 *   GET {apiBase}/api/proxy/media?url={encoded_media_url}
 * (Content-Type: video/mp2t, Accept-Ranges: bytes).
 *
 * In normal playback hls.js handles segment URLs automatically because it
 * resolves them against the (proxied) playlist URL. These helpers exist for
 * diagnostics, preloading, and any future custom segment handling.
 */

export function toProxiedMediaUrl(mediaUrl: string): string {
  if (!mediaUrl) return mediaUrl;
  if (mediaUrl.includes("/api/proxy/media")) return mediaUrl;
  if (mediaUrl.startsWith("/")) return mediaUrl;
  return `${config.apiBaseUrl}/api/proxy/media?url=${encodeURIComponent(mediaUrl)}`;
}

export function isMediaSegmentUrl(url: string): boolean {
  return /\.ts($|\?)/i.test(url);
}

/** HEAD/Range probe used to verify a segment is reachable before playback. */
export async function probeMediaSegment(
  mediaUrl: string,
  signal?: AbortSignal,
): Promise<{ ok: boolean; contentType?: string; status: number }> {
  try {
    const res = await fetch(toProxiedMediaUrl(mediaUrl), {
      method: "GET",
      headers: { Range: "bytes=0-0" },
      signal,
    });
    return {
      ok: res.ok,
      status: res.status,
      contentType: res.headers.get("content-type") ?? undefined,
    };
  } catch {
    return { ok: false, status: 0 };
  }
}
