import { recordIntegrationLog } from "./integration-log.service.js";
import { requestWithRetry } from "./http-retry.service.js";

export type SpotifyTrack = {
  id: string;
  title: string;
  artist: string;
  album: string;
  albumArt: string;
  releaseYear: string;
  durationMs: number;
  popularity: number;
  spotifyUrl: string;
  previewUrl: string | null;
};

export type ScoringDetails = {
  spotifyPopularity: number;
  youtubeViewScore: number;
  releaseRecencyBoost: number;
  matchQualityScore: number;
};

let accessToken: string | null = null;
let tokenExpiresAt = 0;

async function getAccessToken(): Promise<string> {
  if (accessToken && Date.now() < tokenExpiresAt) return accessToken;

  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error("SPOTIFY_CLIENT_ID / SPOTIFY_CLIENT_SECRET missing");

  const creds = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  recordIntegrationLog({ service: "spotify", action: "token", status: "started", detail: "Requesting client credentials token" });
  const { data } = await requestWithRetry<{ access_token: string; expires_in: number }>({
    method: "POST",
    url: "https://accounts.spotify.com/api/token",
    data: "grant_type=client_credentials",
    headers: { Authorization: `Basic ${creds}`, "Content-Type": "application/x-www-form-urlencoded" },
  });

  accessToken = data.access_token as string;
  tokenExpiresAt = Date.now() + (data.expires_in as number) * 1000 - 30_000;
  recordIntegrationLog({ service: "spotify", action: "token", status: "success", detail: "Token cached for API calls" });
  return accessToken;
}

export async function searchTracks(query: string, limit = 8): Promise<SpotifyTrack[]> {
  const token = await getAccessToken();

  recordIntegrationLog({ service: "spotify", action: "search", status: "started", detail: query });
  const { data } = await requestWithRetry<{ tracks: { items: any[] } }>({
    method: "GET",
    url: "https://api.spotify.com/v1/search",
    headers: { Authorization: `Bearer ${token}` },
    params: { q: query, type: "track", limit },
  });
  recordIntegrationLog({ service: "spotify", action: "search", status: "success", detail: `${data.tracks.items.length} tracks returned` });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data.tracks.items as any[]).map((item) => ({
    id: item.id,
    title: item.name,
    artist: item.artists.map((a: { name: string }) => a.name).join(", "),
    album: item.album.name,
    albumArt: item.album.images[0]?.url ?? "",
    releaseYear: item.album.release_date?.slice(0, 4) ?? "",
    durationMs: item.duration_ms,
    popularity: item.popularity,
    spotifyUrl: item.external_urls.spotify,
    previewUrl: item.preview_url,
  }));
}

export function calculateAdvancedScore(
  spotifyPopularity: number,
  youtubeViewCount: number,
  releaseYear: string,
  matchQuality: number
): { score: number; details: ScoringDetails } {
  const currentYear = new Date().getFullYear();
  const releaseYearNum = parseInt(releaseYear, 10);
  const yearsDiff = currentYear - releaseYearNum;

  // Spotify popularity: 40% weight (0-100)
  const spotifyScore = spotifyPopularity * 0.4;

  // YouTube view score: 30% weight over a logarithmic 100K-10M range.
  const youtubeScore = calculateYoutubeScore(youtubeViewCount) * 0.3;

  // Release recency: 15% weight
  // New releases boost score, old releases have lower boost
  let recencyBoost = 0;
  if (yearsDiff <= 1) recencyBoost = 15; // Recent release
  else if (yearsDiff <= 3) recencyBoost = 12;
  else if (yearsDiff <= 5) recencyBoost = 8;
  else if (yearsDiff <= 10) recencyBoost = 4;
  else recencyBoost = 1;

  // Match quality: 15% weight
  // Exact match = 100, partial = 80, fuzzy = 60
  const matchScore = matchQuality * 0.15;

  const finalScore = Math.round(spotifyScore + youtubeScore + recencyBoost + matchScore);

  return {
    score: Math.min(100, Math.max(0, finalScore)),
    details: {
      spotifyPopularity: Math.round(spotifyScore),
      youtubeViewScore: Math.round(youtubeScore),
      releaseRecencyBoost: recencyBoost,
      matchQualityScore: Math.round(matchScore),
    },
  };
}

export function calculateYoutubeScore(viewCount: number): number {
  if (viewCount <= 100_000) return 0;
  const minLog = Math.log10(100_000);
  const maxLog = Math.log10(10_000_000);
  const normalized = ((Math.log10(viewCount) - minLog) / (maxLog - minLog)) * 100;
  return Math.min(100, Math.round(normalized));
}
