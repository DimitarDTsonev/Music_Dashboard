import { Router } from "express";

const router = Router();

// In-memory storage (replace with actual database in production)
const favorites = new Map<string, any>();

// GET /api/favorites
router.get("/", (_req, res) => {
  try {
    const favoritesList = Array.from(favorites.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    res.json(favoritesList);
  } catch (error) {
    console.error("Failed to get favorites:", error);
    res.status(500).json({ error: "Failed to fetch favorites" });
  }
});

// POST /api/favorites/add
router.post("/add", (req, res) => {
  try {
    const { trackId, title, artist, albumArt, spotifyUrl } = req.body;

    if (!trackId || !title || !spotifyUrl) {
      return res.status(400).json({ error: "Missing required fields: trackId, title, spotifyUrl" });
    }

    if (favorites.has(trackId)) {
      return res.status(400).json({ error: "Already in favorites" });
    }

    const favorite = {
      id: favorites.size + 1,
      trackId,
      title,
      artist,
      albumArt: albumArt || null,
      spotifyUrl,
      createdAt: new Date().toISOString(),
    };

    favorites.set(trackId, favorite);

    res.json(favorite);
  } catch (error) {
    console.error("Failed to add favorite:", error);
    res.status(500).json({ error: "Failed to add favorite" });
  }
});

// DELETE /api/favorites/:trackId
router.delete("/:trackId", (req, res) => {
  try {
    const { trackId } = req.params;

    if (!favorites.has(trackId)) {
      return res.status(404).json({ error: "Favorite not found" });
    }

    favorites.delete(trackId);
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to remove favorite:", error);
    res.status(500).json({ error: "Failed to remove favorite" });
  }
});

export default router;