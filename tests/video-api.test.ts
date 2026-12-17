/**
 * Unit tests for the API normalization layer and catalog helpers.
 * Run with: npm test
 *
 * These use synthetic payloads covering every envelope/alias shape the
 * normalizer supports — they do NOT claim anything about the live API's
 * exact schema, which still needs to be captured from a real response.
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";

// Stub Vite's import.meta.env before importing config-dependent modules.
const meta = import.meta as unknown as { env?: Record<string, string> };
meta.env = {};

const { extractVideoList, normalizeVideo } = await import(
  "../src/services/video-api"
);
const { toProxiedPlaylistUrl, resolvePlayableUrl } = await import(
  "../src/services/playlist-api"
);
const { searchVideos, listCategories } = await import(
  "../src/hooks/useVideos"
);
const { DEMO_CATALOG } = await import("../src/services/catalog");

describe("extractVideoList", () => {
  it("accepts a top-level array", () => {
    assert.equal(extractVideoList([{ a: 1 }]).length, 1);
  });
  it("accepts common envelopes", () => {
    for (const key of ["data", "videos", "items", "results", "content", "list"]) {
      assert.equal(extractVideoList({ [key]: [1, 2] }).length, 2, key);
    }
  });
  it("accepts one level of nesting", () => {
    assert.equal(extractVideoList({ data: { videos: [1] } }).length, 1);
  });
  it("returns [] for unknown shapes", () => {
    assert.deepEqual(extractVideoList({ foo: "bar" }), []);
    assert.deepEqual(extractVideoList(null), []);
    assert.deepEqual(extractVideoList("nope"), []);
  });
});

describe("normalizeVideo", () => {
  it("maps a canonical record", () => {
    const v = normalizeVideo(
      { id: "1", title: "Hello", hlsUrl: "https://x.test/a.m3u8", category: "Docs" },
      0,
    );
    assert.ok(v);
    assert.equal(v.title, "Hello");
    assert.equal(v.category, "Docs");
    assert.equal(v.source, "api");
    assert.match(v.streamUrl, /\/api\/proxy\/hls\?url=/); // upstream wrapped
    assert.equal(v.proxied, true);
  });
  it("maps alias field names", () => {
    const v = normalizeVideo(
      { _id: "abc", name: "Alias", url: "https://x.test/b.m3u8", genre: "Film" },
      0,
    );
    assert.ok(v);
    assert.equal(v.id, "abc");
    assert.equal(v.title, "Alias");
    assert.equal(v.category, "Film");
  });
  it("keeps already-proxied URLs untouched", () => {
    const proxied =
      "https://host/api/proxy/hls?url=https%3A%2F%2Fx.test%2Fc.m3u8";
    const v = normalizeVideo({ id: "2", title: "P", streamUrl: proxied }, 0);
    assert.ok(v);
    assert.equal(v.streamUrl, proxied);
    assert.equal(v.proxied, true);
  });
  it("drops records without a stream URL", () => {
    assert.equal(normalizeVideo({ id: "3", title: "No stream" }, 0), null);
    assert.equal(normalizeVideo(null, 0), null);
    assert.equal(normalizeVideo("string", 0), null);
  });
  it("generates a stable poster hue", () => {
    const a = normalizeVideo({ id: "9", title: "T", url: "https://x.test/d.m3u8" }, 0);
    const b = normalizeVideo({ id: "9", title: "T", url: "https://x.test/d.m3u8" }, 0);
    assert.ok(a && b);
    assert.equal(a.posterHue, b.posterHue);
  });
});

describe("playlist-api", () => {
  it("wraps upstream playlists in the proxy", () => {
    assert.match(
      toProxiedPlaylistUrl("https://x.test/a.m3u8"),
      /\/api\/proxy\/hls\?url=https%3A%2F%2Fx\.test%2Fa\.m3u8/,
    );
  });
  it("does not double-wrap", () => {
    const once = toProxiedPlaylistUrl("https://x.test/a.m3u8");
    assert.equal(toProxiedPlaylistUrl(once), once);
  });
  it("leaves progressive files alone", () => {
    const r = resolvePlayableUrl("https://x.test/movie.mp4");
    assert.equal(r.proxied, false);
    assert.equal(r.url, "https://x.test/movie.mp4");
  });
});

describe("catalog helpers", () => {
  it("searches title/category/tags case-insensitively", () => {
    const hits = searchVideos(DEMO_CATALOG, "bipbop");
    assert.ok(hits.length >= 1);
    assert.equal(searchVideos(DEMO_CATALOG, "").length, DEMO_CATALOG.length);
    assert.equal(searchVideos(DEMO_CATALOG, "zzz-no-match").length, 0);
  });
  it("lists unique sorted categories", () => {
    const cats = listCategories(DEMO_CATALOG);
    assert.deepEqual(cats, [...cats].sort((a, b) => a.localeCompare(b)));
    assert.ok(cats.includes("Test Streams"));
  });
  it("demo catalog entries all have playable HLS URLs", () => {
    for (const v of DEMO_CATALOG) {
      assert.match(v.streamUrl, /\.m3u8($|\?)/, v.id);
      assert.equal(v.source, "demo");
    }
  });
});
