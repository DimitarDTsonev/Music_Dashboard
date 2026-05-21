import { useState } from "react";
import type { PlaylistResult } from "../types";

type Props = {
  playlist: PlaylistResult;
  onShare?: (playlist: PlaylistResult) => void;
};

export default function PlaylistCard({ playlist, onShare }: Props) {
  const [showTracks, setShowTracks] = useState(false);

  return (
    <article className="playlist-card">
      <div className="playlist-header">
        <div className="playlist-art">
          {playlist.imageUrl ? (
            <img src={playlist.imageUrl} alt={playlist.name} />
          ) : (
            <div className="playlist-art-placeholder">No Image</div>
          )}
        </div>

        <div className="playlist-info">
          <h3 className="playlist-name">{playlist.name}</h3>
          <p className="playlist-description">{playlist.description}</p>
          <span className="playlist-count">{playlist.trackCount} tracks</span>
        </div>
      </div>

      <div className="playlist-actions">
        <button
          className="btn-outline"
          onClick={() => setShowTracks(!showTracks)}
        >
          {showTracks ? "Hide" : "Show"} Tracks
        </button>

        <a
          href={playlist.spotifyUrl}
          target="_blank"
          rel="noreferrer"
          className="btn-outline"
        >
          Open on Spotify
        </a>

        {onShare && (
          <button className="btn-primary" onClick={() => onShare(playlist)}>
            Share
          </button>
        )}
      </div>

      {showTracks && playlist.tracks.length > 0 && (
        <div className="playlist-tracks">
          <h4>Tracks</h4>
          <ul>
            {playlist.tracks.map((track, idx) => (
              <li key={idx}>
                {track.title} - {track.artist}
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}
