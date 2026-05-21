import axios from "axios";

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

let accessToken: string | null = null;
let tokenExpiresAt = 0;

async function getAccessToken(): Promise<string> {
  if (accessToken && Date.now() < tokenExpiresAt) return accessToken;

  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error("SPOTIFY_CLIENT_ID / SPOTIFY_CLIENT_SECRET missing");

  const creds = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const { data } = await axios.post(
    "https://accounts.spotify.com/api/token",
    "grant_type=client_credentials",
    {
      headers: {
        Authorization: `Basic ${creds}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
    }
  );

  accessToken = data.access_token as string;
  tokenExpiresAt = Date.now() + (data.expires_in as number) * 1000 - 30_000;
  return accessToken;
}

export async function searchPlaylists(query: string): Promise<PlaylistResult[]> {
  const token = await getAccessToken();

  const { data } = await axios.get("https://api.spotify.com/v1/search", {
    headers: { Authorization: `Bearer ${token}` },
    params: { q: query, type: "playlist", limit: 5 },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data.playlists.items as any[])
    .filter((item) => item.tracks.total > 0)
    .slice(0, 5)
    .map((item) => ({
      id: item.id,
      name: item.name,
      description: item.description || "No description",
      imageUrl: item.images[0]?.url || "",
      spotifyUrl: item.external_urls.spotify,
      trackCount: item.tracks.total,
      tracks: [], // Will be populated separately
    }));
}

export async function getPlaylistTracks(playlistId: string): Promise<PlaylistTrack[]> {
  const token = await getAccessToken();

  const { data } = await axios.get(
    `https://api.spotify.com/v1/playlists/${playlistId}/tracks`,
    {
      headers: { Authorization: `Bearer ${token}` },
      params: { limit: 10 },
    }
  );

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data.items as any[])
    .filter((item) => item.track)
    .map((item) => ({
      id: item.track.id,
      title: item.track.name,
      artist: item.track.artists.map((a: { name: string }) => a.name).join(", "),
    }));
}
