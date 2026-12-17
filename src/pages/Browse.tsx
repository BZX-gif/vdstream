import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import VideoGrid from "../components/VideoGrid";
import { DemoBanner, EmptyState, ErrorState, SkeletonGrid } from "../components/States";
import { listCategories, searchVideos } from "../hooks/useVideos";
import type { Video } from "../types/video";

export default function Browse({
  status,
  videos,
  usingDemo,
  error,
  retry,
}: {
  status: "loading" | "ready" | "error";
  videos: Video[];
  usingDemo: boolean;
  error?: string;
  retry: () => void;
}) {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const category = params.get("category") ?? "";
  const [draft, setDraft] = useState(query);

  // Keep the input in sync when navigating with a new ?q= (e.g. from navbar).
  useEffect(() => setDraft(query), [query]);

  const categories = useMemo(() => listCategories(videos), [videos]);

  const filtered = useMemo(() => {
    let out = searchVideos(videos, query);
    if (category) {
      out = out.filter(
        (v) => v.category === category || v.tags.includes(category),
      );
    }
    return out;
  }, [videos, query, category]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams(params);
    if (draft.trim()) next.set("q", draft.trim());
    else next.delete("q");
    setParams(next);
  };

  const setCategory = (c: string) => {
    const next = new URLSearchParams(params);
    if (c) next.set("category", c);
    else next.delete("category");
    setParams(next);
  };

  return (
    <main className="page">
      {usingDemo && <DemoBanner message={error} />}

      <div className="page-head">
        <h1>Browse</h1>
        <form className="search-bar" role="search" onSubmit={submit}>
          <input
            type="search"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Search videos…"
            aria-label="Search videos"
          />
          <button type="submit" className="btn btn-primary">Search</button>
        </form>
      </div>

      {categories.length > 0 && (
        <div className="chip-row" role="group" aria-label="Filter by category">
          <button
            className={`chip${!category ? " active" : ""}`}
            onClick={() => setCategory("")}
          >
            All
          </button>
          {categories.map((c) => (
            <button
              key={c}
              className={`chip${category === c ? " active" : ""}`}
              onClick={() => setCategory(c)}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {status === "loading" && <SkeletonGrid />}
      {status === "error" && (
        <ErrorState title="Couldn't load videos" message={error} onRetry={retry} />
      )}
      {status === "ready" && filtered.length === 0 && (
        <EmptyState
          title="No matches"
          message={
            query || category
              ? `Nothing matched${query ? ` “${query}”` : ""}${category ? ` in ${category}` : ""}. Try different terms.`
              : "No videos are available right now."
          }
          action={
            (query || category) && (
              <button
                className="btn btn-ghost"
                onClick={() => {
                  setDraft("");
                  setParams({});
                }}
              >
                Clear filters
              </button>
            )
          }
        />
      )}
      {status === "ready" && filtered.length > 0 && (
        <>
          <p className="result-count">
            {filtered.length} video{filtered.length === 1 ? "" : "s"}
            {query && <> for “{query}”</>}
            {category && <> in {category}</>}
          </p>
          <VideoGrid videos={filtered} />
        </>
      )}
    </main>
  );
}
