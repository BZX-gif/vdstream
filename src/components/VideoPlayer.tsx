import { useCallback, useEffect, useRef, useState } from "react";
import Hls from "hls.js";
import type { QualityLevel } from "../types/video";

interface VideoPlayerProps {
  /** Playable (already proxied, when applicable) stream URL. */
  src: string;
  poster?: string;
  title: string;
  /** Increment to force a full player remount / retry. */
  retryNonce?: number;
}

const MAX_NETWORK_RETRIES = 3;

function levelLabel(height: number | undefined, bitrate: number): string {
  const mbps = bitrate > 0 ? ` · ${(bitrate / 1_000_000).toFixed(1)} Mbps` : "";
  return height ? `${height}p${mbps}` : `${(bitrate / 1_000_000).toFixed(1)} Mbps`;
}

/**
 * HLS video player with:
 * - hls.js adaptive bitrate playback (auto quality by default)
 * - manual quality selection from the parsed rendition list
 * - native HLS fallback (Safari / iOS) where hls.js is unavailable
 * - progressive-file fallback for non-HLS URLs
 * - buffering / loading indicators and a big play affordance
 * - automatic network-error retries with backoff, media-error recovery,
 *   and a fatal-error state with a manual Retry button
 */
export default function VideoPlayer({ src, poster, title, retryNonce = 0 }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const retriesRef = useRef(0);
  const retryTimerRef = useRef<number | null>(null);

  const [levels, setLevels] = useState<QualityLevel[]>([]);
  const [quality, setQuality] = useState<number>(-1); // -1 = Auto
  const [nativeHls, setNativeHls] = useState(false);
  const [buffering, setBuffering] = useState(true);
  const [started, setStarted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);

  const destroyHls = useCallback(() => {
    hlsRef.current?.destroy();
    hlsRef.current = null;
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }, []);

  const attach = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    setError(null);
    setBuffering(true);
    setStarted(false);
    setLevels([]);
    setQuality(-1);
    retriesRef.current = 0;

    const isHls = /\.m3u8($|\?)/i.test(src);

    if (isHls && Hls.isSupported()) {
      setNativeHls(false);
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        backBufferLength: 90,
      });
      hlsRef.current = hls;
      hls.loadSource(src);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_evt, data) => {
        const parsed: QualityLevel[] = (data.levels ?? []).map((l, i) => ({
          index: i,
          height: l.height,
          width: l.width,
          bitrate: l.bitrate,
          label: levelLabel(l.height, l.bitrate),
        }));
        setLevels(parsed);
        setBuffering(false);
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_evt, data) => {
        // Keep the menu in sync when ABR changes rendition in Auto mode.
        setQuality((q) => (q === -1 ? -1 : data.level));
      });

      hls.on(Hls.Events.ERROR, (_evt, data) => {
        if (!data.fatal) return;
        if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
          if (retriesRef.current < MAX_NETWORK_RETRIES) {
            retriesRef.current += 1;
            setRetrying(true);
            const delay = 1000 * 2 ** (retriesRef.current - 1);
            retryTimerRef.current = window.setTimeout(() => {
              setRetrying(false);
              hls.startLoad();
            }, delay);
            return;
          }
          setError(
            "The stream could not be loaded after several attempts. Check your connection and try again.",
          );
        } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
          try {
            hls.recoverMediaError();
            return;
          } catch {
            /* fall through to fatal state */
          }
          setError("Playback hit a media error that could not be recovered.");
        } else {
          setError("This stream could not be played in your browser.");
        }
        setBuffering(false);
      });
    } else if (isHls && video.canPlayType("application/vnd.apple.mpegurl")) {
      // Native HLS (Safari / iOS): browser handles renditions itself.
      setNativeHls(true);
      video.src = src;
    } else {
      // Progressive file or unsupported environment.
      setNativeHls(false);
      video.src = src;
    }
  }, [src]);

  useEffect(() => {
    attach();
    return destroyHls;
  }, [attach, destroyHls, retryNonce]);

  // Video element events -> UI state.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onWaiting = () => setBuffering(true);
    const onPlaying = () => {
      setBuffering(false);
      setStarted(true);
    };
    const onCanPlay = () => setBuffering(false);
    const onError = () => {
      if (!hlsRef.current && !error) {
        setError("The video could not be loaded. The file may be missing or blocked.");
        setBuffering(false);
      }
    };
    video.addEventListener("waiting", onWaiting);
    video.addEventListener("playing", onPlaying);
    video.addEventListener("canplay", onCanPlay);
    video.addEventListener("error", onError);
    return () => {
      video.removeEventListener("waiting", onWaiting);
      video.removeEventListener("playing", onPlaying);
      video.removeEventListener("canplay", onCanPlay);
      video.removeEventListener("error", onError);
    };
  }, [error]);

  const applyQuality = (value: number) => {
    setQuality(value);
    const hls = hlsRef.current;
    if (hls) {
      hls.currentLevel = value; // -1 = auto ABR
      hls.nextLevel = value;
    }
  };

  const handleBigPlay = () => {
    const video = videoRef.current;
    if (!video) return;
    setStarted(true);
    void video.play().catch(() => {
      /* user gesture required; native controls remain available */
    });
  };

  return (
    <div className="player-wrap">
      <div className="player">
        <video
          ref={videoRef}
          className="player-video"
          controls
          playsInline
          preload="metadata"
          poster={poster}
          crossOrigin="anonymous"
          aria-label={title}
        />

        {buffering && !error && (
          <div className="player-overlay" aria-hidden="true">
            <div className="spinner" />
            <p>{retrying ? "Retrying…" : "Loading stream…"}</p>
          </div>
        )}

        {!started && !buffering && !error && (
          <button
            className="player-big-play"
            onClick={handleBigPlay}
            aria-label={`Play ${title}`}
          >
            <span className="big-play-circle">▶</span>
          </button>
        )}

        {error && (
          <div className="player-overlay player-error" role="alert">
            <div className="state-icon" aria-hidden="true">⚠</div>
            <h3>Playback failed</h3>
            <p>{error}</p>
            <button
              className="btn btn-primary"
              onClick={() => {
                destroyHls();
                attach();
              }}
            >
              Retry playback
            </button>
          </div>
        )}
      </div>

      <div className="player-bar">
        <span className="player-status" aria-live="polite">
          {error
            ? "Error"
            : buffering
              ? "Buffering…"
              : nativeHls
                ? "Native HLS"
                : levels.length > 0
                  ? quality === -1
                    ? `Auto quality · ${levels.length} renditions`
                    : `Quality: ${levels[quality]?.label ?? quality}`
                  : "Progressive playback"}
        </span>
        <label className="quality-select">
          <span>Quality</span>
          <select
            value={quality}
            onChange={(e) => applyQuality(Number(e.target.value))}
            disabled={nativeHls || levels.length === 0}
            aria-label="Video quality"
          >
            <option value={-1}>Auto</option>
            {levels.map((l) => (
              <option key={l.index} value={l.index}>
                {l.label}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
