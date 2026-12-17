import { Suspense, lazy, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";

// hls.js is large — load the player (and its dependency) on demand.
const VideoPlayer = lazy(() => import("../components/VideoPlayer"));
import VideoGrid from "../components/VideoGrid";
import { EmptyState, ErrorState } from "../components/States";
import { findVideo } from "../hooks/useVideos";
import { formatDuration, formatViews } from "../components/VideoCard";
import type { Video } from "../types/video";

export default function Watch({
  status,
  videos,
  error,
  retry,
}: {
  status: "loading" | "ready" | "error";
  videos: Video[];
  error?: string;
  retry: () => void;
}) {
  const { id } = useParams<{ id: string }>();
  const [playerNonce, setPlayerNonce] = useState(0);
  const video = findVideo(videos, id);

  const related = useMemo(() => {
    if (!video) return [];
    return videos
      .filter((v) => v.id !== video.id)
      .sort((a, b) => {
        const score = (v: Video) =>
          (v.category && v.category === video.category ? 2 : 0) +
          v.tags.filter((t) => video.tags.includes(t)).length;
        return score(b) - score(a);
      })
      .slice(0, 8);
  }, [videos, video]);

  if (status === "loading") {
    return (
      <main className="page">
        <div className="player-skeleton" aria-busy="true" />
        <div className="skeleton-line w70" />
        <div className="skeleton-line w45" />
      </main>
    );
  }

  if (status === "error") {
    return (
      <main className="page">
        <ErrorState title="Couldn't load videos" message={error} onRetry={retry} />
      </main>
    );
  }

  if (!video) {
    return (
      <main className="page">
        <EmptyState
          title="Video not found"
          message="This video may have been removed, or the link is incorrect."
          action={
            <Link className="btn btn-primary" to="/browse">
              Back to browse
            </Link>
          }
        />
      </main>
    );
  }

  return (
    <main className="page watch-page">
      <Link className="back-link" to="/browse">← Back to browse</Link>

      <Suspense fallback={<div className="player-skeleton" aria-busy="true" />}>
        <VideoPlayer
          key={`${video.id}-${playerNonce}`}
          src={video.streamUrl}
          poster={video.thumbnail}
          title={video.title}
        />
      </Suspense>

      <div className="watch-info">
        <h1>{video.title}</h1>
        <p className="watch-meta">
          {[
            video.category,
            formatDuration(video.durationSeconds),
            formatViews(video.views),
            video.year?.toString(),
            video.rating !== undefined ? `★ ${video.rating}` : undefined,
            video.proxied ? "Streamed via proxy" : undefined,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {video.description && <p className="watch-desc">{video.description}</p>}
        {video.tags.length > 0 && (
          <div className="chip-row">
            {video.tags.map((t) => (
              <Link key={t} className="chip" to={`/browse?category=${encodeURIComponent(t)}`}>
                {t}
              </Link>
            ))}
          </div>
        )}
        <button
          className="btn btn-ghost"
          onClick={() => setPlayerNonce((n) => n + 1)}
        >
          Reload player
        </button>
      </div>

      {related.length > 0 && <VideoGrid videos={related} title="Related Videos" />}
    </main>
  );
}
