/**
 * Core domain types for VDStream.
 *
 * The upstream batch endpoint's exact schema was not fully documented at
 * integration time, so `RawVideo` is intentionally permissive and
 * `normalizeVideo()` in services/video-api.ts maps any reasonable shape
 * onto the strict `Video` type below.
 */

export interface Video {
  id: string;
  title: string;
  description: string;
  /** Poster image URL, if the API provided one. */
  thumbnail?: string;
  /** Playable HLS (.m3u8) URL — already routed through the proxy when needed. */
  streamUrl: string;
  /** True when streamUrl is an upstream URL wrapped by our proxy layer. */
  proxied: boolean;
  durationSeconds?: number;
  category?: string;
  tags: string[];
  addedAt?: string;
  views?: number;
  rating?: number;
  year?: number;
  /** Hue (0-360) used to render a generated poster when no thumbnail exists. */
  posterHue: number;
  /** Origin of this record: live API or built-in demo catalog. */
  source: "api" | "demo";
}

export interface QualityLevel {
  index: number;
  height?: number;
  width?: number;
  bitrate: number;
  label: string;
}

export type PlayerStatus =
  | "idle"
  | "loading"
  | "ready"
  | "playing"
  | "paused"
  | "buffering"
  | "error";

export interface PlayerError {
  message: string;
  fatal: boolean;
  retryable: boolean;
}

/** Permissive shape of a single record from the batch endpoint. */
export type RawVideo = Record<string, unknown> & {
  data?: unknown;
  video?: unknown;
  item?: unknown;
};
