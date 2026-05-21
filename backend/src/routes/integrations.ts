import express from "express";
import { getIntegrationLogs } from "../services/integration-log.service.js";
import { getMessengerHealth } from "../services/messenger.service.js";
import { getDemoRequestScenarios, runDemoRequest } from "../services/demo-request.service.js";

const router = express.Router();

router.get("/health", async (_req, res) => {
  const checks = {
    spotifyCredentials: !!(process.env.SPOTIFY_CLIENT_ID && process.env.SPOTIFY_CLIENT_SECRET),
    youtubeApiKey: !!process.env.YOUTUBE_API_KEY,
    messenger: { ok: false, detail: "not checked" },
  };

  try {
    checks.messenger = await getMessengerHealth();
  } catch (err) {
    checks.messenger = {
      ok: false,
      detail: err instanceof Error ? err.message : "Messenger health check failed",
    };
  }

  const ok = checks.spotifyCredentials && checks.youtubeApiKey && checks.messenger.ok;
  res.status(ok ? 200 : 503).json({ status: ok ? "ok" : "degraded", checks });
});

router.get("/logs", (_req, res) => {
  res.json({ logs: getIntegrationLogs() });
});

router.get("/demo-requests", (_req, res) => {
  res.json({ scenarios: getDemoRequestScenarios() });
});

router.post("/demo-requests/:id/run", async (req, res) => {
  try {
    const result = await runDemoRequest(req.params.id);
    res.json(result);
  } catch (err) {
    res.status(404).json({ error: err instanceof Error ? err.message : "Unknown demo request scenario" });
  }
});

export default router;
