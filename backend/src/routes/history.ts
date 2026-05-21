import { Router } from "express";

const router = Router();

// In-memory storage for search history
const searchHistory: any[] = [];

// GET /api/search/history
router.get("/", (_req, res) => {
  try {
    const sorted = [...searchHistory].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    res.json(sorted.slice(0, 50));
  } catch (error) {
    console.error("Failed to fetch history:", error);
    res.status(500).json({ error: "Failed to fetch search history" });
  }
});

// POST /api/search/history
router.post("/", (req, res) => {
  try {
    const { query, resultCount, topResultClicked } = req.body;

    if (!query || !query.trim()) {
      return res.status(400).json({ error: "Query is required" });
    }

    const historyItem = {
      id: searchHistory.length + 1,
      query: query.trim(),
      resultCount: resultCount || 0,
      topResultClicked: topResultClicked ? 1 : 0,
      createdAt: new Date().toISOString(),
    };

    searchHistory.push(historyItem);

    res.json(historyItem);
  } catch (error) {
    console.error("Failed to record search:", error);
    res.status(500).json({ error: "Failed to record search" });
  }
});

// GET /api/search/history/trending
router.get("/trending", (_req, res) => {
  try {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const recent = searchHistory.filter(
      (item) => new Date(item.createdAt) > sevenDaysAgo
    );

    const queryMap = new Map<string, { count: number; clicks: number; lastSearched: string }>();

    recent.forEach((item) => {
      if (!queryMap.has(item.query)) {
        queryMap.set(item.query, {
          count: 0,
          clicks: 0,
          lastSearched: item.createdAt,
        });
      }

      const data = queryMap.get(item.query)!;
      data.count++;
      data.clicks += item.topResultClicked;
      data.lastSearched = item.createdAt;
    });

    const trending = Array.from(queryMap.entries())
      .map(([query, data]) => ({
        query,
        searchCount: data.count,
        clicks: data.clicks,
        lastSearched: data.lastSearched,
      }))
      .sort((a, b) => b.searchCount - a.searchCount)
      .slice(0, 10);

    res.json(trending);
  } catch (error) {
    console.error("Failed to fetch trending:", error);
    res.status(500).json({ error: "Failed to fetch trending searches" });
  }
});

export default router;

