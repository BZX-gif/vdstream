import { Link } from "react-router-dom";
import { PosterArt, formatDuration, formatViews } from "./VideoCard";
import type { Video } from "../types/video";

export default function Hero({ video }: { video: Video }) {
  return (
    <section className="hero">
      <div className="hero-art" aria-hidden="true">
        {video.thumbnail ? (
          <img src={video.thumbnail} alt="" />
        ) : (
          <PosterArt video={video} large />
        )}
        <div className="hero-shade" />
      </div>
      <div className="hero-content">
        <p className="hero-eyebrow">Featured</p>
        <h1 className="hero-title">{video.title}</h1>
        {video.description && <p className="hero-desc">{video.description}</p>}
        <p className="hero-meta">
          {[
            video.category,
            formatDuration(video.durationSeconds),
            formatViews(video.views),
            video.year?.toString(),
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <div className="hero-actions">
          <Link
            className="btn btn-primary btn-lg"
            to={`/watch/${encodeURIComponent(video.id)}`}
          >
            ▶ Watch now
          </Link>
          <Link className="btn btn-ghost btn-lg" to="/browse">
            Browse all
          </Link>
        </div>
      </div>
    </section>
  );
}
