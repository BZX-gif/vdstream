import { useCallback, useEffect, useRef, useState } from "react";
import { fetchVideos } from "../services/video-api";
import { DEMO_CATALOG } from "../services/catalog";
import { config } from "../config";
import type { Video } from "../types/video";

export type CatalogStatus = "loading" | "ready" | "error";

interface CatalogData {
  status: CatalogStatus;
  videos: Video[];
  /** True when the demo fallback catalog is being shown. */
  usingDemo: boolean;
  /** Human-readable error when status === "error". */
  error?: string;
  /** Raw API payload (for debugging / docs), when available. */
  raw?: unknown;
}

export interface CatalogState extends CatalogData {
  retry: () => void;
}

/**
 * Loads the video catalog once, with:
 * - request cancellation on unmount / retry
 * - graceful fallback to the authorized demo catalog when the live API is
 *   unreachable or returns no playable videos (unless disabled via env)
 */
export function useVideos(): CatalogState {
  const [state, setState] = useState<CatalogData>({
    status: "loading",
    videos: [],
    usingDemo: false,
  });
  const abortRef = useRef<AbortController | null>(null);
  const [attempt, setAttempt] = useState(0);

  const load = useCallback(async (signal: AbortSignal) => {
    setState((s) => ({ ...s, status: "loading", error: undefined }));
    try {
      const { videos, raw } = await fetchVideos(signal);
      if (signal.aborted) return;
      if (videos.length === 0) {
        if (config.useDemoFallback) {
          setState({
            status: "ready",
            videos: DEMO_CATALOG,
            usingDemo: true,
            raw,
          });
          return;
        }
        setState({
          status: "error",
          videos: [],
          usingDemo: false,
          raw,
          error:
            "The video service responded, but no playable videos were found in the response.",
        });
        return;
      }
      setState({ status: "ready", videos, usingDemo: false, raw });
    } catch (err) {
      if (signal.aborted) return;
      if (config.useDemoFallback) {
        setState({
          status: "ready",
          videos: DEMO_CATALOG,
          usingDemo: true,
          error: (err as Error).message,
        });
        return;
      }
      setState({
        status: "error",
        videos: [],
        usingDemo: false,
        error: (err as Error).message,
      });
    }
  }, []);

  useEffect(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    void load(controller.signal);
    return () => controller.abort();
  }, [load, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  return { ...state, retry };
}

/** Find a video by id within a catalog. */
export function findVideo(videos: Video[], id: string | undefined): Video | undefined {
  if (!id) return undefined;
  return videos.find((v) => v.id === id);
}

/** Client-side search across title, description, category and tags. */
export function searchVideos(videos: Video[], query: string): Video[] {
  const q = query.trim().toLowerCase();
  if (!q) return videos;
  return videos.filter((v) =>
    [v.title, v.description, v.category, ...v.tags]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(q),
  );
}

/** Distinct categories present in the catalog, sorted alphabetically. */
export function listCategories(videos: Video[]): string[] {
  const set = new Set<string>();
  for (const v of videos) {
    if (v.category) set.add(v.category);
    v.tags.forEach((t) => set.add(t));
  }
  return [...set].sort((a, b) => a.localeCompare(b));
}
