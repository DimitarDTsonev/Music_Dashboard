export type YoutubeMatch = {
  videoId: string;
  title: string;
  channelTitle: string;
  viewCount: number;
  youtubeUrl: string;
  thumbnailUrl: string;
};

export type TrackResult = {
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
  youtube: YoutubeMatch | null;
  youtubeUnavailable?: boolean;
  score: number;
  scoringDetails?: ScoringDetails;
  isFavorited?: boolean;
};

export type Channel = {
  id: number;
  name: string;
  description: string;
  is_private: number;
};

export type Favorite = {
  id: number;
  trackId: string;
  title: string;
  artist: string;
  albumArt: string;
  spotifyUrl: string;
  createdAt: string;
};

export type SearchHistoryItem = {
  id: number;
  query: string;
  resultCount: number;
  topResultClicked: boolean;
  sharedToChannel: boolean;
  createdAt: string;
};

export type ScoringDetails = {
  spotifyPopularity: number;
  youtubeViewScore: number;
  releaseRecencyBoost: number;
  matchQualityScore: number;
};

export type PlaylistTrack = {
  id: string;
  title: string;
  artist: string;
};

export type PlaylistResult = {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  spotifyUrl: string;
  trackCount: number;
  tracks: PlaylistTrack[];
};

export type IntegrationLogEntry = {
  id: number;
  at: string;
  service: "spotify" | "youtube" | "messenger" | "dashboard";
  action: string;
  status: "started" | "success" | "warning" | "error";
  detail?: string;
  durationMs?: number;
};

export type IntegrationHealth = {
  status: "ok" | "degraded";
  checks: {
    spotifyCredentials: boolean;
    youtubeApiKey: boolean;
    messenger: { ok: boolean; detail: string };
  };
};

export type DemoRequestScenario = {
  id: string;
  title: string;
  service: "dashboard" | "spotify" | "youtube" | "messenger";
  purpose: string;
  method: "GET" | "POST";
  url: string;
  headers?: Record<string, string>;
  body?: unknown;
  expectedStatus: number;
  talkingPoint: string;
};

export type DemoRequestResult = {
  scenario: DemoRequestScenario;
  status: number | null;
  durationMs: number;
  failedAsExpected: boolean;
  responseBody: unknown;
  error?: string;
};
