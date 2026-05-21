export type IntegrationLogStatus = "started" | "success" | "warning" | "error";

export type IntegrationLogEntry = {
  id: number;
  at: string;
  service: "spotify" | "youtube" | "messenger" | "dashboard";
  action: string;
  status: IntegrationLogStatus;
  detail?: string;
  durationMs?: number;
};

const MAX_LOGS = 80;
const logs: IntegrationLogEntry[] = [];
let nextId = 1;

export function recordIntegrationLog(entry: Omit<IntegrationLogEntry, "id" | "at">): IntegrationLogEntry {
  const log = {
    id: nextId++,
    at: new Date().toISOString(),
    ...entry,
  };
  logs.unshift(log);
  if (logs.length > MAX_LOGS) logs.length = MAX_LOGS;
  return log;
}

export function updateIntegrationLogDuration(id: number, durationMs: number): void {
  const log = logs.find((l) => l.id === id);
  if (log) log.durationMs = durationMs;
}

export function getIntegrationLogs(): IntegrationLogEntry[] {
  return logs;
}

export function clearIntegrationLogs(): void {
  logs.length = 0;
  nextId = 1;
}

