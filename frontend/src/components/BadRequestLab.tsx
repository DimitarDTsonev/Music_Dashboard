import { useEffect, useMemo, useState } from "react";
import type { DemoRequestResult, DemoRequestScenario } from "../types";
import { getDemoRequestScenarios, runDemoRequest } from "../services/api";

type Props = {
  onRan?: () => void;
};

function prettyJson(value: unknown): string {
  if (value === undefined) return "No body";
  return JSON.stringify(value, null, 2);
}

function safeUrl(url: string): string {
  return url.replace(/([?&]key=)[^&]+/gi, "$1***").replace(/(Authorization=)[^&]+/gi, "$1***");
}

export default function BadRequestLab({ onRan }: Props) {
  const [scenarios, setScenarios] = useState<DemoRequestScenario[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<DemoRequestResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getDemoRequestScenarios()
      .then((items) => {
        setScenarios(items);
        setSelectedId(items[0]?.id ?? "");
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load demo requests"));
  }, []);

  const selected = useMemo(
    () => scenarios.find((item) => item.id === selectedId) ?? null,
    [scenarios, selectedId],
  );

  async function handleRun() {
    if (!selected) return;
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      const data = await runDemoRequest(selected.id);
      setResult(data);
      onRan?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run demo request");
    } finally {
      setRunning(false);
    }
  }

  return (
    <section className="bad-request-lab" aria-label="Bad request demo lab">
      <div className="bad-request-header">
        <div>
          <h2>Bad Request Lab</h2>
          <p>Prepared failing requests for explaining validation, auth, API keys, and fallback behavior.</p>
        </div>
        <span>{scenarios.length} prepared</span>
      </div>

      {error && <div className="bad-request-error">{error}</div>}

      {selected && (
        <div className="bad-request-grid">
          <div className="bad-request-list">
            {scenarios.map((scenario) => (
              <button
                key={scenario.id}
                className={`bad-request-item ${scenario.id === selected.id ? "active" : ""}`}
                onClick={() => {
                  setSelectedId(scenario.id);
                  setResult(null);
                }}
              >
                <span>{scenario.service}</span>
                <strong>{scenario.title}</strong>
                <small>Expected HTTP {scenario.expectedStatus}</small>
              </button>
            ))}
          </div>

          <div className="request-inspector">
            <div className="request-inspector-top">
              <div>
                <h3>{selected.title}</h3>
                <p>{selected.purpose}</p>
              </div>
              <button className="btn-primary" onClick={handleRun} disabled={running}>
                {running ? "Sending..." : `Send ${selected.method}`}
              </button>
            </div>

            <div className="talking-point">
              <strong>Talking point:</strong> {selected.talkingPoint}
            </div>

            <div className="request-code">
              <div><strong>{selected.method}</strong> {safeUrl(selected.url)}</div>
              <pre>{prettyJson({ headers: selected.headers ?? {}, body: selected.body })}</pre>
            </div>

            {result && (
              <div className={`request-result ${result.failedAsExpected ? "expected" : "unexpected"}`}>
                <div className="request-result-summary">
                  <strong>
                    {result.status ? `HTTP ${result.status}` : "Network error"}
                  </strong>
                  <span>{result.durationMs}ms</span>
                  <span>{result.failedAsExpected ? "Failed as expected" : "Unexpected result"}</span>
                </div>
                {result.error && <p>{result.error}</p>}
                <pre>{prettyJson(result.responseBody)}</pre>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
