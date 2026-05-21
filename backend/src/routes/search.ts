import express from "express";
import { searchTracks, calculateAdvancedScore } from "../services/spotify.service.js";
import { findYoutubeMatch } from "../services/youtube.service.js";
import { getPlaylistTracks, searchPlaylists } from "../services/playlist.service.js";
import { recordIntegrationLog } from "../services/integration-log.service.js";

const router = express.Router();

function calculateMatchQuality(query: string, title: string, artist: string): number {
  const searchTerms = query.toLowerCase().split(/\s+/);
  const trackName = `${title} ${artist}`.toLowerCase();

  let matchCount = 0;
  for (const term of searchTerms) {
    if (trackName.includes(term)) matchCount++;
  }

  if (matchCount === searchTerms.length) return 100;
  if (matchCount >= searchTerms.length * 0.7) return 80;
  return 60;
}

router.get("/", async (req, res) => {
  const q = (req.query.q as string | undefined)?.trim();
  if (!q) return res.status(400).json({ error: "Query parameter 'q' is required" });

  try {
    const tracks = await searchTracks(q);

    const results = await Promise.all(
      tracks.map(async (track) => {
        const ytQuery = `${track.artist} ${track.title} official`;
        let youtubeUnavailable = false;
        const youtube = await findYoutubeMatch(ytQuery).catch((err) => {
          youtubeUnavailable = true;
          recordIntegrationLog({
            service: "youtube",
            action: "match",
            status: "error",
            detail: err instanceof Error ? err.message : "YouTube lookup failed",
          });
          return null;
        });

        const matchQuality = calculateMatchQuality(q, track.title, track.artist);
        const youtubeViewCount = youtube?.viewCount ?? 0;

        const { score, details } = calculateAdvancedScore(
          track.popularity,
          youtubeViewCount,
          track.releaseYear,
          matchQuality
        );

        return {
          ...track,
          youtube,
          youtubeUnavailable,
          score: score ?? 0,
          scoringDetails: details,
          popularity: track.popularity ?? 0,
        };
      })
    );

    results.sort((a, b) => b.score - a.score);

    res.json(results);
  } catch (err) {
    console.error("Search error:", err);
    res.status(502).json({ error: "Failed to fetch music data" });
  }
});

router.get("/playlists", async (req, res) => {
  const q = (req.query.q as string | undefined)?.trim();
  if (!q) return res.status(400).json({ error: "Query parameter 'q' is required" });

  try {
    const playlists = await searchPlaylists(q);
    const results = await Promise.all(
      playlists.map(async (playlist) => ({
        ...playlist,
        tracks: await getPlaylistTracks(playlist.id).catch(() => []),
      }))
    );

    res.json(results);
  } catch (err) {
    console.error("Playlist search error:", err);
    res.status(502).json({ error: "Failed to fetch playlist data" });
  }
});

export default router;
