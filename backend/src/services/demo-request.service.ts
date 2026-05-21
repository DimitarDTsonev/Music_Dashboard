import axios, { type AxiosRequestConfig } from "axios";
import { recordIntegrationLog } from "./integration-log.service.js";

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

function localBaseUrl(): string {
  return `http://127.0.0.1:${process.env.PORT || 3001}`;
}

function messengerBaseUrl(): string {
  return process.env.MESSENGER_URL || "http://localhost:4000";
}

function buildScenarios(): DemoRequestScenario[] {
  return [
    // ── 2xx Success Examples ──
    {
      id: "dashboard-search-valid",
      title: "Valid search query (200 OK)",
      service: "dashboard",
      purpose: "Показва успешна заявка с правилни параметри.",
      method: "GET",
      url: `${localBaseUrl()}/api/search?q=adele`,
      expectedStatus: 200,
      talkingPoint: "Когато query е валиден, API връща 200 с резултатите от Spotify и YouTube.",
    },
    {
      id: "integrations-health-check",
      title: "Health check (200 OK)",
      service: "dashboard",
      purpose: "Показва системната здравина и интеграциите.",
      method: "GET",
      url: `${localBaseUrl()}/api/integrations/health`,
      expectedStatus: 200,
      talkingPoint: "Health endpoint връща статуса на всички интеграции - Spotify, YouTube, Messenger.",
    },
    {
      id: "integrations-logs-success",
      title: "Fetch API logs (200 OK)",
      service: "dashboard",
      purpose: "Показва всички записани API заявки.",
      method: "GET",
      url: `${localBaseUrl()}/api/integrations/logs`,
      expectedStatus: 200,
      talkingPoint: "Этот endpoint събира всички логове от интеграциите в реално време.",
    },

    // ── 3xx Redirect Examples ──
    {
      id: "spotify-oauth-redirect",
      title: "Spotify OAuth redirect (307 Temporary)",
      service: "spotify",
      purpose: "Показва как OAuth преваява потребителя към login.",
      method: "GET",
      url: "https://accounts.spotify.com/authorize?client_id=invalid&response_type=code&redirect_uri=http://localhost:5174/callback&scope=",
      expectedStatus: 307,
      talkingPoint: "OAuth endpoints редиректват потребителя. Frontend пренаправя към авторизация.",
    },

    // ── 4xx Client Errors ──
    {
      id: "dashboard-search-missing-query",
      title: "Search without q parameter (400 Bad Request)",
      service: "dashboard",
      purpose: "Показва backend validation преди да се стигне до Spotify.",
      method: "GET",
      url: `${localBaseUrl()}/api/search`,
      expectedStatus: 400,
      talkingPoint: "Search endpoint-ът изисква query параметър. Това спира лошата заявка рано и не харчи външен API quota.",
    },
    {
      id: "dashboard-share-empty-body",
      title: "Share without track/channel (400 Bad Request)",
      service: "dashboard",
      purpose: "Показва защита на вътрешния share endpoint.",
      method: "POST",
      url: `${localBaseUrl()}/api/share`,
      headers: { "Content-Type": "application/json" },
      body: {},
      expectedStatus: 400,
      talkingPoint: "Share endpoint-ът няма право да праща празно съобщение към Messenger webhook-а.",
    },
    {
      id: "spotify-missing-token",
      title: "Spotify without Bearer token (401 Unauthorized)",
      service: "spotify",
      purpose: "Показва защо OAuth token-ът се пази и добавя само от backend-а.",
      method: "GET",
      url: "https://api.spotify.com/v1/search?q=adele&type=track&limit=1",
      expectedStatus: 401,
      talkingPoint: "Spotify отказва заявката без Authorization: Bearer token. Затова client secret не се праща към frontend-а.",
    },
    {
      id: "youtube-missing-key",
      title: "YouTube without API key (403 Forbidden)",
      service: "youtube",
      purpose: "Показва как публичен API отказва заявка без key/quota identity.",
      method: "GET",
      url: "https://www.googleapis.com/youtube/v3/search?part=snippet&q=adele&type=video&maxResults=1",
      expectedStatus: 403,
      talkingPoint: "YouTube Data API изисква key. При failure нашият search flow връща Spotify резултатите с fallback.",
    },
    {
      id: "messenger-webhook-no-auth",
      title: "Messenger webhook without JWT (401 Unauthorized)",
      service: "messenger",
      purpose: "Показва защо bot account-ът се логва и пази JWT session.",
      method: "POST",
      url: `${messengerBaseUrl()}/api/integrations/webhook`,
      headers: { "Content-Type": "application/json" },
      body: { channelId: 1, content: "Unauthorized demo message" },
      expectedStatus: 401,
      talkingPoint: "Webhook-ът е интеграционна врата към чата, затова отказва заявки без валиден JWT.",
    },
    {
      id: "dashboard-invalid-route",
      title: "Invalid API route (404 Not Found)",
      service: "dashboard",
      purpose: "Показва как системата обработва неизвестни endpoints.",
      method: "GET",
      url: `${localBaseUrl()}/api/nonexistent`,
      expectedStatus: 404,
      talkingPoint: "Unknown routes връщат 404. Това помага при debugging на typos в API calls.",
    },

    // ── 5xx Server Errors ──
    {
      id: "spotify-rate-limit-demo",
      title: "Spotify rate limit simulation (429 Too Many Requests)",
      service: "spotify",
      purpose: "Показва как се обработва rate limiting от външен API.",
      method: "GET",
      url: "https://api.spotify.com/v1/search?q=test&type=track&limit=1",
      expectedStatus: 429,
      talkingPoint: "Spotify ограничава заявките. Нашият retry logic на backend обработва това прозрачно.",
    },
    {
      id: "youtube-quota-exceeded",
      title: "YouTube quota exceeded (403 Quota Exceeded)",
      service: "youtube",
      purpose: "Показва как падат външни API при надвишение на quota.",
      method: "GET",
      url: "https://www.googleapis.com/youtube/v3/search?part=snippet&q=test&type=video&key=invalid_key_for_demo",
      expectedStatus: 403,
      talkingPoint: "YouTube quota може да бъде надвишена. Search fallback гарантира че потребителят вижда Spotify резултати.",
    },
  ];
}

export function getDemoRequestScenarios(): DemoRequestScenario[] {
  return buildScenarios();
}

function requestConfig(scenario: DemoRequestScenario): AxiosRequestConfig {
  return {
    method: scenario.method,
    url: scenario.url,
    headers: scenario.headers,
    data: scenario.body,
    timeout: 7000,
    validateStatus: () => true,
  };
}

function getStatusCategory(status: number): "success" | "error" | "warning" {
  if (status >= 200 && status < 300) return "success";
  if (status >= 300 && status < 400) return "warning";
  return "error";
}

export async function runDemoRequest(id: string): Promise<DemoRequestResult> {
  const scenario = buildScenarios().find((item) => item.id === id);
  if (!scenario) throw new Error("Unknown demo request scenario");

  recordIntegrationLog({
    service: scenario.service,
    action: "demo-request",
    status: "started",
    detail: scenario.title,
  });

  const started = Date.now();
  try {
    const response = await axios.request(requestConfig(scenario));
    const durationMs = Date.now() - started;
    const failedAsExpected = response.status === scenario.expectedStatus;
    const statusCategory = getStatusCategory(response.status);
    const logStatus = failedAsExpected ? statusCategory : "warning";

    recordIntegrationLog({
      service: scenario.service,
      action: "demo-request",
      status: logStatus,
      detail: `${scenario.title} -> HTTP ${response.status}`,
    });

    return {
      scenario,
      status: response.status,
      durationMs,
      failedAsExpected,
      responseBody: response.data,
    };
  } catch (err) {
    const durationMs = Date.now() - started;
    const message = err instanceof Error ? err.message : "Request failed";

    recordIntegrationLog({
      service: scenario.service,
      action: "demo-request",
      status: "error",
      detail: `${scenario.title} -> ${message}`,
    });

    return {
      scenario,
      status: null,
      durationMs,
      failedAsExpected: false,
      responseBody: null,
      error: message,
    };
  }
}
