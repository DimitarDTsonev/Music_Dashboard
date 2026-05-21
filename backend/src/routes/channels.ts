import express from "express";
import { getChannels } from "../services/messenger.service.js";

const router = express.Router();

// GET /api/channels
// Proxies the channel list from Instant Messenger (bot account only sees public channels).
router.get("/", async (_req, res) => {
  try {
    const channels = await getChannels();
    res.json(channels);
  } catch (err) {
    console.error("Channels proxy error:", err);
    res.status(502).json({ error: "Failed to fetch channels from Instant Messenger" });
  }
});

export default router;
