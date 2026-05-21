import type { TrackResult } from "../types";
import { PlayIcon } from "./Icons";

type Props = {
  track: TrackResult;
};

function formatDuration(ms: number): string {
  const total = Math.round(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function RichSharePreviewCard({ track }: Props) {
  return (
    <div className="rich-share-card">
      <div className="rich-share-header">
        <div className="rich-share-title">
          <strong>{track.artist}</strong>
        </div>
        <span className="rich-share-badge">Shared</span>
      </div>

      <div className="rich-share-content">
        <div className="rich-share-art">
          {track.albumArt ? (
            <img src={track.albumArt} alt={track.album} />
          ) : (
            <div className="rich-share-placeholder">No artwork</div>
          )}
        </div>

        <div className="rich-share-info">
          <h3 className="rich-share-song">{track.title}</h3>
          <p className="rich-share-album">
            {track.album}
            {track.releaseYear ? ` • ${track.releaseYear}` : ""}
          </p>
          <p className="rich-share-meta">
            {formatDuration(track.durationMs)} • Popularity: {track.popularity}/100
          </p>

          {track.youtube && (
            <div className="rich-share-youtube">
              <PlayIcon /> {track.youtube.viewCount.toLocaleString()} views
            </div>
          )}
        </div>
      </div>

      <div className="rich-share-footer">
        <a
          href={track.spotifyUrl}
          target="_blank"
          rel="noreferrer"
          className="btn-primary"
        >
          <PlayIcon /> Listen on Spotify
        </a>
        {track.youtube && (
          <a
            href={track.youtube.youtubeUrl}
            target="_blank"
            rel="noreferrer"
            className="btn-outline"
          >
            Watch Video
          </a>
        )}
      </div>
    </div>
  );
}
