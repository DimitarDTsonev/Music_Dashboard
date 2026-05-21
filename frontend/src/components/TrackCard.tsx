import { useState } from "react";
import type { TrackResult } from "../types";
import ScoreBadge from "./ScoreBadge";
import VideoInlinePlayer from "./VideoInlinePlayer";
import { HeartIcon, PlayIcon } from "./Icons";
import { addFavorite, removeFavorite } from "../services/api";

type Props = {
  track: TrackResult;
  onShare: (track: TrackResult) => void;
  onFavoriteChange?: (trackId: string, isFavorited: boolean) => void;
};

function formatDuration(ms: number): string {
  const total = Math.round(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function TrackCard({ track, onShare, onFavoriteChange }: Props) {
  const [isFavorited, setIsFavorited] = useState(track.isFavorited ?? false);
  const [isAddingFavorite, setIsAddingFavorite] = useState(false);

  const handleToggleFavorite = async () => {
    setIsAddingFavorite(true);
    try {
      if (isFavorited) {
        await removeFavorite(track.id);
        setIsFavorited(false);
        onFavoriteChange?.(track.id, false);
      } else {
        await addFavorite(track);
        setIsFavorited(true);
        onFavoriteChange?.(track.id, true);
      }
    } catch (error) {
      console.error("Failed to update favorite:", error);
    } finally {
      setIsAddingFavorite(false);
    }
  };

  return (
    <article className="track-card">
      <div className="track-card-art">
        {track.albumArt ? (
          <img src={track.albumArt} alt={track.album} />
        ) : (
          <div className="track-card-art-placeholder">No artwork</div>
        )}
        <ScoreBadge score={track.score} />
      </div>

      <div className="track-card-body">
        <div className="track-card-title">{track.title}</div>
        <div className="track-card-artist">{track.artist}</div>
        <div className="track-card-meta">
          {track.album}
          {track.releaseYear ? ` • ${track.releaseYear}` : ""}
          {" • "}
          {formatDuration(track.durationMs)}
        </div>

        {track.youtube && (
          <div className="track-card-yt">
            <VideoInlinePlayer
              videoId={track.youtube.videoId}
              title={track.youtube.title}
              channelTitle={track.youtube.channelTitle}
              viewCount={track.youtube.viewCount}
            />
          </div>
        )}
        {!track.youtube && track.youtubeUnavailable && (
          <div className="track-card-api-note">YouTube match unavailable. Spotify data is still shown.</div>
        )}

        <div className="track-card-actions">
          <a
            className="btn-outline btn-spotify"
            href={track.spotifyUrl}
            target="_blank"
            rel="noreferrer"
          >
            <PlayIcon /> Play on Spotify
          </a>

          {track.previewUrl && (
            <audio controls src={track.previewUrl} className="track-card-preview" />
          )}

          <button
            className={`btn-favorite ${isFavorited ? "favorited" : ""}`}
            onClick={handleToggleFavorite}
            disabled={isAddingFavorite}
            aria-label={isFavorited ? "Remove from favorites" : "Add to favorites"}
          >
            <HeartIcon filled={isFavorited} />
            {isFavorited ? "Saved" : "Save"}
          </button>

          <button className="btn-primary" onClick={() => onShare(track)}>
            Share
          </button>
        </div>
      </div>
    </article>
  );
}
