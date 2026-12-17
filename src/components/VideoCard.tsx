import { Link } from "react-router-dom";
import type { Video } from "../types/video";

export function formatDuration(seconds?: number): string {
  if (!seconds || !Number.isFinite(seconds)) return "";
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function formatViews(views?: number): string {
  if (views === undefined) return "";
  if (views >= 1_000_000) return `${(views / 1_000_000).toFixed(1)}M views`;
  if (views >= 1_000) return `${(views / 1_000).toFixed(1)}K views`;
  return `${views} views`;
}

/** Generated gradient poster used when the API provides no thumbnail. */
export function PosterArt({ video, large = false }: { video: Video; large?: boolean }) {
  const h = video.posterHue;
  return (
    <div
      className={`poster-art${large ? " large" : ""}`}
      style={{
        background: `linear-gradient(135deg, hsl(${h} 55% 22%) 0%, hsl(${(h + 40) % 360} 60% 12%) 55%, hsl(${(h + 80) % 360} 70% 8%) 100%)`,
      }}
      aria-hidden="true"
    >
      <span className="poster-glyph">▶</span>
      <span className="poster-title">{video.title}</span>
    </div>
  );
}

export default function VideoCard({ video }: { video: Video }) {
  const duration = formatDuration(video.durationSeconds);
  return (
    <Link to={`/watch/${encodeURIComponent(video.id)}`} className="video-card">
      <div className="video-thumb">
        {video.thumbnail ? (
          <img
            src={video.thumbnail}
            alt=""
            loading="lazy"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = "none";
            }}
          />
        ) : (
          <PosterArt video={video} />
        )}
        <span className="play-badge" aria-hidden="true">▶</span>
        {duration && <span className="duration-badge">{duration}</span>}
        {video.source === "demo" && <span className="demo-badge">Demo</span>}
      </div>
      <div className="video-meta">
        <h3 className="video-title">{video.title}</h3>
        <p className="video-sub">
          {[video.category, formatViews(video.views), video.year?.toString()]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
    </Link>
  );
}
