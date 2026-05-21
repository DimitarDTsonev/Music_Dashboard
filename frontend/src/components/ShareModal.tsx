import { useEffect, useState } from "react";
import type { TrackResult, Channel } from "../types";
import { getChannels, shareTrack } from "../services/api";
import { CloseIcon } from "./Icons";

type Props = {
  track: TrackResult;
  onClose: () => void;
  onShareStart?: () => void;
  onShared?: () => void;
};

export default function ShareModal({ track, onClose, onShareStart, onShared }: Props) {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [channelId, setChannelId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    getChannels()
      .then((data) => {
        setChannels(data);
        if (data.length) setChannelId(data[0].id);
      })
      .catch(() => setError("Could not load channels from Instant Messenger"))
      .finally(() => setLoading(false));
  }, []);

  async function handleShare() {
    if (!channelId) return;
    setSending(true);
    setError(null);
    onShareStart?.();
    try {
      await shareTrack(track, channelId);
      setDone(true);
      onShared?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Share failed");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close">
          <CloseIcon />
        </button>

        <h2>Share to Instant Messenger</h2>
        <p className="modal-track">
          <strong>{track.artist}</strong> — {track.title}
        </p>

        {done ? (
          <div className="modal-success">
            Shared to #{channels.find((c) => c.id === channelId)?.name}
          </div>
        ) : (
          <>
            {loading && <p>Loading channels...</p>}

            {!loading && channels.length > 0 && (
              <label className="modal-label">
                Channel
                <select
                  value={channelId ?? ""}
                  onChange={(e) => setChannelId(Number(e.target.value))}
                  disabled={sending}
                >
                  {channels.map((c) => (
                    <option key={c.id} value={c.id}>
                      #{c.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {!loading && channels.length === 0 && !error && (
              <p className="modal-empty">No public channels found in Instant Messenger.</p>
            )}

            {error && <p className="modal-error">{error}</p>}

            <div className="modal-actions">
              <button onClick={onClose} disabled={sending}>
                Cancel
              </button>
              <button
                className="btn-primary"
                onClick={handleShare}
                disabled={sending || !channelId}
              >
                {sending ? "Sharing..." : "Share"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
