import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Hero from "../components/Hero";
import VideoGrid from "../components/VideoGrid";
import { DemoBanner, EmptyState, ErrorState, SkeletonGrid } from "../components/States";
import { listCategories, searchVideos } from "../hooks/useVideos";
import type { Video } from "../types/video";

export default function Home({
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
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  const featured = videos[0];
  const recentlyAdded = useMemo(() => {
    const sorted = [...videos].sort((a, b) =>
      (b.addedAt ?? "").localeCompare(a.addedAt ?? ""),
    );
    return sorted.slice(0, 8);
  }, [videos]);
  const popular = useMemo(() => {
    const sorted = [...videos].sort((a, b) => (b.views ?? 0) - (a.views ?? 0));
    return sorted.slice(0, 8);
  }, [videos]);
  const categories = useMemo(() => listCategories(videos).slice(0, 12), [videos]);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/browse?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <main className="page">
      {usingDemo && <DemoBanner message={error} />}

      {status === "loading" && (
        <>
          <div className="hero-skeleton" aria-busy="true" />
          <SkeletonGrid />
        </>
      )}

      {status === "error" && (
        <ErrorState
          title="Couldn't load videos"
          message={error}
          onRetry={retry}
        />
      )}

      {status === "ready" && videos.length === 0 && (
        <EmptyState
          title="No videos available"
          message="The catalog is empty right now. Check back soon."
          action={
            <button className="btn btn-primary" onClick={retry}>
              Refresh
            </button>
          }
        />
      )}

      {status === "ready" && featured && (
        <>
          <Hero video={featured} />

          <section className="section search-section">
            <form className="search-bar" role="search" onSubmit={submitSearch}>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search titles, categories, tags…"
                aria-label="Search videos"
              />
              <button type="submit" className="btn btn-primary">Search</button>
            </form>
            {query.trim() && (
              <p className="search-hint">
                {searchVideos(videos, query).length} result(s) for “{query}” —{" "}
                <Link to={`/browse?q=${encodeURIComponent(query.trim())}`}>
                  view all
                </Link>
              </p>
            )}
          </section>

          <VideoGrid videos={recentlyAdded} title="Recently Added" id="recent" />
          <VideoGrid videos={popular} title="Popular Right Now" id="popular" />

          {categories.length > 0 && (
            <section className="section" id="categories">
              <h2 className="section-title">Categories</h2>
              <div className="chip-row">
                {categories.map((c) => (
                  <Link
                    key={c}
                    className="chip"
                    to={`/browse?category=${encodeURIComponent(c)}`}
                  >
                    {c}
                  </Link>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </main>
  );
}
