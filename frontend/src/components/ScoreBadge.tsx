type Props = { score: number };

function scoreColor(score: number): string {
  if (score >= 80) return "#22c55e"; // green
  if (score >= 60) return "#eab308"; // yellow
  if (score >= 40) return "#f97316"; // orange
  return "#ef4444";                   // red
}

export default function ScoreBadge({ score }: Props) {
  return (
    <span
      className="score-badge"
      style={{ background: scoreColor(score) }}
      title="Composite score: 60% Spotify popularity + 40% YouTube reach"
    >
      {score}
    </span>
  );
}