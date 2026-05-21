import { useState } from "react";
import { CloseIcon } from "./Icons";

type Props = {
  videoId: string;
  title: string;
  channelTitle: string;
  viewCount: number;
};

export default function VideoInlinePlayer({ videoId, title, channelTitle, viewCount }: Props) {
  const [showModal, setShowModal] = useState(false);

  const formatViews = (n: number): string => {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M views`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K views`;
    return `${n} views`;
  };

  return (
    <>
      <button
        className="video-preview-btn"
        onClick={() => setShowModal(true)}
        aria-label={`Watch ${title} on YouTube`}
      >
        <span className="video-preview-text">Watch on YouTube</span>
        <span className="video-preview-meta">
          {channelTitle} • {formatViews(viewCount)}
        </span>
      </button>

      {showModal && (
        <div className="video-modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="video-modal" onClick={(e) => e.stopPropagation()}>
            <div className="video-modal-header">
              <h3>{title}</h3>
              <button
                className="video-modal-close"
                onClick={() => setShowModal(false)}
                aria-label="Close video"
              >
                <CloseIcon />
              </button>
            </div>

            <iframe
              className="video-modal-player"
              src={`https://www.youtube.com/embed/${videoId}?autoplay=1`}
              title={title}
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />

            <div className="video-modal-info">
              <p className="video-modal-channel">{channelTitle}</p>
              <p className="video-modal-views">{formatViews(viewCount)}</p>
            </div>

            <a
              href={`https://www.youtube.com/watch?v=${videoId}`}
              target="_blank"
              rel="noreferrer"
              className="btn-primary"
              style={{ width: "100%", textAlign: "center" }}
            >
              Open on YouTube
            </a>
          </div>
        </div>
      )}
    </>
  );
}

