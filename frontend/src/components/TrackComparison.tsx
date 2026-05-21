import type { TrackResult } from "../types";
import { PlayIcon } from "./Icons";

type Props = {
  tracks: TrackResult[];
  onClose: () => void;
};

function formatDuration(ms: number): string {
  const total = Math.round(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function TrackComparison({ tracks, onClose }: Props) {
  if (tracks.length < 2) return null;

  const [track1, track2, ...rest] = tracks;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-comparison" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close">
          X
        </button>

        <h2>Compare Tracks</h2>

        <div className="comparison-container">
          {[track1, track2].map((track, idx) => (
            <div key={idx} className="comparison-card">
              <div className="comparison-art">
                {track.albumArt ? (
                  <img src={track.albumArt} alt={track.album} />
                ) : (
                  <div className="track-card-art-placeholder">No artwork</div>
                )}
              </div>

              <div className="comparison-content">
                <h3>{track.title}</h3>
                <p className="artist">{track.artist}</p>

                <div className="comparison-stats">
                  <div className="stat">
                    <label>Album</label>
                    <span>{track.album}</span>
                  </div>
                  <div className="stat">
                    <label>Year</label>
                    <span>{track.releaseYear || "Unknown"}</span>
                  </div>
                  <div className="stat">
                    <label>Duration</label>
                    <span>{formatDuration(track.durationMs)}</span>
                  </div>
                  <div className="stat">
                    <label>Popularity</label>
                    <span>{track.popularity}/100</span>
                  </div>
                  <div className="stat">
                    <label>Score</label>
                    <span>{track.score}/100</span>
                  </div>
                </div>

                {track.youtube && (
                  <div className="comparison-youtube">
                    <PlayIcon /> YouTube: {track.youtube.viewCount.toLocaleString()} views
                  </div>
                )}

                <div className="comparison-actions">
                  {track.previewUrl && (
                    <audio controls src={track.previewUrl} />
                  )}
                  <a
                    href={track.spotifyUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-primary"
                  >
                    Open on Spotify
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>

        {rest.length > 0 && (
          <p className="comparison-note">
            Showing first 2 tracks. Total: {tracks.length} selected.
          </p>
        )}

        <div className="modal-actions">
          <button className="btn-outline" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
