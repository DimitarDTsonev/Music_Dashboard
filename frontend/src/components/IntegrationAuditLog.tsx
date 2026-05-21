import { useState } from "react";
import type { IntegrationLogEntry } from "../types";

type Props = {
  logs: IntegrationLogEntry[];
};

type FilterStatus = "all" | "success" | "error" | "warning" | "started";

function formatTime(value: string): string {
  return new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function getStatusIcon(status: string): string {
  switch (status) {
    case "success": return "✓";
    case "error": return "✕";
    case "warning": return "⚠";
    case "started": return "⟳";
    default: return "•";
  }
}

function countByStatus(logs: IntegrationLogEntry[]): Record<string, number> {
  return logs.reduce((acc, log) => {
    acc[log.status] = (acc[log.status] ?? 0) + 1;
    return acc;
  }, {} as Record<string, number>);
}

export default function IntegrationAuditLog({ logs }: Props) {
  const [filter, setFilter] = useState<FilterStatus>("all");

  const counts = countByStatus(logs);
  const filtered = filter === "all" ? logs : logs.filter((log) => log.status === filter);

  return (
    <section className="audit-log" aria-label="API audit log">
      <div className="audit-log-header">
        <div>
          <h2>Live API log</h2>
          <p className="audit-log-header-stats">
            {logs.length} total • ✓ {counts.success ?? 0} • ✕ {counts.error ?? 0} • ⚠ {counts.warning ?? 0} • ⟳ {counts.started ?? 0}
          </p>
        </div>
      </div>

      <div className="audit-log-filters">
        {(["all", "success", "error", "warning", "started"] as const).map((status) => (
          <button
            key={status}
            className={`audit-log-filter-btn ${filter === status ? "active" : ""}`}
            onClick={() => setFilter(status)}
          >
            {status === "all" ? "All" : status.charAt(0).toUpperCase() + status.slice(1)}
            {status !== "all" && ` (${counts[status] ?? 0})`}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="audit-log-empty">
          {logs.length === 0 ? "Run a search or share a track to populate the log." : `No ${filter} events.`}
        </p>
      ) : (
        <div className="audit-log-list">
          {filtered.slice(0, 15).map((log) => (
            <div key={log.id} className={`audit-log-item ${log.status}`}>
              <span className="audit-log-icon">{getStatusIcon(log.status)}</span>
              <span className="audit-log-time">
                {formatTime(log.at)}
                {log.durationMs !== undefined && <span className="audit-log-duration">({log.durationMs}ms)</span>}
              </span>
              <span className="audit-log-service">{log.service}</span>
              <span className="audit-log-action">{log.action}</span>
              <span className="audit-log-detail">{log.detail}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
