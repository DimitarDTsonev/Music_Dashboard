import dotenv from "dotenv";
dotenv.config();

import express, { type Request, type Response } from "express";
import cors from "cors";
import searchRouter from "./routes/search.js";
import shareRouter from "./routes/share.js";
import channelsRouter from "./routes/channels.js";
import favoritesRouter from "./routes/favorites.js";
import historyRouter from "./routes/history.js";
import integrationsRouter from "./routes/integrations.js";
import { initBotSession } from "./services/messenger.service.js";

const app = express();

app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173",
  credentials: true,
}));
app.use(express.json());

app.use("/api/search", searchRouter);
app.use("/api/share", shareRouter);
app.use("/api/channels", channelsRouter);
app.use("/api/favorites", favoritesRouter);
app.use("/api/search/history", historyRouter);
app.use("/api/integrations", integrationsRouter);

app.get("/api/health", (_req: Request, res: Response) => res.json({ status: "ok" }));

const PORT = process.env.PORT || 3001;

initBotSession()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Music Dashboard backend running at http://localhost:${PORT}`);
    });
  })
  .catch((err: Error) => {
    console.error("Failed to initialise bot session:", err.message);
    console.error("Check MESSENGER_BOT_EMAIL / MESSENGER_BOT_PASSWORD in .env");
    process.exit(1);
  });
