import { useEffect, useState } from "react";
import type { Favorite } from "../types";
import { getFavorites } from "../services/api";
import { HeartIcon } from "./Icons";

type Props = {
  onSelectTrack?: (favorite: Favorite) => void;
};

export default function FavoritesView({ onSelectTrack }: Props) {
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadFavorites();
  }, []);

  const loadFavorites = async () => {
    try {
      setLoading(true);
      const data = await getFavorites();
      setFavorites(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load favorites");
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="favorites-view">Loading saved tracks...</div>;
  if (error) return <div className="favorites-view error">{error}</div>;
  if (favorites.length === 0) {
    return (
      <div className="favorites-view empty">
        <HeartIcon /> No saved tracks yet. Start saving your favorites!
      </div>
    );
  }

  return (
    <div className="favorites-view">
      <h2>Saved Tracks ({favorites.length})</h2>
      <div className="favorites-list">
        {favorites.map((fav) => (
          <div
            key={fav.id}
            className="favorite-item"
            onClick={() => onSelectTrack?.(fav)}
          >
            {fav.albumArt && <img src={fav.albumArt} alt={fav.title} />}
            <div className="favorite-info">
              <div className="favorite-title">{fav.title}</div>
              <div className="favorite-artist">{fav.artist}</div>
              <div className="favorite-date">
                Saved {new Date(fav.createdAt).toLocaleDateString()}
              </div>
            </div>
            <a
              href={fav.spotifyUrl}
              target="_blank"
              rel="noreferrer"
              className="btn-outline"
              onClick={(e) => e.stopPropagation()}
            >
              Open
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
