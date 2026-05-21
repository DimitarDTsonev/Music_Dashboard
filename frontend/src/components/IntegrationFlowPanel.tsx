import type { IntegrationHealth } from "../types";

export type FlowStepId = "idle" | "spotify" | "youtube" | "score" | "share" | "messenger" | "done" | "error";

type Props = {
  activeStep: FlowStepId;
  health: IntegrationHealth | null;
};

const steps: Array<{ id: FlowStepId; title: string; detail: string }> = [
  { id: "spotify", title: "Spotify API", detail: "Search tracks and read metadata through OAuth client credentials." },
  { id: "youtube", title: "YouTube API", detail: "Find the closest video and fetch public statistics." },
  { id: "score", title: "Score", detail: "Combine popularity, views, release recency, and match quality." },
  { id: "share", title: "Share", detail: "Format the result and send it to the integration webhook." },
  { id: "messenger", title: "Socket.io", detail: "Instant Messenger stores the message and broadcasts message:new." },
];

function statusFor(stepId: FlowStepId, activeStep: FlowStepId): "pending" | "active" | "done" | "error" {
  if (activeStep === "error") return "error";
  const activeIndex = steps.findIndex((s) => s.id === activeStep);
  const stepIndex = steps.findIndex((s) => s.id === stepId);
  if (activeStep === "done") return "done";
  if (activeIndex === -1) return "pending";
  if (stepIndex < activeIndex) return "done";
  if (stepIndex === activeIndex) return "active";
  return "pending";
}

export default function IntegrationFlowPanel({ activeStep, health }: Props) {
  return (
    <section className="flow-panel" aria-label="API integration flow">
      <div className="flow-panel-header">
        <div>
          <h2>API flow</h2>
          <p>Public APIs enrich the track first; the chat receives the final result through a webhook.</p>
        </div>
        <div className={`health-pill ${health?.status === "ok" ? "ok" : "warn"}`}>
          {health?.status === "ok" ? "Ready" : "Check setup"}
        </div>
      </div>

      <div className="health-grid">
        <span>Spotify {health?.checks.spotifyCredentials ? "ready" : "missing credentials"}</span>
        <span>YouTube {health?.checks.youtubeApiKey ? "ready" : "missing API key"}</span>
        <span>Messenger {health?.checks.messenger.ok ? "connected" : "unavailable"}</span>
      </div>

      <div className="flow-steps">
        {steps.map((step, index) => (
          <div key={step.id} className={`flow-step ${statusFor(step.id, activeStep)}`}>
            <div className="flow-step-index">{index + 1}</div>
            <div>
              <h3>{step.title}</h3>
              <p>{step.detail}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
