import { recordIntegrationLog } from "./integration-log.service.js";
import { requestWithRetry } from "./http-retry.service.js";

export type YoutubeMatch = {
  videoId: string;
  title: string;
  channelTitle: string;
  viewCount: number;
  youtubeUrl: string;
  thumbnailUrl: string;
};

export async function findYoutubeMatch(query: string): Promise<YoutubeMatch | null> {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) throw new Error("YOUTUBE_API_KEY missing");

  // Search for the video
  recordIntegrationLog({ service: "youtube", action: "search", status: "started", detail: query });
  const searchRes = await requestWithRetry<{ items: any[] }>({
    method: "GET",
    url: "https://www.googleapis.com/youtube/v3/search",
    params: { part: "snippet", q: query, type: "video", maxResults: 1, key: apiKey },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const items = searchRes.data.items as any[];
  if (!items.length) {
    recordIntegrationLog({ service: "youtube", action: "search", status: "warning", detail: "No video match found" });
    return null;
  }

  const videoId: string = items[0].id.videoId;

  // Fetch view count from the statistics endpoint
  recordIntegrationLog({ service: "youtube", action: "stats", status: "started", detail: videoId });
  const statsRes = await requestWithRetry<{ items: any[] }>({
    method: "GET",
    url: "https://www.googleapis.com/youtube/v3/videos",
    params: { part: "statistics,snippet", id: videoId, key: apiKey },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const video = (statsRes.data.items as any[])[0];
  if (!video) {
    recordIntegrationLog({ service: "youtube", action: "stats", status: "warning", detail: "Video stats not found" });
    return null;
  }

  recordIntegrationLog({ service: "youtube", action: "match", status: "success", detail: video.snippet.title });

  return {
    videoId,
    title:        video.snippet.title,
    channelTitle: video.snippet.channelTitle,
    viewCount:    parseInt(video.statistics.viewCount ?? "0", 10),
    youtubeUrl:   `https://www.youtube.com/watch?v=${videoId}`,
    thumbnailUrl: video.snippet.thumbnails?.medium?.url ?? "",
  };
}

export function calcYoutubeScore(viewCount: number): number {
  // Logarithmic scale: 100K views -> 0, 1M -> 50, 10M -> 100.
  if (viewCount <= 100_000) return 0;
  const minLog = Math.log10(100_000);
  const maxLog = Math.log10(10_000_000);
  const normalized = ((Math.log10(viewCount) - minLog) / (maxLog - minLog)) * 100;
  return Math.min(100, Math.round(normalized));
}
