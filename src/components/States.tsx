/** Shared loading / empty / error states for catalog-driven views. */

export function SkeletonGrid({ count = 8 }: { count?: number }) {
  return (
    <div className="video-grid" aria-busy="true" aria-label="Loading videos">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skeleton-card">
          <div className="skeleton-thumb" />
          <div className="skeleton-line w70" />
          <div className="skeleton-line w45" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  title = "No videos found",
  message = "Try a different search term or browse another category.",
  action,
}: {
  title?: string;
  message?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="state state-empty" role="status">
      <div className="state-icon" aria-hidden="true">◎</div>
      <h3>{title}</h3>
      <p>{message}</p>
      {action}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="state state-error" role="alert">
      <div className="state-icon" aria-hidden="true">⚠</div>
      <h3>{title}</h3>
      {message && <p>{message}</p>}
      {onRetry && (
        <button className="btn btn-primary" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}

export function DemoBanner({ message }: { message?: string }) {
  return (
    <div className="demo-banner" role="status">
      <strong>Demo mode.</strong>{" "}
      {message ??
        "The live video service is unreachable, so you're browsing authorized public test streams. Playback, search and quality switching are fully functional."}
    </div>
  );
}
