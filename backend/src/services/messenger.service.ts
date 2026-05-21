import axios, { type AxiosInstance } from "axios";
import { readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { recordIntegrationLog } from "./integration-log.service.js";

export type MessengerChannel = {
  id: number;
  name: string;
  description: string;
  is_private: number;
};

const SESSION_FILE = join(process.cwd(), ".bot-session.json");

let jwt: string | null = null;

// ── Session persistence ────────────────────────────────────────

function saveSession(token: string): void {
  writeFileSync(SESSION_FILE, JSON.stringify({ token }), "utf8");
}

function loadSession(): string | null {
  try {
    const raw   = readFileSync(SESSION_FILE, "utf8");
    const token = (JSON.parse(raw) as { token: string }).token;

    // Decode the JWT payload (no signature check needed — just check expiry)
    const payload = JSON.parse(
      Buffer.from(token.split(".")[1], "base64url").toString("utf8"),
    ) as { exp: number };

    // Treat as expired if less than 1 day remains
    const validFor = payload.exp * 1000 - Date.now();
    if (validFor > 86_400_000) return token;

    return null; // expired or nearly expired — will re-login
  } catch {
    return null;
  }
}

// ── HTTP client factory ────────────────────────────────────────

function client(): AxiosInstance {
  const base = process.env.MESSENGER_URL || "http://localhost:4000";
  return axios.create({
    baseURL: base,
    headers: jwt ? { Authorization: `Bearer ${jwt}` } : {},
  });
}

// ── Auth ───────────────────────────────────────────────────────

async function login(): Promise<void> {
  const email    = process.env.MESSENGER_BOT_EMAIL;
  const password = process.env.MESSENGER_BOT_PASSWORD;
  if (!email || !password) throw new Error("MESSENGER_BOT_EMAIL / MESSENGER_BOT_PASSWORD missing");

  const base = process.env.MESSENGER_URL || "http://localhost:4000";
  recordIntegrationLog({ service: "messenger", action: "login", status: "started", detail: base });
  const { data } = await axios.post(`${base}/api/auth/login`, { email, password });
  jwt = data.token as string;
  saveSession(jwt);
  recordIntegrationLog({ service: "messenger", action: "login", status: "success", detail: "Bot JWT session established" });
}

// Called once on server startup.
// Tries to restore a cached session first; only hits the network if needed.
export async function initBotSession(): Promise<void> {
  const cached = loadSession();
  if (cached) {
    jwt = cached;
    console.log("Music bot session restored from cache");
    return;
  }
  await login();
  console.log("Music bot logged in to Instant Messenger");
}

// ── API helpers ────────────────────────────────────────────────

async function withRelogin<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (axios.isAxiosError(err) && err.response?.status === 401) {
      await login();
      return fn();
    }
    throw err;
  }
}

export async function getChannels(): Promise<MessengerChannel[]> {
  return withRelogin(async () => {
    recordIntegrationLog({ service: "messenger", action: "channels", status: "started", detail: "Fetching public channels" });
    const { data } = await client().get("/api/channels");
    recordIntegrationLog({ service: "messenger", action: "channels", status: "success", detail: `${data.channels?.length ?? 0} channels returned` });
    return (data as { channels: MessengerChannel[] }).channels;
  });
}

export async function postToChannel(channelId: number, content: string, metadata?: object): Promise<void> {
  return withRelogin(async () => {
    recordIntegrationLog({ service: "messenger", action: "webhook", status: "started", detail: `Posting to channel ${channelId}` });
    await client().post("/api/integrations/webhook", {
      channelId,
      content,
      source: "music-dashboard",
      metadata,
    });
    recordIntegrationLog({ service: "messenger", action: "webhook", status: "success", detail: "message:new broadcast requested" });
  });
}

export async function getMessengerHealth(): Promise<{ ok: boolean; detail: string }> {
  return withRelogin(async () => {
    const { data } = await client().get("/api/integrations/health");
    return { ok: data.status === "ok", detail: data.webhook || "/api/integrations/webhook" };
  });
}
