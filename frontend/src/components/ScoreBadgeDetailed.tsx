import type { ScoringDetails } from "../types";

type Props = {
  score: number;
  details?: ScoringDetails;
};

export default function ScoreBadgeDetailed({ score, details }: Props) {
  if (!details) {
    return <div className="score-badge">{score}</div>;
  }

  return (
    <div className="score-badge-detailed">
      <div className="score-badge-main">{score}</div>
      <div className="score-breakdown">
        <div className="score-item">
          <label>Spotify</label>
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${Math.min(100, details.spotifyPopularity)}%` }}
            />
          </div>
        </div>
        <div className="score-item">
          <label>YouTube</label>
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${Math.min(100, details.youtubeViewScore)}%` }}
            />
          </div>
        </div>
        <div className="score-item">
          <label>Release</label>
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${Math.min(100, details.releaseRecencyBoost)}%` }}
            />
          </div>
        </div>
        <div className="score-item">
          <label>Match</label>
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${Math.min(100, details.matchQualityScore)}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
