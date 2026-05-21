import express from "express";
import { postToChannel } from "../services/messenger.service.js";
import { recordIntegrationLog } from "../services/integration-log.service.js";
import type { YoutubeMatch } from "../services/youtube.service.js";
import type { ScoringDetails, SpotifyTrack } from "../services/spotify.service.js";

const router = express.Router();

type ShareBody = {
  track: SpotifyTrack & {
    youtube: YoutubeMatch | null;
    youtubeUnavailable?: boolean;
    score: number;
    scoringDetails?: ScoringDetails;
  };
  channelId: number;
};

export function formatMessage(track: ShareBody["track"]): string {
  const duration = formatDuration(track.durationMs);
  const lines = [
    `**${track.artist} — ${track.title}**`,
    `${track.album}${track.releaseYear ? ` • ${track.releaseYear}` : ""} • ${duration}`,
    `Score: **${track.score}/100** (Popularity: ${track.popularity})`,
    `Spotify: ${track.spotifyUrl}`,
  ];
  if (track.youtube) {
    lines.push(`YouTube: ${track.youtube.youtubeUrl}`);
  }
  return lines.join("\n");
}

function buildMetadata(track: ShareBody["track"]) {
  return {
    integration: "music-dashboard",
    title: track.title,
    artist: track.artist,
    album: track.album,
    albumArt: track.albumArt,
    releaseYear: track.releaseYear,
    durationMs: track.durationMs,
    score: track.score,
    spotifyPopularity: track.popularity,
    spotifyUrl: track.spotifyUrl,
    previewUrl: track.previewUrl,
    youtubeUrl: track.youtube?.youtubeUrl ?? null,
    youtubeViewCount: track.youtube?.viewCount ?? 0,
    youtubeThumbnailUrl: track.youtube?.thumbnailUrl ?? null,
    youtubeUnavailable: !!track.youtubeUnavailable,
    scoringDetails: track.scoringDetails ?? null,
  };
}

function formatDuration(ms: number): string {
  const total = Math.round(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

// POST /api/share
// Body: { track: TrackResult, channelId: number }
router.post("/", async (req, res) => {
  const { track, channelId } = req.body as Partial<ShareBody>;

  if (!track || !channelId) {
    return res.status(400).json({ error: "track and channelId are required" });
  }

  try {
    const content = formatMessage(track);
    recordIntegrationLog({ service: "dashboard", action: "share", status: "started", detail: `${track.artist} - ${track.title}` });
    await postToChannel(channelId, content, buildMetadata(track));
    recordIntegrationLog({ service: "dashboard", action: "share", status: "success", detail: `Posted to channel ${channelId}` });
    res.json({ success: true });
  } catch (err) {
    console.error("Share error:", err);
    recordIntegrationLog({
      service: "dashboard",
      action: "share",
      status: "error",
      detail: err instanceof Error ? err.message : "Failed to post to Instant Messenger",
    });
    res.status(502).json({ error: "Failed to post to Instant Messenger" });
  }
});

export default router;
