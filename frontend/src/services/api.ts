import type {
  TrackResult,
  Channel,
  Favorite,
  SearchHistoryItem,
  PlaylistResult,
  IntegrationHealth,
  IntegrationLogEntry,
  DemoRequestScenario,
  DemoRequestResult,
} from "../types";

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const errorMsg = (body as { error?: string }).error ?? `HTTP ${res.status}`;
    throw new Error(errorMsg);
  }
  return res.json() as Promise<T>;
}

const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

export async function searchTracks(query: string): Promise<TrackResult[]> {
  const res = await fetch(`${API_BASE}/search?q=${encodeURIComponent(query)}`);
  return handleResponse<TrackResult[]>(res);
}

export async function searchPlaylists(query: string): Promise<PlaylistResult[]> {
  const res = await fetch(`${API_BASE}/search/playlists?q=${encodeURIComponent(query)}`);
  return handleResponse<PlaylistResult[]>(res);
}

export async function getChannels(): Promise<Channel[]> {
  const res = await fetch(`${API_BASE}/channels`);
  return handleResponse<Channel[]>(res);
}

export async function shareTrack(track: TrackResult, channelId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/share`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ track, channelId }),
  });
  await handleResponse<{ success: boolean }>(res);
}

export async function getIntegrationHealth(): Promise<IntegrationHealth> {
  const res = await fetch(`${API_BASE}/integrations/health`);
  const body = await res.json().catch(() => null) as IntegrationHealth | null;
  if (body?.checks) return body;
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return body as IntegrationHealth;
}

export async function getIntegrationLogs(): Promise<IntegrationLogEntry[]> {
  const res = await fetch(`${API_BASE}/integrations/logs`);
  const data = await handleResponse<{ logs: IntegrationLogEntry[] }>(res);
  return data.logs;
}

export async function getDemoRequestScenarios(): Promise<DemoRequestScenario[]> {
  const res = await fetch(`${API_BASE}/integrations/demo-requests`);
  const data = await handleResponse<{ scenarios: DemoRequestScenario[] }>(res);
  return data.scenarios;
}

export async function runDemoRequest(id: string): Promise<DemoRequestResult> {
  const res = await fetch(`${API_BASE}/integrations/demo-requests/${encodeURIComponent(id)}/run`, {
    method: "POST",
  });
  return handleResponse<DemoRequestResult>(res);
}

// Favorites
export async function getFavorites(): Promise<Favorite[]> {
  try {
    const res = await fetch(`${API_BASE}/favorites`);
    return await handleResponse<Favorite[]>(res);
  } catch (error) {
    console.warn("Failed to fetch favorites:", error);
    return [];
  }
}

export async function addFavorite(track: TrackResult): Promise<Favorite> {
  const res = await fetch(`${API_BASE}/favorites/add`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      trackId: track.id,
      title: track.title,
      artist: track.artist,
      albumArt: track.albumArt,
      spotifyUrl: track.spotifyUrl,
    }),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: "Failed to add favorite" }));
    throw new Error((error as { error?: string }).error || "Failed to add favorite");
  }

  return res.json() as Promise<Favorite>;
}

export async function removeFavorite(trackId: string): Promise<void> {
  const res = await fetch(`${API_BASE}/favorites/${trackId}`, {
    method: "DELETE",
  });
  await handleResponse<{ success: boolean }>(res);
}

// Search History
export async function getSearchHistory(): Promise<SearchHistoryItem[]> {
  try {
    const res = await fetch(`${API_BASE}/search/history`);
    return await handleResponse<SearchHistoryItem[]>(res);
  } catch (error) {
    console.warn("Failed to fetch search history:", error);
    return [];
  }
}

export async function recordSearch(
  query: string,
  resultCount: number,
  topResultClicked: boolean = false
): Promise<void> {
  try {
    const res = await fetch(`${API_BASE}/search/history`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, resultCount, topResultClicked }),
    });
    await handleResponse<{ success: boolean }>(res);
  } catch (error) {
    console.warn("Failed to record search:", error);
  }
}

export async function getTrendingSearches(): Promise<any[]> {
  try {
    const res = await fetch(`${API_BASE}/search/history/trending`);
    return await handleResponse<any[]>(res);
  } catch (error) {
    console.warn("Failed to fetch trending searches:", error);
    return [];
  }
}
