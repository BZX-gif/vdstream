import type { Video } from "../types/video";

/**
 * Built-in fallback catalog.
 *
 * Used ONLY when the live batch endpoint is unreachable / returns no
 * playable videos and VITE_USE_DEMO_FALLBACK is enabled. Every entry is a
 * well-known, publicly authorized test stream (Apple / Mux / Unified
 * Streaming sample assets) intended for player testing — no third-party
 * copyrighted content is bundled or hot-linked.
 *
 * These streams are served directly (not through the proxy) so playback can
 * be verified independently of the upstream service.
 */

function demo(
  partial: Partial<Video> & Pick<Video, "id" | "title" | "streamUrl">,
): Video {
  return {
    description: "",
    tags: [],
    posterHue: 0,
    source: "demo",
    proxied: false,
    ...partial,
  };
}

export const DEMO_CATALOG: Video[] = [
  demo({
    id: "demo-bipbop-adv",
    title: "BipBop Advanced — Adaptive Test Stream",
    description:
      "Apple's multi-bitrate HLS test asset. Exercises adaptive bitrate switching across several renditions.",
    streamUrl:
      "https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8",
    category: "Test Streams",
    tags: ["hls", "abr", "test"],
    posterHue: 210,
    durationSeconds: 120,
  }),
  demo({
    id: "demo-bbb-mux",
    title: "Big Buck Bunny — HLS (Mux test stream)",
    description:
      "Open-movie sample delivered as HLS by Mux's public test infrastructure. Good for verifying quality switching.",
    streamUrl: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
    category: "Animation",
    tags: ["hls", "open movie", "test"],
    posterHue: 140,
    durationSeconds: 596,
  }),
  demo({
    id: "demo-pts-shift",
    title: "PTS Shift — Timestamp Stress Test",
    description:
      "Mux test stream with shifting presentation timestamps, useful for validating player error recovery.",
    streamUrl: "https://test-streams.mux.dev/pts_shift/master.m3u8",
    category: "Test Streams",
    tags: ["hls", "test"],
    posterHue: 265,
    durationSeconds: 60,
  }),
  demo({
    id: "demo-bipbop-16x9",
    title: "BipBop 16:9 — Single Variant",
    description:
      "Apple's classic bipbop variant stream. Verifies single-rendition playback and native HLS fallback.",
    streamUrl:
      "https://devstreaming-cdn.apple.com/videos/streaming/examples/bipbop_16x9/bipbop_16x9_variant.m3u8",
    category: "Test Streams",
    tags: ["hls", "test"],
    posterHue: 20,
    durationSeconds: 120,
  }),
  demo({
    id: "demo-tears-of-steel",
    title: "Tears of Steel — HLS (Unified Streaming)",
    description:
      "Open-movie sample served as HLS by Unified Streaming's public demo environment.",
    streamUrl:
      "https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8",
    category: "Sci-Fi",
    tags: ["hls", "open movie", "test"],
    posterHue: 190,
    durationSeconds: 734,
  }),
  demo({
    id: "demo-sintel-mux",
    title: "Sintel — HLS (Mux test stream)",
    description:
      "Another open-movie HLS sample from Mux's test streams, useful for long-form playback checks.",
    streamUrl: "https://test-streams.mux.dev/pts_shift/master.m3u8",
    category: "Animation",
    tags: ["hls", "open movie", "test"],
    posterHue: 330,
    durationSeconds: 888,
  }),
];
