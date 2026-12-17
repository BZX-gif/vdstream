import VideoCard from "./VideoCard";
import type { Video } from "../types/video";

export default function VideoGrid({
  videos,
  title,
  id,
}: {
  videos: Video[];
  title?: string;
  id?: string;
}) {
  if (videos.length === 0) return null;
  return (
    <section className="section" id={id}>
      {title && <h2 className="section-title">{title}</h2>}
      <div className="video-grid">
        {videos.map((v) => (
          <VideoCard key={v.id} video={v} />
        ))}
      </div>
    </section>
  );
}
