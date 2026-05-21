import { useEffect, useState } from "react";
import type { IntegrationHealth, IntegrationLogEntry, TrackResult } from "./types";
import { getIntegrationHealth, getIntegrationLogs, recordSearch, searchTracks } from "./services/api";
import SearchBar from "./components/SearchBar";
import SearchHistory from "./components/SearchHistory";
import TrackCard from "./components/TrackCard";
import ShareModal from "./components/ShareModal";
import IntegrationFlowPanel, { type FlowStepId } from "./components/IntegrationFlowPanel";
import IntegrationAuditLog from "./components/IntegrationAuditLog";
import BadRequestLab from "./components/BadRequestLab";

export default function App() {
  const [results, setResults]         = useState<TrackResult[]>([]);
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState<string | null>(null);
  const [shareTrack, setShareTrack]   = useState<TrackResult | null>(null);
  const [lastQuery, setLastQuery]     = useState("");
  const [flowStep, setFlowStep]       = useState<FlowStepId>("idle");
  const [health, setHealth]           = useState<IntegrationHealth | null>(null);
  const [logs, setLogs]               = useState<IntegrationLogEntry[]>([]);

  async function refreshLogs() {
    try {
      setLogs(await getIntegrationLogs());
    } catch (err) {
      console.warn("Failed to load integration logs:", err);
    }
  }

  useEffect(() => {
    getIntegrationHealth()
      .then(setHealth)
      .catch((err) => console.warn("Failed to load integration health:", err));
    refreshLogs();
    const id = window.setInterval(refreshLogs, 3000);
    return () => window.clearInterval(id);
  }, []);

  async function handleSearch(query: string) {
    setLoading(true);
    setError(null);
    setLastQuery(query);
    setFlowStep("spotify");
    const youtubeTimer = window.setTimeout(() => setFlowStep("youtube"), 250);
    try {
      const data = await searchTracks(query);
      window.clearTimeout(youtubeTimer);
      setFlowStep("score");
      setResults(data);
      recordSearch(query, data.length).catch((err) => console.warn("Failed to record search:", err));
      window.setTimeout(() => setFlowStep("done"), 400);
      refreshLogs();
    } catch (err) {
      window.clearTimeout(youtubeTimer);
      setError(err instanceof Error ? err.message : "Search failed");
      setResults([]);
      setFlowStep("error");
    } finally {
      setLoading(false);
    }
  }

  function openShareModal(track: TrackResult) {
    setShareTrack(track);
    setFlowStep("share");
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Music Intelligence Dashboard</h1>
        <p>Search Spotify + YouTube. Score. Share to your team.</p>
      </header>

      <main className="app-main">
        <IntegrationFlowPanel activeStep={flowStep} health={health} />
        <SearchBar onSearch={handleSearch} loading={loading} />
        <SearchHistory onSelectSearch={handleSearch} />

        {error && <div className="error-banner">{error}</div>}

        {!loading && results.length === 0 && lastQuery && (
          <p className="empty-state">No results for "{lastQuery}".</p>
        )}

        {loading && (
          <div className="loading-grid">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="track-card-skeleton" />
            ))}
          </div>
        )}

        {!loading && results.length > 0 && (
          <div className="results-grid">
            {results.map((track) => (
              <TrackCard
                key={track.id}
                track={track}
                onShare={openShareModal}
              />
            ))}
          </div>
        )}

        <IntegrationAuditLog logs={logs} />
        <BadRequestLab onRan={refreshLogs} />
      </main>

      {shareTrack && (
        <ShareModal
          track={shareTrack}
          onClose={() => setShareTrack(null)}
          onShareStart={() => setFlowStep("messenger")}
          onShared={() => {
            setFlowStep("done");
            refreshLogs();
          }}
        />
      )}
    </div>
  );
}
