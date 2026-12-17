import { config } from "../config";
import { resolvePlayableUrl } from "./playlist-api";
import type { RawVideo, Video } from "../types/video";

/**
 * Video selection API layer.
 *
 *   GET {apiBase}/api/proxy/batch/{batchId}
 *
 * The exact response schema of this endpoint was not fully documented when
 * the integration was built, so this module is deliberately defensive:
 * it accepts a top-level array or any common envelope ({data}, {videos},
 * {items}, {results}, {content}, {list}), then normalizes each record by
 * probing a wide set of known field aliases. Records without a playable
 * stream URL are dropped rather than rendered as broken cards.
 *
 * Once the live schema is captured, tighten `normalizeVideo()` to the real
 * field names — everything downstream already consumes the strict `Video`
 * type.
 */

export class VideoApiError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "VideoApiError";
    this.status = status;
  }
}

const LIST_KEYS = ["data", "videos", "items", "results", "content", "list"] as const;

function asRecord(value: unknown): RawVideo | null {
  return typeof value === "object" && value !== null
    ? (value as RawVideo)
    : null;
}

function pickString(
  rec: RawVideo,
  keys: string[],
): string | undefined {
  for (const key of keys) {
    const v = rec[key];
    if (typeof v === "string" && v.trim()) return v.trim();
    if (typeof v === "number") return String(v);
  }
  return undefined;
}

function pickNumber(rec: RawVideo, keys: string[]): number | undefined {
  for (const key of keys) {
    const v = rec[key];
    if (typeof v === "number" && Number.isFinite(v)) return v;
    if (typeof v === "string" && v.trim() && !Number.isNaN(Number(v))) {
      return Number(v);
    }
  }
  return undefined;
}

function pickTags(rec: RawVideo): string[] {
  const raw = rec.tags ?? rec.genres ?? rec.keywords;
  if (Array.isArray(raw)) return raw.filter((t): t is string => typeof t === "string");
  if (typeof raw === "string") return raw.split(",").map((t) => t.trim()).filter(Boolean);
  const category = pickString(rec, ["category", "genre", "type"]);
  return category ? [category] : [];
}

/** Deterministic poster hue from a string id (stable across renders). */
function hueFromString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
  return h;
}

/** Normalize one raw record into a `Video`, or null if it isn't playable. */
export function normalizeVideo(raw: unknown, index: number): Video | null {
  const rec = asRecord(raw);
  if (!rec) return null;

  // Some APIs nest the real record one level deep.
  const inner =
    asRecord(rec.data) ?? asRecord(rec.video) ?? asRecord(rec.item) ?? rec;

  const streamUrl = pickString(inner, [
    "hlsUrl",
    "hls",
    "m3u8",
    "streamUrl",
    "stream",
    "playbackUrl",
    "videoUrl",
    "url",
    "source",
    "file",
    "src",
  ]);
  if (!streamUrl) return null; // no playable stream -> skip

  const id =
    pickString(inner, ["id", "_id", "uuid", "videoId", "slug"]) ??
    `video-${index}`;

  const title =
    pickString(inner, ["title", "name", "video_title", "label"]) ??
    `Untitled video ${index + 1}`;

  const thumbnail = pickString(inner, [
    "thumbnail",
    "thumbnailUrl",
    "poster",
    "image",
    "thumb",
    "cover",
    "posterUrl",
  ]);

  const duration = pickNumber(inner, ["duration", "length", "runtime", "durationSeconds"]);
  const addedAt = pickString(inner, ["addedAt", "createdAt", "date", "publishedAt"]);

  const resolved = resolvePlayableUrl(streamUrl);

  return {
    id,
    title,
    description:
      pickString(inner, ["description", "desc", "synopsis", "summary"]) ?? "",
    thumbnail,
    streamUrl: resolved.url,
    proxied: resolved.proxied,
    durationSeconds: duration,
    category: pickString(inner, ["category", "genre", "type"]),
    tags: pickTags(inner),
    addedAt,
    views: pickNumber(inner, ["views", "viewCount", "plays"]),
    rating: pickNumber(inner, ["rating", "score"]),
    year: pickNumber(inner, ["year", "releaseYear"]),
    posterHue: hueFromString(id + title),
    source: "api",
  };
}

/** Extract the video list from any supported response envelope. */
export function extractVideoList(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;
  const rec = asRecord(payload);
  if (!rec) return [];
  for (const key of LIST_KEYS) {
    const v = rec[key];
    if (Array.isArray(v)) return v;
    // One more level of nesting, e.g. { data: { videos: [...] } }
    const nested = asRecord(v);
    if (nested) {
      for (const k2 of LIST_KEYS) {
        if (Array.isArray(nested[k2])) return nested[k2] as unknown[];
      }
    }
  }
  return [];
}

export interface FetchVideosResult {
  videos: Video[];
  /** Raw payload kept for API documentation / debugging. */
  raw: unknown;
}

/** Fetch and normalize the video catalog from the batch endpoint. */
export async function fetchVideos(signal?: AbortSignal): Promise<FetchVideosResult> {
  const url = `${config.apiBaseUrl}/api/proxy/batch/${config.batchId}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.apiTimeoutMs);

  // Combine caller signal with our timeout signal.
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort, { once: true });

  let res: Response;
  try {
    res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
  } catch (err) {
    if ((err as Error).name === "AbortError") {
      throw new VideoApiError(
        signal?.aborted
          ? "Request cancelled."
          : `Request timed out after ${config.apiTimeoutMs}ms.`,
      );
    }
    throw new VideoApiError(
      `Network error reaching the video service: ${(err as Error).message}. ` +
        "This may be a CORS restriction or the service may be unreachable.",
    );
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", onAbort);
  }

  if (!res.ok) {
    throw new VideoApiError(
      `Video service returned HTTP ${res.status}.`,
      res.status,
    );
  }

  let payload: unknown;
  try {
    payload = await res.json();
  } catch {
    throw new VideoApiError("Video service returned a non-JSON response.");
  }

  const list = extractVideoList(payload);
  const videos = list
    .map((item, i) => normalizeVideo(item, i))
    .filter((v): v is Video => v !== null);

  return { videos, raw: payload };
}
