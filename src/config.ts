/**
 * Runtime configuration. All values come from VITE_* environment variables
 * (see .env.example) with production defaults baked in.
 *
 * No credentials are stored here — the upstream service is accessed via its
 * public proxy endpoints only.
 */

const env = (import.meta.env ?? {}) as Record<string, string | undefined>;

export const config = {
  /** Base URL of the upstream proxy service (no trailing slash). */
  apiBaseUrl: (
    env.VITE_API_BASE_URL ??
    "https://ais-pre-yi2qykttxzdnkjc72lloij-849358918587.asia-east1.run.app"
  ).replace(/\/$/, ""),

  /** Batch identifier used by the video-selection endpoint. */
  batchId:
    env.VITE_BATCH_ID ?? "6a673b7e4700100f9d39452d",

  /**
   * When true (default), the app falls back to a built-in catalog of
   * authorized public test streams if the live API is unreachable, returns
   * no playable videos, or fails CORS. Set to "false" to surface the raw
   * API error instead.
   */
  useDemoFallback: (env.VITE_USE_DEMO_FALLBACK ?? "true") !== "false",

  /** Request timeout for the batch endpoint, in milliseconds. */
  apiTimeoutMs: Number(env.VITE_API_TIMEOUT_MS ?? 15000),
} as const;
